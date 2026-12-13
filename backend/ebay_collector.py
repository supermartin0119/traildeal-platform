"""eBay US 매물 수집 (파타고니아 의류 · 뉴발란스 신발) → Supabase deals upsert.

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
from seller_check import feedback_token, flagged_sellers
from common import (
    SupabaseError, delete_stale_deals, has_deal_columns, extract_shoe_size, extract_size, extract_waist, is_excluded_title, landed_cost_krw,
    upsert_deals,
)

EBAY_CLIENT_ID = _env("EBAY_CLIENT_ID")
EBAY_CLIENT_SECRET = _env("EBAY_CLIENT_SECRET")
EBAY_CAMPAIGN_ID = _env("EBAY_CAMPAIGN_ID")

TOKEN_URL = "https://api.ebay.com/identity/v1/oauth2/token"
SEARCH_URL = "https://api.ebay.com/buy/browse/v1/item_summary/search"
FORWARDER_ZIP = "19720"  # 배대지 밀집 지역(델라웨어 뉴캐슬). 배송비·정품 보증 필터 기준 주소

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
    # 2026-12-13 추가 (국내 정가·품번·핏 patagonia.co.kr 확인)
    {"query": "Patagonia Jackson Glacier Jacket", "must": ["JACKSON", "GLACIER"], "sty": "27921",
     "exclude": ["PARKA", "VEST"],
     "sty_family": ["27920", "27921"],
     "kr_name": "잭슨 글래이셔 재킷"},
    {"query": "Patagonia Classic Retro-X Vest", "must": ["RETRO", "VEST"], "sty": "23049",
     "exclude": ["RETRO PILE", "PILE VEST", "DOWN", "BETTER SWEATER"],
     "sty_family": ["23048", "23049"],
     "kr_name": "클래식 레트로-X 베스트"},
    {"query": "Patagonia Better Sweater Vest", "must": ["BETTER SWEATER", "VEST"], "sty": "25882",
     "exclude": ["DOWN", "REVERSIBLE", "SHEARLING"],
     "sty_family": ["25882"],
     "kr_name": "베터 스웨터 베스트"},
    {"query": "Patagonia Houdini Jacket", "must": ["HOUDINI"], "sty": "24142",
     "exclude": ["STASH", "PULLOVER", "AIR", "VEST", "PANTS", "PANT", "1/2"],
     "sty_family": ["24141", "24142"],
     "kr_name": "후디니 재킷"},
    {"query": "Patagonia Isthmus Jacket", "must": ["ISTHMUS"], "sty": "26992",
     "exclude": ["DECK", "PARKA", "LINED", "UTILITY", "COAT", "VEST", "PANTS", "SHIRT", "ANORAK", "TRENCH"],
     "sty_family": ["26992"],
     "kr_name": "이스머스 재킷"},
    {"query": "Patagonia R2 TechFace Jacket", "must": ["R2", "TECHFACE"], "sty": "83627",
     "exclude": ["VEST", "PULLOVER", "HOODY", "HOODIE", "HOOD", "PANTS"],
     "sty_family": ["83627"],
     "kr_name": "R2 테크페이스 재킷"},
    {"query": "Patagonia Micro Puff Hoody", "must": ["MICRO PUFF", "HOOD"], "sty": "84031",
     "exclude": ["VEST", "STORM", "STRETCH", "PULLOVER"],
     "sty_family": ["84030", "84031"],
     "kr_name": "마이크로 퍼프 후디"},
    {"query": "Patagonia Retro Pile Vest", "must": ["RETRO", "PILE", "VEST"], "sty": "22822",
     "exclude": ["RETRO-X", "RETRO X"],
     "sty_family": ["22822", "22821"],
     "kr_name": "레트로 파일 베스트"},
    {"query": "Patagonia Down Sweater Hoody", "must": ["DOWN SWEATER", "HOOD"], "sty": "84702",
     "exclude": ["VEST", "PULLOVER", "LIGHTWEIGHT", "CARDIGAN"],
     "sty_family": ["84701", "84702"],
     "kr_name": "다운 스웨터 후디"},
]

# 뉴발란스: eBay 정품 보증(Authenticity Guarantee) 매물만. 운동화는 감정소 검수를 거쳐 배송된다.
# sty: 프런트 src/data/brands/new-balance.ts 모델 키와 같아야 한다 (모델 단위, 색상 품번 아님)
# match_any: 제목에 하나는 있어야 함 / exclude: 하나라도 있으면 제외 (다른 세대·파생 모델)
# 남성(M...)·남녀공용(U..., 미국 남성 사이즈) 품번만. 여성(W...)·아동(GS/PS 등)은 제외
SELLER_COLUMNS = ("seller_feedback_pct", "seller_feedback_score")
NB_PLATFORM = "eBay 정품감정 (US)"
NB_COMMON = {"brand": "NEW BALANCE", "category_ids": "15709", "ag": True, "size_kind": "shoe",
             "platform": NB_PLATFORM, "min_usd": 50, "max_usd": 400}
NB_TARGETS = [
    {**NB_COMMON, "query": "New Balance 990v6", "match_any": ["990V6", "990 V6"], "sty": "NB990V6",
     "exclude": ["990V5", "990V4", "990V3", "990V7", "990 V7", "U990BK7"], "kr_name": "990v6 Made in USA"},
    {**NB_COMMON, "query": "New Balance 993", "match_any": ["993"], "match_re": r"(?<![\d.])[MUW]?R?993(?![\d])", "sty": "NB993",
     "exclude": ["990", "992", "991", "9935"], "kr_name": "993 Made in USA"},
    {**NB_COMMON, "query": "New Balance 992", "match_any": ["992"], "match_re": r"(?<![\d.])[MU]?992(?![\d])", "sty": "NB992",
     "exclude": ["990", "993", "991", "9920"], "kr_name": "992 Made in USA"},
    {**NB_COMMON, "query": "New Balance 1906R", "match_any": ["1906R", "1906 R"], "sty": "NB1906R",
     "exclude": ["1906D", "1906L", "1906U", "LOAFER", "UTILITY"], "kr_name": "1906R"},
    {**NB_COMMON, "query": "New Balance 2002R", "match_any": ["2002R", "2002 R"], "sty": "NB2002R",
     "exclude": ["2002RX", "GORE-TEX", "GTX", "MULE"], "kr_name": "2002R"},
    {**NB_COMMON, "query": "New Balance 9060", "match_any": ["9060"], "sty": "NB9060",
     "exclude": ["MULE", "GTX", "GORE-TEX", "CORDURA"], "kr_name": "9060"},
]
# 살로몬: 뉴발란스와 같은 방식 (정품 보증 신품만, 남성/남녀공용). sty 는 src/data/brands/salomon.ts 모델 키.
# 국내 정가가 기본 모델(GTX 아님) 기준이라 GTX 는 제외. 파생 모델(XT-6 Expanse 등)·이전 세대도 제외.
SAL_COMMON = {**NB_COMMON, "brand": "SALOMON", "min_usd": 60}
SAL_GTX = ["GTX", "GORE-TEX", "GORETEX", "GORE TEX"]
SAL_TARGETS = [
    {**SAL_COMMON, "query": "Salomon XT-6", "match_any": ["XT-6", "XT6", "XT 6"], "sty": "SAL-XT6",
     "exclude": SAL_GTX + ["EXPANSE", "MID", "SKYLINE", "RECUT", "FT", "ADV", "MULE", "CLOG"], "kr_name": "XT-6"},
    {**SAL_COMMON, "query": "Salomon XT-4 OG", "match_any": ["XT-4", "XT4", "XT 4"], "sty": "SAL-XT4OG",
     "exclude": SAL_GTX + ["MID", "ADV", "MULE"], "kr_name": "XT-4 OG"},
    {**SAL_COMMON, "query": "Salomon XT-Whisper", "match_any": ["WHISPER"], "sty": "SAL-XTWHISPER",
     "exclude": SAL_GTX, "kr_name": "XT-위스퍼"},
    {**SAL_COMMON, "query": "Salomon XA Pro 3D V9", "match_any": ["V9"], "must": ["XA", "PRO"], "sty": "SAL-XAPRO3DV9",
     "exclude": SAL_GTX + ["V8", "V7", "MID", "CSWP", "J"], "kr_name": "XA 프로 3D V9"},
]
# 폴로 랄프로렌: 가품이 많아 평판 좋은 판매자만 (seller_min). 일반 eBay 매물(정품 보증 없음), 남성 의류 카테고리.
# sty 는 src/data/brands/ralph-lauren.ts 모델 키. 국내 정가가 기본형 기준이라 빅앤톨·파생 모델은 제외
RL_COMMON = {"brand": "RALPH LAUREN", "category_ids": "1059", "seller_min": (99.0, 100), "min_usd": 20}
RL_SKIP = ["BIG", "TALL", "B&T", "1XB", "2XB", "3XB", "4XB", "5XB", "XLT", "LT", "2XLT", "3XLT", "4XLT", "BOYS", "LONG SLEEVE", "LONG-SLEEVE", "L/S", "WOOL", "CASHMERE", "RRL", "PURPLE LABEL"]
RL_TARGETS = [
    {**RL_COMMON, "query": "Polo Ralph Lauren Custom Slim Fit Mesh Polo", "must": ["CUSTOM", "MESH"], "sty": "RL-MESH-CSF",
     "exclude": RL_SKIP + ["CLASSIC", "STRETCH", "PIMA", "DOG"], "kr_name": "커스텀 슬림핏 메시 폴로 셔츠"},
    {**RL_COMMON, "query": "Polo Ralph Lauren Classic Fit Mesh Polo", "must": ["CLASSIC", "MESH"], "sty": "RL-MESH-CF",
     "exclude": RL_SKIP + ["CUSTOM", "SLIM", "STRETCH", "PIMA", "DOG"], "kr_name": "클래식핏 메시 폴로 셔츠"},
    {**RL_COMMON, "query": "Polo Ralph Lauren Classic Fit Oxford Shirt", "must": ["CLASSIC", "OXFORD"], "sty": "RL-OXFORD-CF",
     "exclude": [w for w in RL_SKIP if w not in ("LONG SLEEVE", "LONG-SLEEVE", "L/S")] + ["SLIM", "CUSTOM", "SHORT SLEEVE", "SHORT-SLEEVE", "S/S", "BIG SHIRT"],
     "kr_name": "클래식핏 옥스포드 셔츠"},
    {**RL_COMMON, "query": "Polo Ralph Lauren Cable Knit Cotton Sweater", "must": ["CABLE", "COTTON", "SWEATER"], "sty": "RL-CABLE",
     "exclude": RL_SKIP + ["VEST", "QUARTER", "1/4", "ZIP", "CARDIGAN", "HOOD", "POLO-COLLAR", "POLO COLLAR", "POLO SWEATER", "SHORT SLEEVE", "SHORT-SLEEVE"], "kr_name": "케이블 니트 코튼 스웨터"},
    {**RL_COMMON, "query": "Polo Ralph Lauren Cable Knit Quarter Zip Sweater", "must": ["CABLE"], "match_any": ["QUARTER", "1/4"],
     "sty": "RL-CABLE-QZ", "exclude": RL_SKIP + ["VEST", "FLEECE"], "kr_name": "케이블 니트 쿼터 지퍼 스웨터"},
    {**RL_COMMON, "query": "Polo Ralph Lauren Gorham Down Jacket", "must": ["GORHAM"], "sty": "RL-GORHAM", "max_usd": 600,
     "exclude": RL_SKIP + ["VEST", "COAT", "PARKA", "HYBRID", "GLOSS", "GLOSSED"], "kr_name": "고햄 다운 재킷"},
    {**RL_COMMON, "query": "Polo Ralph Lauren Gorham Down Vest", "must": ["GORHAM", "VEST"], "sty": "RL-GORHAM-VEST",
     "exclude": RL_SKIP, "kr_name": "고햄 다운 베스트"},
]
# 룰루레몬 (남성): 정품 보증이 없어 랄프로렌처럼 평판 좋은 판매자만. 바지는 허리 인치(W32), 나머지는 S/M/L.
# 국내 정가가 다른 파생 모델(골프 트라우저 198,000 등)·반바지·여성용은 제외. sty 는 src/data/brands/lululemon.ts 모델 키.
LULU_COMMON = {"brand": "LULULEMON", "category_ids": "1059", "seller_min": (99.0, 100), "min_usd": 20}
LULU_SKIP = ["SHORTS", "SHORT 7", "SHORT 9", "GOLF", "WOMENS", "BELT", "LOT", "BUNDLE"]
LULU_TARGETS = [
    {**LULU_COMMON, "query": "lululemon ABC slim fit pant men", "must": ["ABC", "SLIM"], "sty": "LULU-ABC-SLIM", "size_kind": "waist",
     "exclude": LULU_SKIP + ["JOGGER", "CLASSIC", "RELAXED", "PULL-ON", "PULL ON"], "kr_name": "ABC 슬림 핏 팬츠"},
    {**LULU_COMMON, "query": "lululemon ABC classic fit pant men", "must": ["ABC", "CLASSIC"], "sty": "LULU-ABC-CLASSIC", "size_kind": "waist",
     "exclude": LULU_SKIP + ["JOGGER", "SLIM", "PULL-ON", "PULL ON"], "kr_name": "ABC 클래식 핏 팬츠"},
    {**LULU_COMMON, "query": "lululemon ABC jogger men", "must": ["ABC", "JOGGER"], "sty": "LULU-ABC-JOGGER",
     "exclude": LULU_SKIP, "kr_name": "ABC 조거"},
    {**LULU_COMMON, "query": "lululemon metal vent tech short sleeve men", "must": ["METAL VENT"], "sty": "LULU-MVT-SS",
     "match_any": ["SHORT SLEEVE", "SHORT-SLEEVE", "S/S", " SS", "TEE"],
     "exclude": LULU_SKIP + ["LONG SLEEVE", "LONG-SLEEVE", "POLO", "TANK", "SLEEVELESS", "HALF ZIP", "1/2 ZIP", "HOODIE", "RELAXED"],
     "kr_name": "메탈 벤트 테크 숏슬리브 셔츠"},
    {**LULU_COMMON, "query": "lululemon Wunder Puff jacket men", "must": ["WUNDER PUFF", "MEN"], "sty": "LULU-WUNDER-PUFF", "max_usd": 500,
     "exclude": LULU_SKIP + ["VEST", "CROP", "CROPPED", "OVERSIZED", "LONG"], "kr_name": "원더 퍼프 재킷"},
]
# 남성 사이즈표를 쓰므로 여성·아동 품번/표기 제외 (공통 is_excluded_title 외 신발 전용)
SHOE_EXCLUDE = re.compile(r"\b(GS|PS|TD|GRADE SCHOOL|BIG KIDS?|LITTLE KIDS?|PRESCHOOL|W(?:990|992|993|2002|1906|9060)\w*|"
                          r"G[CK]?(?:990|992|2002|1906|9060)\w*|P[CV]?(?:990|992|2002|1906|9060)\w*)\b")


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


def shipping_usd(item):
    """미국 내(배대지까지) 배송비. 값이 없으면 None — 0원(무료)으로 보지 않는다.
    착불(CALCULATED)은 요청 헤더 contextualLocation(배대지 우편번호)이 있어야 금액이 온다."""
    for opt in item.get("shippingOptions") or []:
        cost = (opt.get("shippingCost") or {}).get("value")
        if cost is not None:
            return float(cost)
    return None


def item_to_row(item, target):
    title = item.get("title", "")
    price = float((item.get("price") or {}).get("value") or 0)
    shipping = shipping_usd(item)
    raw_url = item.get("itemWebUrl", "")
    return {
        "external_id": f"ebay_{item.get('itemId')}",
        "sty_code": target["sty"],
        "model_name_kr": target["kr_name"],
        "title": title,
        "condition": parse_condition(item),
        "platform": target.get("platform", "eBay (US)"),
        "origin_country": "US",
        "price_foreign": price,
        "local_shipping": shipping,
        "price_krw_direct": landed_cost_krw("US", price, shipping,
                                           kind="shoe" if target.get("size_kind") == "shoe" else "apparel"),
        "size": {"shoe": extract_shoe_size, "waist": extract_waist}.get(target.get("size_kind"), extract_size)(title),
        "color": None,
        "image_url": (item.get("image") or {}).get("imageUrl"),
        "affiliate_url": build_affiliate_url("ebay", raw_url, item.get("itemAffiliateWebUrl")),
        "updated_at": datetime.now(timezone.utc).isoformat(),
        # 판매자 평판 ("추천" 표시용). DB에 컬럼이 없으면 main()에서 빼고 보낸다
        "seller_feedback_pct": _num((item.get("seller") or {}).get("feedbackPercentage")),
        "seller_feedback_score": _num((item.get("seller") or {}).get("feedbackScore"), int),
        "_seller": (item.get("seller") or {}).get("username"),  # 저장 안 함 (가품 후기 검사용)
    }


def _num(v, cast=float):
    try:
        return cast(float(v)) if v not in (None, "") else None
    except (TypeError, ValueError):
        return None


def collect():
    token = get_token()
    # contextualLocation: 배대지(델라웨어 19720) 기준 배송비. 없으면 착불(CALCULATED) 매물의 배송비가 비어 온다
    ctx = [f"contextualLocation=country%3DUS%2Czip%3D{FORWARDER_ZIP}"]
    if EBAY_CAMPAIGN_ID:
        # 응답에 itemAffiliateWebUrl(공식 제휴 링크)을 받기 위한 값
        ctx = [f"affiliateCampaignId={EBAY_CAMPAIGN_ID}", "affiliateReferenceId=traildeal"] + ctx
    headers = {"Authorization": f"Bearer {token}", "X-EBAY-C-MARKETPLACE-ID": "EBAY_US",
               "X-EBAY-C-ENDUSERCTX": ",".join(ctx)}

    rows, skipped = {}, {"제목 불일치": 0, "여성/아동": 0, "다른 제품": 0, "다른 STY": 0, "정품보증 아님": 0, "배송비 미확인": 0, "판매자 평판 미달": 0}
    for t in TARGETS + NB_TARGETS + SAL_TARGETS + RL_TARGETS + LULU_TARGETS:
        flt = (f"buyingOptions:{{FIXED_PRICE}},price:[{t.get('min_usd', 40)}..{t.get('max_usd', 400)}],"
               "priceCurrency:USD,itemLocationCountry:US")
        if t.get("ag"):
            # 정품 보증 필터는 배송지(미국 우편번호)가 있어야 동작한다
            flt += ",conditions:{NEW},qualifiedPrograms:{AUTHENTICITY_GUARANTEE},deliveryCountry:US,deliveryPostalCode:" + FORWARDER_ZIP
        params = {"q": t["query"], "limit": 50 if not t.get("ag") else 100, "filter": flt}
        if t.get("category_ids"):
            params["category_ids"] = t["category_ids"]
        res = requests.get(SEARCH_URL, headers=headers, timeout=15, params=params)
        if res.status_code != 200:
            print(f"  [{t['sty']}] 검색 실패 HTTP {res.status_code}: {res.text[:200]}")
            continue
        items = res.json().get("itemSummaries", [])
        kept = 0
        for item in items:
            title_u = (item.get("title") or "").upper().replace("’", "'")
            if t.get("ag") and "AUTHENTICITY_GUARANTEE" not in (item.get("qualifiedPrograms") or []):
                skipped["정품보증 아님"] += 1
                continue
            if not all(w in title_u for w in t.get("must", [])) or (
                    t.get("match_any") and not any(w in title_u for w in t["match_any"])) or (
                    t.get("brand") and t["brand"] not in title_u) or (
                    t.get("match_re") and not re.search(t["match_re"], title_u)):
                skipped["제목 불일치"] += 1
                continue
            if is_excluded_title(title_u) or (t.get("size_kind") == "shoe" and SHOE_EXCLUDE.search(title_u)):
                skipped["여성/아동"] += 1
                continue
            if any(re.search(rf"\b{re.escape(w)}\b", title_u) for w in t.get("exclude", [])):
                skipped["다른 제품"] += 1
                continue
            # "84585FA14" 같은 품번+시즌 표기도 품번으로 본다
            other_sty = [] if "sty_family" not in t else [
                n for n in re.findall(r"\b(\d{5})(?:[A-Z]{2,4}\d{0,2})?\b", title_u)
                if n not in t.get("sty_family", [t["sty"]])]
            if other_sty:
                skipped["다른 STY"] += 1
                continue
            if t.get("seller_min"):
                sel = item.get("seller") or {}
                pct, score = _num(sel.get("feedbackPercentage")), _num(sel.get("feedbackScore"), int)
                if pct is None or score is None or pct < t["seller_min"][0] or score < t["seller_min"][1]:
                    skipped["판매자 평판 미달"] += 1
                    continue
            if shipping_usd(item) is None:
                skipped["배송비 미확인"] += 1  # 배대지로 못 보내는 매물(픽업 전용 등)일 수 있다
                continue
            row = item_to_row(item, t)
            rows[row["external_id"]] = row  # 같은 매물 중복 제거
            kept += 1
        print(f"  [{t['sty']}] {t['kr_name']}: 검색 {len(items)}건 → 채택 {kept}건")
    print(f"  제외: {skipped}")
    return list(rows.values())


def drop_fake_review_sellers(rows, save=True):
    """정품 보증이 없는 매물(eBay 개인 판매자)은 가품 후기가 있는 판매자 매물을 뺀다"""
    check = [r for r in rows if r["platform"] != NB_PLATFORM and r.get("_seller")]
    token = feedback_token(EBAY_CLIENT_ID, EBAY_CLIENT_SECRET, TOKEN_URL)
    if not token:
        print("  판매자 후기 검사 건너뜀: Feedback API 토큰 발급 실패")
        return rows
    bad = flagged_sellers(sorted({r["_seller"] for r in check}), token, save=save)
    kept = [r for r in rows if not (r["platform"] != NB_PLATFORM and r.get("_seller") in bad)]
    print(f"  가품 후기 판매자 매물 제외: {len(rows) - len(kept)}건")
    return kept


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    print(f"[{datetime.now():%Y-%m-%d %H:%M}] eBay 수집 시작")
    run_started = datetime.now(timezone.utc).isoformat()
    rows = collect()
    rows = drop_fake_review_sellers(rows, save=not args.dry_run)
    unknown = sum(1 for r in rows if r["size"] == "N/A")
    print(f"총 {len(rows)}건 (사이즈 미확인 {unknown}건)")
    if args.dry_run:
        for r in rows[:10] + [r for r in rows if r["sty_code"].startswith(("NB", "SAL-"))][:40]:
            print(f"  {r['sty_code']} {r['condition']:4} {r['size']:4} ${r['price_foreign']:.2f} "
                  f"→ {r['price_krw_direct']:,}원  {r['title'][:60]}")
        return
    if not has_deal_columns(SELLER_COLUMNS):
        print("  (deals 에 판매자 평판 컬럼이 없어 빼고 저장 — backend/schema.sql 2026-12-13 ALTER 실행 필요)")
        rows = [{k: v for k, v in r.items() if k not in SELLER_COLUMNS} for r in rows]
    rows = [{k: v for k, v in r.items() if not k.startswith("_")} for r in rows]
    try:
        n = upsert_deals(rows)
        print(f"Supabase 저장 완료: {n}건")
        # 검색이 통째로 실패했을 때 전부 지우지 않도록, 이번에 1건 이상 받은 플랫폼만 정리
        for platform in sorted({r["platform"] for r in rows}):
            gone = delete_stale_deals(platform, run_started)
            print(f"[{platform}] 이번 수집에 없는 매물 삭제 (판매 완료·종료 등): {gone}건")
    except SupabaseError as e:
        sys.exit(str(e))


if __name__ == "__main__":
    main()
