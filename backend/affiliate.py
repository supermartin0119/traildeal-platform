"""플랫폼별 어필리에이트 링크 빌더.

원칙
- 추적 ID(환경변수)가 없으면 원래 URL을 그대로 돌려준다 (빈 campid 같은 깨진 링크 금지).
- API가 공식 제휴 링크(eBay itemAffiliateWebUrl 등)를 주면 그것을 우선 사용한다.
- 새 플랫폼은 BUILDERS 에 함수 하나 추가.

환경변수
  EBAY_CAMPAIGN_ID      eBay Partner Network 캠페인 ID
  EBAY_CUSTOM_ID        (선택) EPN customid — 유입 구분용
  AVANTLINK_WEBSITE_ID  AvantLink 웹사이트 ID (Backcountry, REI 등 AvantLink 머천트)
  AVANTLINK_MERCHANT_IDS  "backcountry=12345,rei=67890" 형태 — 머천트별 ID
"""
import os
from urllib.parse import urlencode, urlparse, parse_qsl, urlunparse

from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

# eBay US 로터 ID (EPN 링크 생성기 기준). 다른 마켓 추가 시 여기에.
EBAY_MKRID = {"EBAY_US": "711-53200-19255-0"}


def _env(name):
    v = (os.getenv(name) or "").strip()
    # .env 에 남아 있는 한글 안내문 등 자리표시 값은 없는 것으로 취급
    if not v or any("가" <= ch <= "힣" for ch in v):
        return ""
    return v


def _add_params(url, params):
    parts = urlparse(url)
    q = dict(parse_qsl(parts.query, keep_blank_values=True))
    q.update({k: v for k, v in params.items() if v != ""})
    return urlunparse(parts._replace(query=urlencode(q)))


def ebay(url, marketplace="EBAY_US"):
    campid = _env("EBAY_CAMPAIGN_ID")
    if not campid:
        return url
    return _add_params(url, {
        "mkcid": "1",
        "mkrid": EBAY_MKRID.get(marketplace, EBAY_MKRID["EBAY_US"]),
        "siteid": "0",
        "campid": campid,
        "customid": _env("EBAY_CUSTOM_ID"),
        "toolid": "10001",
        "mkevt": "1",
    })


def _avantlink_merchant_id(merchant):
    for pair in _env("AVANTLINK_MERCHANT_IDS").split(","):
        if "=" in pair:
            k, v = pair.split("=", 1)
            if k.strip().lower() == merchant:
                return v.strip()
    return ""


def avantlink(merchant):
    def build(url):
        website_id = _env("AVANTLINK_WEBSITE_ID")
        merchant_id = _avantlink_merchant_id(merchant)
        if not website_id or not merchant_id:
            return url
        # AvantLink 딥링크 형식 — 승인 후 대시보드의 링크 생성기 결과와 대조할 것
        return "https://www.avantlink.com/click.php?" + urlencode(
            {"tt": "cl", "mi": merchant_id, "pw": website_id, "url": url}
        )
    return build


BUILDERS = {
    "ebay": ebay,
    "backcountry": avantlink("backcountry"),
    "rei": avantlink("rei"),
}


def build_affiliate_url(platform, url, official_affiliate_url=None):
    """platform: 'ebay' | 'backcountry' | 'rei' ...  모르는 플랫폼은 원래 URL."""
    if official_affiliate_url:
        return official_affiliate_url
    if not url:
        return url
    builder = BUILDERS.get((platform or "").lower())
    return builder(url) if builder else url


def is_tracking_ready(platform):
    p = (platform or "").lower()
    if p == "ebay":
        return bool(_env("EBAY_CAMPAIGN_ID"))
    if p in ("backcountry", "rei"):
        return bool(_env("AVANTLINK_WEBSITE_ID") and _avantlink_merchant_id(p))
    return False
