import os
import re
import base64
import requests
from datetime import datetime

EBAY_CLIENT_ID = os.getenv("EBAY_CLIENT_ID", "여기에_EBAY_APP_ID_입력")
EBAY_CLIENT_SECRET = os.getenv("EBAY_CLIENT_SECRET", "여기에_EBAY_CERT_ID_입력")
EBAY_CAMPAIGN_ID = os.getenv("EBAY_CAMPAIGN_ID", "여기에_EPN_CAMPAIGN_ID_입력")
SUPABASE_URL = os.getenv("SUPABASE_URL", "여기에_SUPABASE_URL_입력")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_KEY", "여기에_SUPABASE_KEY_입력")

TARGET_QUERIES = [
    {"query": "Patagonia Classic Retro-X Jacket 23056", "sty": "23056", "kr_name": "클래식 레트로-X 자켓"},
    {"query": "Patagonia Synchilla Snap-T 25450", "sty": "25450", "kr_name": "신칠라 스냅-티 풀오버"},
    {"query": "Patagonia Torrentshell 3L 85240", "sty": "85240", "kr_name": "토렌트쉘 3L 레인 자켓"},
    {"query": "Patagonia Down Sweater 84674", "sty": "84674", "kr_name": "다운 스웨터 자켓"},
]

def get_ebay_access_token():
    auth_str = f"{EBAY_CLIENT_ID}:{EBAY_CLIENT_SECRET}"
    b64_auth = base64.b64encode(auth_str.encode()).decode()
    url = "https://api.ebay.com/identity/v1/oauth2/token"
    headers = {"Content-Type": "application/x-www-form-urlencoded", "Authorization": f"Basic {b64_auth}"}
    data = {"grant_type": "client_credentials", "scope": "https://api.ebay.com/oauth/api_scope"}
    res = requests.post(url, headers=headers, data=data, timeout=15)
    res.raise_for_status()
    return res.json()["access_token"]

def extract_size_from_title(title: str) -> str:
    t = title.upper()
    if re.search(r'\b(EXTRA SMALL|XS)\b', t): return "XS"
    if re.search(r'\b(SMALL|SIZE S)\b', t): return "S"
    if re.search(r'\b(MEDIUM|SIZE M)\b', t): return "M"
    if re.search(r'\b(LARGE|SIZE L)\b', t): return "L"
    if re.search(r'\b(XL|EXTRA LARGE|X-LARGE)\b', t): return "XL"
    return "M"

def build_affiliate_url(raw_item_url: str) -> str:
    separator = "&" if "?" in raw_item_url else "?"
    return f"{raw_item_url}{separator}mkcid=1&mkrid=711-53200-19255-0&siteid=0&campid={EBAY_CAMPAIGN_ID}&toolid=10001"

def fetch_and_sync_ebay_deals():
    token = get_ebay_access_token()
    headers = {
        "Authorization": f"Bearer {token}",
        "X-EBAY-C-MARKETPLACE-ID": "EBAY_US",
        "X-EBAY-C-ENDUSERCTX": f"affiliateCampaignId={EBAY_CAMPAIGN_ID},affiliateReferenceId=traildeal"
    }
    collected_items = []
    for target in TARGET_QUERIES:
        search_url = "https://api.ebay.com/buy/browse/v1/item_summary/search"
        params = {"q": target["query"], "limit": 10, "filter": "buyingOptions:{FIXED_PRICE},price:[40..280],priceCurrency:USD"}
        res = requests.get(search_url, headers=headers, params=params, timeout=15)
        if res.status_code != 200: continue
        for item in res.json().get("itemSummaries", []):
            raw_cond = item.get("condition", "Used").upper()
            condition = "NEW" if "NEW" in raw_cond else "USED"
            price_val = float(item.get("price", {}).get("value", 0))
            shipping_opts = item.get("shippingOptions", [])
            shipping_val = float(shipping_opts[0].get("shippingCost", {}).get("value", 0)) if shipping_opts else 0.0
            raw_url = item.get("itemWebUrl", "")
            collected_items.append({
                "external_id": f"ebay_{item.get('itemId')}",
                "sty_code": target["sty"],
                "model_name_kr": target["kr_name"],
                "title": item.get("title", ""),
                "condition": condition,
                "platform": "eBay (US)",
                "origin_country": "US",
                "price_foreign": price_val,
                "local_shipping": shipping_val,
                "size": extract_size_from_title(item.get("title", "")),
                "image_url": item.get("image", {}).get("imageUrl"),
                "affiliate_url": item.get("itemAffiliateWebUrl") or build_affiliate_url(raw_url),
                "updated_at": datetime.utcnow().isoformat()
            })
    print(f"[{datetime.now()}] 총 {len(collected_items)}건 수집 완료!")
    if SUPABASE_URL.startswith("http") and collected_items:
        sb_headers = {"apikey": SUPABASE_KEY, "Authorization": f"Bearer {SUPABASE_KEY}", "Content-Type": "application/json", "Prefer": "resolution=merge-duplicates"}
        sb_res = requests.post(f"{SUPABASE_URL}/rest/v1/deals", headers=sb_headers, json=collected_items, timeout=15)
        print("Supabase DB 동기화 상태:", sb_res.status_code)

if __name__ == "__main__":
    fetch_and_sync_ebay_deals()
