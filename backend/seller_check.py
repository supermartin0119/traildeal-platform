"""가품 후기가 있는 eBay 판매자 거르기.

eBay Feedback API (GET /commerce/feedback/v1/feedback, scope commerce.feedback.readonly, 앱 토큰으로 가능,
하루 5,000회 — 2026-12-13 developer analytics 확인)로 판매자가 받은 최근 피드백 댓글을 읽어,
"fake / counterfeit / not authentic" 같은 말이 있으면 그 판매자의 매물을 모두 뺀다.
검사 결과는 Supabase seller_checks 에 저장하고 RECHECK_DAYS 동안 다시 묻지 않는다 (테이블이 없으면 매번 조회).
"""
import base64
import re
from datetime import datetime, timedelta, timezone

import requests

from common import SUPABASE_URL, _sb_headers

FEEDBACK_URL = "https://api.ebay.com/commerce/feedback/v1/feedback"
FEEDBACK_SCOPE = "https://api.ebay.com/oauth/api_scope/commerce.feedback.readonly"
RECENT_LIMIT = 200   # 최근 피드백 몇 개를 볼지 (API 최대 200)
RECHECK_DAYS = 7
MAX_CALLS_PER_RUN = 600  # 하루 한도 5,000회 / 수집 6회 보다 넉넉히 작게

# "not fake", "no fakes" 같은 부정은 제외
FAKE_RE = re.compile(
    r"(?<!NOT )(?<!NO )(?<!N'T )(?<!NEVER )\b(FAKES?|COUNTERFEITS?|REPLICAS?|KNOCK[- ]?OFFS?|BOOTLEG)\b"
    r"|\bNOT (AUTHENTIC|GENUINE|REAL|LEGIT)\b|\bINAUTHENTIC\b")
# 긍정 평가 댓글은 "가품인 줄 알았는데 정품" 같은 말이 있어 강한 표현만 본다 (2026-12-13 오탐 확인)
STRONG_RE = re.compile(r"(?<!NOT )(?<!NO )\b(COUNTERFEITS?|REPLICAS?|INAUTHENTIC)\b")


def feedback_token(client_id, client_secret, token_url):
    b64 = base64.b64encode(f"{client_id}:{client_secret}".encode()).decode()
    res = requests.post(token_url, timeout=15,
                        headers={"Content-Type": "application/x-www-form-urlencoded", "Authorization": f"Basic {b64}"},
                        data={"grant_type": "client_credentials", "scope": FEEDBACK_SCOPE})
    return res.json()["access_token"] if res.status_code == 200 else None


def _fake_hits(token, seller):
    """판매자가 받은 최근 피드백 중 가품 언급 댓글. 조회 실패면 None"""
    res = requests.get(FEEDBACK_URL, timeout=15,
                       headers={"Authorization": f"Bearer {token}", "X-EBAY-C-MARKETPLACE-ID": "EBAY_US"},
                       params={"user_id": seller, "feedback_type": "FEEDBACK_RECEIVED", "limit": RECENT_LIMIT})
    if res.status_code != 200:
        return None
    hits = []
    for fb in res.json().get("feedbackEntries") or []:
        pattern = STRONG_RE if fb.get("commentType") == "POSITIVE" else FAKE_RE
        for key in ("feedbackComment", "followupComment"):
            text = ((fb.get(key) or {}).get("commentText") or "").upper().replace("’", "'")
            if pattern.search(text):
                hits.append(text[:120])
    return hits


def _load_cache():
    res = requests.get(f"{SUPABASE_URL}/rest/v1/seller_checks", params={"select": "seller,flagged,checked_at"},
                       headers=_sb_headers(), timeout=20)
    if res.status_code != 200:
        return None  # 테이블 없음
    return {r["seller"]: r for r in res.json()}


def _save_cache(rows):
    if rows:
        requests.post(f"{SUPABASE_URL}/rest/v1/seller_checks", params={"on_conflict": "seller"}, json=rows,
                      headers=_sb_headers({"Prefer": "resolution=merge-duplicates,return=minimal"}), timeout=20)


def flagged_sellers(sellers, token, save=True):
    """가품 후기가 있는 판매자 집합. 캐시를 쓰고, 이번 실행 조회 수는 MAX_CALLS_PER_RUN 까지"""
    cache = _load_cache()
    fresh_after = datetime.now(timezone.utc) - timedelta(days=RECHECK_DAYS)
    flagged, todo = set(), []
    for s in sellers:
        c = (cache or {}).get(s)
        if c and datetime.fromisoformat(c["checked_at"]) >= fresh_after:
            if c["flagged"]:
                flagged.add(s)
        else:
            todo.append(s)
    new_rows, calls, failed = [], 0, 0
    for s in todo[:MAX_CALLS_PER_RUN]:
        hits = _fake_hits(token, s)
        calls += 1
        if hits is None:
            failed += 1
            if (cache or {}).get(s, {}).get("flagged"):
                flagged.add(s)  # 조회 실패 시 이전 판정 유지
            continue
        if hits:
            flagged.add(s)
            print(f"    가품 후기: {s} ({len(hits)}건) {hits[0][:90]}")
        new_rows.append({"seller": s, "flagged": bool(hits), "hits": len(hits), "sample": hits[0] if hits else None,
                         "checked_at": datetime.now(timezone.utc).isoformat()})
    if save and cache is not None:
        _save_cache(new_rows)
    print(f"  판매자 후기 검사: 대상 {len(sellers)}명 · 새로 조회 {calls}회(실패 {failed}) · "
          f"미조회 {max(0, len(todo) - MAX_CALLS_PER_RUN)}명 · 가품 후기 판매자 {len(flagged)}명"
          + ("" if cache is not None else " (seller_checks 테이블 없음: 캐시 미사용)"))
    return flagged
