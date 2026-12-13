"""백엔드 공통: 환경변수, Supabase REST, 원화 실구매가 계산, 사이즈 추출."""
import math
import os
import re

import requests
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

SUPABASE_URL = (os.getenv("SUPABASE_URL") or "").rstrip("/")
# 신규 키(sb_secret_...) 기준. 예전 이름도 허용
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("SUPABASE_SERVICE_KEY") or ""
# 기준 환율 (USD→KRW). 수집할 때마다 Frankfurter v2(키 불필요)에서 최신값을 받고,
# 실패하면 .env 의 EXCHANGE_RATE, 그것도 없으면 아래 기본값. 프런트 /api/fx 와 같은 출처.
FX_FALLBACK = float(os.getenv("EXCHANGE_RATE") or 1320)
FX_URL = "https://api.frankfurter.dev/v2/rates?base=usd&quotes=krw"


def fetch_usd_krw() -> float:
    try:
        r = requests.get(FX_URL, timeout=10)
        r.raise_for_status()
        rate = float(r.json()[0]["rate"])
        if 500 < rate < 3000:
            return round(rate, 2)
    except Exception as e:  # noqa: BLE001 — 환율 실패로 수집 전체를 멈추지 않는다
        print(f"  환율 조회 실패, 기본값 {FX_FALLBACK} 사용: {e}")
    return FX_FALLBACK


EXCHANGE_RATE = fetch_usd_krw()

# ---------------------------------------------------------------- Supabase
class SupabaseError(RuntimeError):
    pass


def _sb_headers(extra=None):
    if not SUPABASE_URL.startswith("http") or not SUPABASE_KEY:
        raise SupabaseError("backend/.env 에 SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY 가 필요합니다.")
    # 신규 API 키는 JWT가 아니므로 apikey 헤더로만 보낸다 (Supabase 문서 권장)
    h = {"apikey": SUPABASE_KEY, "Content-Type": "application/json"}
    if extra:
        h.update(extra)
    return h


def _check(res, what):
    if res.status_code >= 300:
        hint = ""
        if '"42501"' in res.text:
            hint = "\n → 테이블 권한 없음. Supabase SQL Editor에서 backend/schema.sql 의 GRANT 문을 실행하세요."
        raise SupabaseError(f"{what} 실패 HTTP {res.status_code}: {res.text[:300]}{hint}")
    return res


def has_deal_columns(cols):
    """deals 테이블에 해당 컬럼이 있는지 (없으면 PostgREST 400)"""
    res = requests.get(f"{SUPABASE_URL}/rest/v1/deals", params={"select": ",".join(cols), "limit": 1},
                       headers=_sb_headers(), timeout=15)
    return res.status_code == 200


def upsert_deals(rows):
    """external_id 기준 upsert. 반환: 보낸 건수"""
    if not rows:
        return 0
    res = requests.post(
        f"{SUPABASE_URL}/rest/v1/deals",
        params={"on_conflict": "external_id"},
        headers=_sb_headers({"Prefer": "resolution=merge-duplicates,return=minimal"}),
        json=rows,
        timeout=20,
    )
    _check(res, "deals upsert")
    return len(rows)


def delete_deals_by_prefix(prefix):
    """external_id 가 prefix 로 시작하는 행 삭제. 반환: 삭제 건수"""
    res = requests.delete(
        f"{SUPABASE_URL}/rest/v1/deals",
        params={"external_id": f"like.{prefix}*"},
        headers=_sb_headers({"Prefer": "return=representation"}),
        timeout=20,
    )
    _check(res, "deals 삭제")
    return len(res.json())


def delete_stale_deals(platform, before_iso):
    """해당 플랫폼에서 before_iso 이전에 마지막으로 확인된 매물 삭제 (판매 완료·종료·조건 이탈). 반환: 삭제 건수"""
    res = requests.delete(
        f"{SUPABASE_URL}/rest/v1/deals",
        params={"platform": f"eq.{platform}", "updated_at": f"lt.{before_iso}", "select": "external_id"},
        headers=_sb_headers({"Prefer": "return=representation"}),
        timeout=20,
    )
    _check(res, "오래된 deals 삭제")
    return len(res.json())


