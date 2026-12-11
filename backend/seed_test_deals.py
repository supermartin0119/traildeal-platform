"""eBay 키 승인 전 파이프라인 검증용 테스트 매물.

  python seed_test_deals.py           테스트 매물 넣기 (external_id 'seed_' 로 시작, 제목에 [TEST])
  python seed_test_deals.py --clean   테스트 매물만 삭제
  python seed_test_deals.py --status  테스트/전체 건수

주의: deals 는 라이브 사이트에 그대로 노출된다. 확인이 끝나면 반드시 --clean.
"""
import argparse
import sys
from datetime import datetime, timedelta, timezone

from common import SupabaseError, count_deals, delete_deals_by_prefix, landed_cost_krw, upsert_deals

PREFIX = "seed_"

# (sty, 한글 모델명, 제목, 상태, 출발국, 외화가, 현지배송, 국내 원화가, 사이즈, 색상, 몇 분 전)
SAMPLES = [
    ("23056", "클래식 레트로-X 자켓", "Patagonia Men's Classic Retro-X Fleece Jacket Natural", "NEW", "US", 169.00, 0, None, "M", "Natural", 5),
    ("23056", "클래식 레트로-X 자켓", "Patagonia Classic Retro-X Jacket Pelican Pre-owned", "USED", "US", 118.50, 12.95, None, "L", "Pelican", 34),
    ("23056", "클래식 레트로-X 자켓", "파타고니아 레트로X 자켓 S급", "USED", "KR", None, None, 175000, "S", "Natural", 80),
    ("85240", "토렌트쉘 3L 레인 자켓", "Patagonia Men's Torrentshell 3L Rain Jacket Black", "NEW", "US", 119.00, 0, None, "M", "Black", 12),
    ("85240", "토렌트쉘 3L 레인 자켓", "Patagonia Torrentshell 3L Jacket Forge Grey XL", "NEW", "US", 210.00, 8.00, None, "XL", "Forge Grey", 150),
    ("57022", "배기스 쇼츠 5인치", "Patagonia Men's Baggies Shorts 5\" Navy", "NEW", "US", 49.00, 6.50, None, "M", "Navy", 20),
    ("57022", "배기스 쇼츠 5인치", "Patagonia Baggies Shorts 5 in Pre-owned", "USED", "US", 32.00, 5.00, None, "S", "Fire", 300),
    ("84674", "다운 스웨터 자켓", "Patagonia Down Sweater Jacket Black", "NEW", "OTHER", 230.00, 15.00, None, "M", "Black", 60),
]


def build_rows():
    now = datetime.now(timezone.utc)
    rows = []
    for i, (sty, kr, title, cond, origin, pf, ship, krw, size, color, ago) in enumerate(SAMPLES, 1):
        ts = (now - timedelta(minutes=ago)).isoformat()
        rows.append({
            "external_id": f"{PREFIX}{i:02d}_{sty}",
            "sty_code": sty,
            "model_name_kr": kr,
            "title": f"[TEST] {title}",
            "condition": cond,
            "platform": "번개장터" if origin == "KR" else ("eBay (US)" if origin == "US" else "END. (UK)"),
            "origin_country": origin,
            "price_foreign": pf or 0,
            "local_shipping": ship or 0,
            "price_krw_direct": landed_cost_krw(origin, pf, ship, krw),
            "size": size,
            "color": color,
            "image_url": None,  # 화면에서 모델 대표 이미지로 대체되는지 확인
            "affiliate_url": f"https://www.ebay.com/sch/i.html?_nkw=patagonia+{sty}",
            "created_at": ts,
            "updated_at": ts,
        })
    return rows


def main():
    ap = argparse.ArgumentParser()
    g = ap.add_mutually_exclusive_group()
    g.add_argument("--clean", action="store_true")
    g.add_argument("--status", action="store_true")
    args = ap.parse_args()
    try:
        if args.clean:
            print(f"테스트 매물 삭제: {delete_deals_by_prefix(PREFIX)}건")
        elif args.status:
            print(f"테스트 {count_deals(PREFIX)}건 / 전체 {count_deals()}건")
        else:
            rows = build_rows()
            upsert_deals(rows)
            print(f"테스트 매물 {len(rows)}건 저장. 확인 후 'python seed_test_deals.py --clean' 으로 삭제하세요.")
            for r in rows:
                print(f"  {r['external_id']:14} {r['condition']:4} {r['origin_country']:5} {r['size']:3} {r['price_krw_direct']:>9,}원")
    except SupabaseError as e:
        sys.exit(str(e))


if __name__ == "__main__":
    main()
