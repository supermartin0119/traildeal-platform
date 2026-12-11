"""eBay US 파타고니아 매물 수집 → Supabase deals upsert.

사용법
  python ebay_collector.py            수집 + DB 저장
  python ebay_collector.py --dry-run  수집만 하고 결과 출력 (DB 저장 안 함)
"""
import argparse
import base64
import re
import sys
from datetime import datetime, timezone

import requests

from affiliate import _env, build_affiliate_url
from common import (
    SupabaseError, delete_stale_deals, extract_size, is_excluded_title, landed_cost_krw, upsert_deals,
)

EBAY_CLIENT_ID = _env("EBAY_CLIENT_ID")
EBAY_CLIENT_SECRET = _env("EBAY_CLIENT_SECRET")
EBAY_CAMPAIGN_ID = _env("EBAY_CAMPAIGN_ID")

TOKEN_URL = "https://api.ebay.com/identity/v1/oauth2/token"
SEARCH_URL = "https://api.ebay.com/buy/browse/v1/item_summary/search"

# query: eBay 검색어 / must: 제목에 모두 있어야 하는 단어 / exclude: 하나라도 있으면 제외 (모두 대문자 비교)
# sty_family: 제목에 STY 품번이 적혀 있을 때 허용하는 품번 (그 밖의 5자리 품번이 있으면 다른 모델로 보고 제외)
#   이전 세대 + 현재 국내 판매 품번 (현재 품번은 2026-12-11 patagonia.co.kr 에서 확인). 확인한 것만 추가한다
# 판매자 제목에는 STY 품번이 거의 없으므로 검색어에 넣지 않고 모델명으로 찾는다.
TARGETS = [
    {"query": "Patagonia Classic Retro-X Jacket", "must": ["RETRO"], "sty": "23056",
     "exclude": ["VEST", "PANTS", "HOODY", "HOODIE", "BEANIE", "HAT", "CARDIGAN", "PULLOVER", "RETRO PILE"],
     "sty_family": ["23056", "23057"],
     "kr_name": "클래식 레트로-X 자켓"},
    {"query": "Patagonia Synchilla Snap-T Pullover", "must": ["SYNCHILLA", "SNAP"], "sty": "25450",
     "exclude": ["VEST", "PANTS", "HOODY", "HOODIE", "JACKET"],
     "sty_family": ["25450", "25551"],
     "kr_name": "신칠라 스냅-티 풀오버"},
    {"query": "Patagonia Torrentshell 3L Jacket", "must": ["TORRENTSHELL"], "sty": "85240",
     "exclude": ["STRETCH", "PULLOVER", "1/2 ZIP", "VEST", "PANTS", "PANT"],
     "sty_family": ["85240", "85241"],
     "kr_name": "토렌트쉘 3L 레인 자켓"},
    {"query": "Patagonia Down Sweater Jacket", "must": ["DOWN SWEATER"], "sty": "84674",
     "exclude": ["HOODY", "HOODIE", "HOODED", "HOOD", "VEST", "PULLOVER", "LIGHTWEIGHT", "CARDIGAN"],
     "sty_family": ["84674", "84675"],
     "kr_name": "다운 스웨터 자켓"},
    {"query": "Patagonia Nano Puff Jacket", "must": ["NANO PUFF"], "sty": "84213",
     "exclude": ["HOODY", "HOODIE", "HOODED", "HOOD", "VEST", "PULLOVER", "BIVY", "1/4"],
     "sty_family": ["84213"],
     "kr_name": "나노 퍼프 재킷"},
    {"query": "Patagonia Better Sweater Jacket", "must": ["BETTER SWEATER"], "sty": "25528",
     "exclude": ["VEST", "PULLOVER", "1/4", "QUARTER", "HOODY", "HOODIE", "REVERSIBLE", "DOWN", "SHEARLING"],
     "sty_family": ["25528"],
     "kr_name": "베터 스웨터 재킷"},
    {"query": "Patagonia Fitz Roy Down Hoody", "must": ["FITZ", "DOWN", "HOOD"], "sty": "85501",
     "exclude": ["VEST", "PARKA", "TROUT", "NANO", "R1", "TEE", "SHIRT", "HAT", "BEANIE"],
     "sty_family": ["85501"], "max_usd": 600,
     "kr_name": "피츠로이 다운 후디"},
    {"query": "Patagonia Fitz Roy Down Jacket", "must": ["FITZ", "DOWN", "JACKET"], "sty": "84587",
     "exclude": ["VEST", "PARKA", "HOODY", "HOODIE", "HOODED", "HOOD", "TROUT", "TEE", "SHIRT", "VINTAGE"],
     "sty_family": ["84587"], "max_usd": 600,
     "kr_name": "피츠로이 다운 재킷"},
    {"query": "Patagonia Retro Pile Jacket", "must": ["RETRO", "PILE"], "sty": "22802",
     "exclude": ["VEST", "PULLOVER", "HOODY", "HOODIE", "1/4", "SNAP", "RETRO-X", "RETRO X"],
     "sty_family": ["22802"],
     "kr_name": "레트로 파일 재킷"},
    {"query": "Patagonia R1 Air Full Zip Hoody", "must": ["R1", "AIR"], "sty": "40256",
     "exclude": ["VEST", "CREW", "1/4", "QUARTER", "PULLOVER", "TECHFACE", "TRUCKER"],
     "sty_family": ["40256"],
     "kr_name": "R1 에어 풀집 후디"},
]