def count_deals(prefix=None):
    params = {"select": "external_id"}
    if prefix:
        params["external_id"] = f"like.{prefix}*"
    res = requests.get(f"{SUPABASE_URL}/rest/v1/deals", params=params, headers=_sb_headers(), timeout=20)
    _check(res, "deals 조회")
    return len(res.json())


# ---------------------------------------------------------------- 가격 계산
# frontend/src/utils/calculators.ts 와 같은 규칙 (바꾸면 양쪽 같이)
DUTY_FREE_LIMIT_USD = {"US": 200, "OTHER": 150}
# 배대지(델라웨어) → 한국 국제배송비 추정. 의류 2~3lb, 신발은 박스 포함 4~5lb (2026-12 배대지 요금 확인)
FORWARDER_SHIPPING_KRW = {"apparel": 18000, "shoe": 23000}
KR_DOMESTIC_SHIPPING_KRW = 3500
CARD_FEE = 1.012
DUTY_RATE = 0.13
VAT_RATE = 0.10


def landed_cost_krw(origin_country, price_foreign=0.0, local_shipping=0.0, price_krw_direct=0,
                    exchange_rate=EXCHANGE_RATE, kind="apparel"):
    """관부가세·배송비 포함 최종 실구매가(원). kind: apparel | shoe (국제배송비 기준)"""
    if origin_country == "KR":
        return int(price_krw_direct or 0) + KR_DOMESTIC_SHIPPING_KRW
    total_foreign = float(price_foreign or 0) + float(local_shipping or 0)
    item_krw = math.ceil(total_foreign * exchange_rate * CARD_FEE)
    intl = FORWARDER_SHIPPING_KRW[kind]
    if total_foreign <= DUTY_FREE_LIMIT_USD.get(origin_country, 150):
        return item_krw + intl
    taxable = total_foreign * exchange_rate + intl
    duty = math.floor(taxable * DUTY_RATE / 10) * 10
    vat = math.floor((taxable + duty) * VAT_RATE / 10) * 10
    return item_krw + intl + duty + vat


# ---------------------------------------------------------------- 사이즈
UNKNOWN_SIZE = "N/A"  # 화면에는 "사이즈 확인 필요"로 표시

# "X LARGE"/"X SMALL" 은 넣지 않는다 — "Retro-X Large" 를 XL 로 오인
_SIZE_PATTERNS = [
    ("XXL", r"\b(XXL|2XL|XX-LARGE|XX LARGE)\b"),
    ("XL", r"\b(XL|X-LARGE|EXTRA LARGE|EXTRA-LARGE)\b"),
    ("XS", r"\b(XS|X-SMALL|EXTRA SMALL|EXTRA-SMALL)\b"),
    ("L", r"\b(LARGE|LG|LRG)\b"),
    ("M", r"\b(MEDIUM|MED)\b"),
    ("S", r"\bSMALL\b"),
]
# 한 글자 사이즈(S/M/L)는 오탐이 많아 'Size M', 'Sz L', "Men's M", '- M', 끝의 ' M' 같은 문맥에서만 인정
_SINGLE = r"(?:\bSIZE\s*|\bSZ\.?\s*|\bMEN'?S\s+|\s[-/|,]\s*)([SML])\b|\s([SML])$"


# "M/XL", "S / M" 처럼 사이즈 두 개를 슬래시로 붙여 쓴 경우 (어느 쪽인지 알 수 없음)
_PAIR = re.compile(r"\b(XXL|XL|XS|S|M|L)\s*/\s*(XXL|XL|XS|S|M|L)\b")


def extract_size(title: str) -> str:
    """제목에서 사이즈 하나를 찾는다. 없거나 서로 다른 사이즈가 둘 이상이면 UNKNOWN_SIZE."""
    t = (title or "").upper().replace("’", "'")
    if _PAIR.search(t):
        return UNKNOWN_SIZE
    found = set()
    for size, pat in _SIZE_PATTERNS:
        # 찾은 부분은 지워서 'EXTRA LARGE' 가 XL 과 L 로 두 번 잡히지 않게 한다
        t, n = re.subn(pat, " ", t)
        if n:
            found.add(size)
    m = re.search(_SINGLE, t.strip())
    if m:
        found.add(m.group(1) or m.group(2))
    return found.pop() if len(found) == 1 else UNKNOWN_SIZE


# ---------------------------------------------------------------- 바지 허리 사이즈 (인치)
# "32x32", "32 X 30", "W32", "32W", "Waist 32", "Size 32" → "W32". 못 찾거나 서로 다른 값이 둘 이상이면 UNKNOWN_SIZE
_WAIST_PATS = [
    re.compile(r"(?<![\d.])(2[6-9]|3\d|4[0-4])\s*[X×]\s*(?:2[6-9]|3[0-6])(?![\d.])"),
    re.compile(r"\bW\s?(2[6-9]|3\d|4[0-4])(?![\d.])"),
    re.compile(r"(?<![\d.])(2[6-9]|3\d|4[0-4])\s?W\b"),
    re.compile(r"\b(?:WAIST|SIZE|SZ\.?|MEN'?S|MENS|MEN)\s*[:#\-]?\s*(2[6-9]|3\d|4[0-4])(?!\d|\.\d|[\"”]|\s*[-–/]\s*\d|\s*(?:IN\b|INCH|L\b))"),
]


def extract_waist(title: str) -> str:
    t = (title or "").upper().replace("’", "'")
    found = set()
    for pat in _WAIST_PATS:
        found.update(m.group(1) for m in pat.finditer(t))
    if not found:
        # 문맥 없는 숫자 하나 ("... 32L Warpstreme 31 Black"): 인심 길이(32L, 34") 를 지우고 남은 26~44 가 하나뿐일 때만
        rest = re.sub(r"(?<![\d.])\d{2}\s*(?:[\"”]\s*L?|L)\b|\$\s?\d+|\d+\s*(?:FILL|%)", " ", t)
        nums = re.findall(r"(?<![\d.$])(2[6-9]|3\d|4[0-4])(?![\d%]|\.\d)", rest)
        if len(set(nums)) == 1:
            found.add(nums[0])
    return f"W{found.pop()}" if len(found) == 1 else UNKNOWN_SIZE


# 남성 모델 기준 사이즈표를 쓰므로 여성·아동용은 수집하지 않는다
EXCLUDE_TITLE = re.compile(r"\b(WOMEN|WOMEN'?S|W'S|WMNS|WOMANS?|LADIES|GIRLS?|BOYS?|KIDS?|YOUTH|TODDLER|BABY|INFANT)\b")


def is_excluded_title(title: str) -> bool:
    return bool(EXCLUDE_TITLE.search((title or "").upper().replace("’", "'")))


# ---------------------------------------------------------------- 신발 사이즈 (미국 남성)
# 반환: "10", "10.5", 발볼이 넓으면 "10 2E" / "10 4E". 못 찾거나 서로 다른 사이즈가 둘 이상이면 UNKNOWN_SIZE
# "Men's 12 W 13.5" 처럼 여성 사이즈를 함께 적은 경우 W 뒤 숫자는 여성 사이즈라 무시한다.
_SHOE_NUM = r"(\d{1,2}(?:\.[05])?)"
_SHOE_CTX = re.compile(
    r"(?:\bSIZE|\bSZ\.?|\bUS|\bMEN'?S|\bMENS|\bMEN|\bM)\s*[:#\-]?\s*" + _SHOE_NUM +
    r"(?!\s*[-–/,&]\s*\d)"                   # "8-13", "10/11", "10.5,9.5" 같은 범위·목록은 제외
    r"(?:M\b)?(?![\d.])")                     # "9M" (M = 남성/보통 발볼)
_SHOE_TAIL = re.compile(r"\b" + _SHOE_NUM + r"\s*(?:4E|2E|EE|D)\b")  # "11D", "12.5 2E" (앞에 문맥 없이)
_WIDE4 = re.compile(r"\b(4E|EEEE|X-?WIDE|EXTRA[ -]WIDE)\b")
_WIDE2 = re.compile(r"\b(2E|EE|WIDE)\b|\d\s*W\b(?!\s*\d)")


def extract_shoe_size(title: str) -> str:
    t = (title or "").upper().replace("’", "'")
    nums = set()
    for m in list(_SHOE_CTX.finditer(t)) + list(_SHOE_TAIL.finditer(t)):
        num = float(m.group(1))
        if 4 <= num <= 16:
            nums.add(f"{num:g}")
    if len(nums) != 1:
        return UNKNOWN_SIZE
    width = "4E" if _WIDE4.search(t) else "2E" if _WIDE2.search(t) else ""
    return nums.pop() + (f" {width}" if width else "")