def get_token():
    if not EBAY_CLIENT_ID or not EBAY_CLIENT_SECRET:
        sys.exit("eBay 키가 없습니다. backend/.env 에 EBAY_CLIENT_ID / EBAY_CLIENT_SECRET 을 넣으세요 "
                 "(eBay Developers 승인 후 Production 키).")
    b64 = base64.b64encode(f"{EBAY_CLIENT_ID}:{EBAY_CLIENT_SECRET}".encode()).decode()
    res = requests.post(
        TOKEN_URL,
        headers={"Content-Type": "application/x-www-form-urlencoded", "Authorization": f"Basic {b64}"},
        data={"grant_type": "client_credentials", "scope": "https://api.ebay.com/oauth/api_scope"},
        timeout=15,
    )
    if res.status_code != 200:
        sys.exit(f"eBay 토큰 발급 실패 HTTP {res.status_code}: {res.text[:200]}")
    return res.json()["access_token"]


def parse_condition(item):
    # conditionId: 1000 New / 1500 New other / 1750 New with defects / 2000~ 리퍼·중고
    cid = str(item.get("conditionId") or "")
    if cid:
        return "NEW" if cid.startswith("1") else "USED"
    return "NEW" if "NEW" in (item.get("condition") or "").upper() else "USED"


def item_to_row(item, target):
    title = item.get("title", "")
    price = float((item.get("price") or {}).get("value") or 0)
    ship_opts = item.get("shippingOptions") or []
    shipping = float(((ship_opts[0].get("shippingCost") or {}).get("value")) or 0) if ship_opts else 0.0
    raw_url = item.get("itemWebUrl", "")
    return {
        "external_id": f"ebay_{item.get('itemId')}",
        "sty_code": target["sty"],
        "model_name_kr": target["kr_name"],
        "title": title,
        "condition": parse_condition(item),
        "platform": "eBay (US)",
        "origin_country": "US",
        "price_foreign": price,
        "local_shipping": shipping,
        "price_krw_direct": landed_cost_krw("US", price, shipping),
        "size": extract_size(title),
        "color": None,
        "image_url": (item.get("image") or {}).get("imageUrl"),
        "affiliate_url": build_affiliate_url("ebay", raw_url, item.get("itemAffiliateWebUrl")),
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }


def collect():
    token = get_token()
    headers = {"Authorization": f"Bearer {token}", "X-EBAY-C-MARKETPLACE-ID": "EBAY_US"}
    if EBAY_CAMPAIGN_ID:
        # 응답에 itemAffiliateWebUrl(공식 제휴 링크)을 받기 위한 헤더
        headers["X-EBAY-C-ENDUSERCTX"] = f"affiliateCampaignId={EBAY_CAMPAIGN_ID},affiliateReferenceId=traildeal"

    rows, skipped = {}, {"제목 불일치": 0, "여성/아동": 0, "다른 제품": 0, "다른 STY": 0}
    for t in TARGETS:
        res = requests.get(SEARCH_URL, headers=headers, timeout=15, params={
            "q": t["query"],
            "limit": 50,
            "filter": f"buyingOptions:{{FIXED_PRICE}},price:[40..{t.get('max_usd', 400)}],priceCurrency:USD,itemLocationCountry:US",
        })
        if res.status_code != 200:
            print(f"  [{t['sty']}] 검색 실패 HTTP {res.status_code}: {res.text[:200]}")
            continue
        items = res.json().get("itemSummaries", [])
        kept = 0
        for item in items:
            title_u = (item.get("title") or "").upper()
            if not all(w in title_u for w in t["must"]):
                skipped["제목 불일치"] += 1
                continue
            if is_excluded_title(title_u):
                skipped["여성/아동"] += 1
                continue
            if any(re.search(rf"\b{re.escape(w)}\b", title_u) for w in t.get("exclude", [])):
                skipped["다른 제품"] += 1
                continue
            # "84585FA14" 같은 품번+시즌 표기도 품번으로 본다
            other_sty = [n for n in re.findall(r"\b(\d{5})(?:[A-Z]{2,4}\d{0,2})?\b", title_u)
                         if n not in t.get("sty_family", [t["sty"]])]
            if other_sty:
                skipped["다른 STY"] += 1
                continue
            row = item_to_row(item, t)
            rows[row["external_id"]] = row  # 같은 매물 중복 제거
            kept += 1
        print(f"  [{t['sty']}] {t['kr_name']}: 검색 {len(items)}건 → 채택 {kept}건")
    print(f"  제외: {skipped}")
    return list(rows.values())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    print(f"[{datetime.now():%Y-%m-%d %H:%M}] eBay 수집 시작")
    run_started = datetime.now(timezone.utc).isoformat()
    rows = collect()
    unknown = sum(1 for r in rows if r["size"] == "N/A")
    print(f"총 {len(rows)}건 (사이즈 미확인 {unknown}건)")
    if args.dry_run:
        for r in rows[:10]:
            print(f"  {r['sty_code']} {r['condition']:4} {r['size']:4} ${r['price_foreign']:.2f} "
                  f"→ {r['price_krw_direct']:,}원  {r['title'][:60]}")
        return
    try:
        n = upsert_deals(rows)
        print(f"Supabase 저장 완료: {n}건")
        if rows:  # 검색이 통째로 실패했을 때 전부 지우지 않도록
            gone = delete_stale_deals("eBay (US)", run_started)
            print(f"이번 수집에 없는 매물 삭제 (판매 완료·종료 등): {gone}건")
    except SupabaseError as e:
        sys.exit(str(e))


if __name__ == "__main__":
    main()
