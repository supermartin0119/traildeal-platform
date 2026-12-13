# Project Handover: TrailDeal (파타고니아 실시간 직구 최저가 비교 & 구매대행 자동화 플랫폼)

> 2026-12-11 받은 인수인계 원문. 원문이 3장 SQL 블록에서 끊겨 있어 그 뒤 내용은 없음.

## 1. 프로젝트 배경 및 비즈니스 모델
- **서비스명:** TrailDeal (트레일딜)
- **목표:** 파타고니아(Patagonia) 신품 핫딜 및 상태 좋은 빈티지/중고 매물을 해외 주요 플랫폼(1차: eBay US, 2차: Backcountry, REI, Moosejaw, Worn Wear 등)에서 자동 수집·비교하여 한국 소비자에게 관부가세 및 해외배송비가 포함된 **최종 실구매가(KRW)**와 사이즈 가이드를 제공하는 무인 자동화 플랫폼.
- **핵심 UX 원칙 (Frictionless):** 회원가입 및 로그인 없이 비로그인 방문자(`anon`)가 사이트 접속 즉시 100% 모든 기능(매물 조회, 필터링, 관부가세 포함 가격 계산, 제휴 링크 이동, 비회원 구매대행 간편 신청)을 이용할 수 있도록 설계.
- **수익 모델 (Dual Monetization):**
  1. **어필리에이트 커미션:** `[직구하기]` 클릭 시 고유 추적 파라미터(`campid` 등)가 붙은 링크로 이동하여 eBay Partner Network(EPN), AvantLink, Impact를 통해 수수료 정산.
  2. **비회원 구매대행 마진:** 직구가 어려운 고객을 위해 `[구매대행 신청]` 버튼 클릭 시 로그인 없이 수령인·연락처·배송지·개인통관고유부호만 입력받아 접수하는 간편 모달 제공 및 구매대행 수수료 수취.

## 2. 기술 스택 및 현재 구축된 인프라 상세
- **로컬 프로젝트 경로:** `$HOME\Desktop\traildeal-platform` (Windows 환경)
- **GitHub 저장소:** `supermartin0119/traildeal-platform` (`main` 브랜치 푸시 시 GitHub Actions로 Cloudflare Workers 자동 배포)
- **Frontend (Next.js):**
  - Root Directory: `frontend`
  - 배포 호스팅: **Cloudflare Workers** (OpenNext, 2026-12-12 Vercel에서 이전)
  - **Live URL:** `https://www.gotraildeal.com` (테스트 `https://traildeal.happywooshin.workers.dev`)
  - 패키지: `@supabase/supabase-js` 설치 완료, `frontend/src/utils/supabase.ts` 클라이언트 모듈 생성 완료.
- **Database (Supabase PostgreSQL):**
  - 프로젝트명: `traildeal-db` (Organization: `TrailDeal`, Region: `Northeast Asia (Seoul)`)
  - **Project URL:** `https://dgqctnpsjjrkvlehhhts.supabase.co`
  - **보안 정책(RLS):** `public.deals` 테이블 RLS 활성화 및 `anon`, `authenticated` 대상 `SELECT` 공개 허용 정책(`Allow public read access`) 적용 완료.
- **Backend (Python Scraper / Collector):**
  - Root Directory: `backend`
  - 역할: eBay Browse API 등을 호출하여 파타고니아 매물(STY 코드, 모델명, 신품/중고 여부, 외화 가격, 현지 배송비, 원화 환산 실구매가, 사이즈, 컬러, 실물 이미지 URL, 어필리에이트 URL)을 수집·가공 후 Supabase `deals` 테이블에 Upsert.

## 3. 데이터베이스 스키마 (`public.deals` — 생성 완료)
`backend/schema.sql` 참고.

## 4. 환경변수 현황 (값은 .env 파일에만 — 여기 적지 않음)
- 프론트엔드 (`frontend/.env.local`, GitHub Variables — Cloudflare 빌드 때 사용): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`(sb_publishable_…)
- 백엔드 (`backend/.env`): `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`(sb_secret_…), `EBAY_CLIENT_ID`·`EBAY_CLIENT_SECRET`(eBay Developers 심사 중), `EBAY_CAMPAIGN_ID`(EPN 캠페인 ID, 설정됨)

## 5. 개발 태스크 (우선순위순)
1. **프론트 ↔ Supabase deals 연동** — 최신순 조회, 0건이면 샘플(Mock) 카드로 대체, 1건 이상이면 DB 데이터. STY·NEW/USED·사이즈·최대 예산 필터와 원화 계산 검증.
2. **비회원 구매대행 신청** — `proxy_orders` 테이블(anon INSERT만, SELECT 차단), 모달(자동: title·STY·사이즈·상품 URL·예상 견적 / 입력: 수령인·휴대폰·주소·개인통관고유부호 P+12자리), 텔레그램/이메일 알림(확장 구조), 접수 완료 화면.
3. **수집기 점검 + 시드 스크립트** — 신규 키 포맷(sb_secret_…)·external_id upsert 호환, `backend/seed_test_deals.py`(Retro-X 23056, Torrentshell 85240, Baggies 57022 등 넣고 지우기).
4. **어필리에이트 링크 빌더 모듈화** — 플랫폼별(eBay·Backcountry·REI…) 파라미터를 환경변수 유무에 따라 안전하게 조립.

## 6. 진행 현황 (2026-12-11 종료 시점)
- 라이브: https://www.gotraildeal.com (main push = 배포). 마지막 커밋 efb2f96.
- eBay Production 키 + 4시간마다 GitHub Actions 자동 수집 (`.github/workflows/collect-ebay.yml`). 10개 모델, 약 240건.
- 모델 10개(`frontend/src/data/models.ts`, `backend/ebay_collector.py` TARGETS): 레트로-X, 스냅-T, 토렌트쉘 3L, 다운 스웨터, 나노 퍼프, 베터 스웨터, 피츠로이 다운 후디/재킷, 레트로 파일, R1 에어 풀집 후디. 국내 정가·품번·핏은 patagonia.co.kr 확인값.
- 환율: Frankfurter v2 자동 (/api/fx, 수집기). 사이즈: 공식 남성 신체 사이즈표 + 몸 가슴둘레 입력. 비공식 실측표는 삭제.
- 화면: 매물 보기 / 사이즈 가이드 / 관부가세 계산기. 구매대행·개인정보처리방침은 플래그로 꺼 둠.

- 2026-12-12 브랜드별 구조로 변경 (커밋 0299496): /patagonia, 헤더 브랜드 탭, /calculator. / → /patagonia 임시 307. 브랜드 추가 방법은 CLAUDE.md §6.
- Impact 마켓플레이스 신청 거부(2026-12-12) → docs/AFFILIATE_APPLICATIONS.md.

## 7. 다음 할 일 (2026-12-12~)
0-0. **뉴발란스 추가 (2026-12-12)** — /new-balance. eBay 정품 보증(AG) 매물만 수집 (backend NB_TARGETS, platform "eBay 정품감정 (US)", 배송지 필터 19720). 모델 단위 키 NB990V6·NB993·NB2002R·NB1906R·NB9060, 국내 정가는 nbkorea.com 2026-12-12 확인 (530은 AG 최저가가 국내가 129,000원보다 비싸 제외). 신발 사이즈는 제목에서 US 남성 사이즈+발볼(2E/4E) 추출, 국내 mm = (US+18)×10. 매물 카드 "✓ eBay 정품 감정 후 발송". 미확인: AG 매물을 배대지 주소로 주문 시 감정·발송이 정상인지 (eBay 안내는 미국 주소면 적용, 사서함 제외).
0-1. **(나중에) 사이트용 개인정보처리방침 공개** — 구매대행과 별개. Backcountry 약관 14조가 게시 요구("to the extent applicable"). 내용: 자동 수집(Cloudflare observability 접속 기록·IP 가능), 수집 안 함(이름·연락처 등, 입력 양식 없음), 브라우저 저장값(가슴둘레 localStorage, 서버 전송 없음), 제휴 링크 클릭 시 외부 판매처 쿠키·정책 적용, 보관 기간, 문의처. 구매대행 항목은 기능 켤 때 추가. 필요한 것: 운영자 이름(상호)·사이트 전용 문의 이메일 (사용자에게 받기). 현재 /privacy 는 구매대행용이라 플래그로 숨김.
0. **(보류 2026-12-13 사용자 결정) 아크테릭스 추가** (대표 모델 5~10개, 국내 공식몰 정가·사이즈표 확인값만, 가품 많은 Beta·Atom 주의) → 노스페이스(국내·미국 공통 판매 모델만). 브랜드 2개가 되면 / 에 브랜드 목록 페이지.
1. ~~EPN 가입~~ 완료 (2026-12-12, 개인 명의 Wooshin Lim, 표시 이름 TrailDeal, 통화 USD). 캠페인 `default` ID 5339279713 → `backend/.env`·GitHub Secret `EBAY_CAMPAIGN_ID` 반영, 수집 후 매물 240건 모두 공식 제휴 링크(campid) 확인. 조건: 의류 4%, 클릭 후 1일, 마지막 클릭.
   - 2026-12-12 Finance Settings: Billing·Tax Information(간접세 미등록) 완료, Tax Documents W-8BEN(개인, 한미 조약 혜택) 제출 → In Review. Payout Information(계좌/PayPal)은 지급 시점에 요구됨.
   - eBay 계정 소유자 이름을 여권 철자 Woosin Lim 으로 변경함(2026-12-12). EPN 쪽 이름에 반영 안 되면 EPN 지원에 문의. 남은 일(사용자): W-8BEN 검토 결과 메일 확인.
2. **다른 판매처 연결 검토** — 공식 피드/API만(스크래핑 금지). 후보: AvantLink·Impact 등 제휴 네트워크의 상품 피드(Backcountry, REI 등). 각 네트워크 가입·광고주 승인 조건, 피드 약관(가격 표시 갱신 주기 등)을 공식 문서로 먼저 확인. Moosejaw는 운영 여부 재확인 필요.
3. ~~도메인 연결~~ 완료 (gotraildeal.com, Cloudflare Workers).
   - 남은 정리: 며칠(2026-12-12부터) 문제없으면 Vercel 프로젝트의 Git 자동 배포 끄기·도메인 해제 (프로젝트는 되돌리기용으로 유지).
4. 구매대행 오픈 전: 개인정보처리방침 [ ] 채우기, 통신판매업 신고, GitHub Variable `NEXT_PUBLIC_PROXY_ORDERS_ENABLED=1` + 구매대행 API용 서버 비밀값을 Worker secret으로(`wrangler secret put`), 텔레그램 키.

## 미완료 (2026-12-12 세션 끊김)
- 살로몬·호카 조사 완료(2026-12-12) → docs/SALOMON_HOKA.md. 가격 표시 개선 완료(2026-12-12, 로컬): CALCULATED 배송비 0 버그 수정(contextualLocation, 배송비 모르는 매물 제외), 국제배송비 의류 18,000·신발 23,000, /forwarder 안내 페이지, 매물 카드·푸터·계산기에 배대지 기준 명시. 2026-12-12 푸시·배포 완료
- 뉴발란스 공식 아울렛 일반 링크 안내(officialStores) 2026-12-12 푸시·배포 완료

## Buyee 일본 중고 링크 (2026-12-12)
- /patagonia 매물 목록 위 접이식 "일본 중고 시세도 보기": 모델별 Buyee 메루카리 검색 링크(`ModelInfo.jpQuery`, BrandHome `buyeeSearchUrl`). 가격 수집·표시 없음 (메루카리·야후옥션 공식 피드 없음, 스크래핑 금지).
- 제휴: Buyee는 Indoleads 네트워크(CPS, 쿠키 30일, 보류 45일, 딥링크 허용 — Indoleads 공지 2026-05-07 기준). 수수료율·금지 홍보 방식·한국 사이트 승인 여부는 공개 페이지에 없음 → Indoleads 가입 후 오퍼 약관 확인(사용자). 승인 전까지 일반 링크(nofollow), 승인되면 딥링크로 감싸고 rel=sponsored.
- 뉴발란스는 정품 보증 매물만 다루므로 일본 중고 링크 없음. ZenMarket은 제휴 프로그램 없음, 몽벨 일본몰은 제휴·피드 없음 → 보류. REI(AvantLink 약 5%)는 배대지 배송 정책 확인 후 신청 검토.

## 살로몬 추가 (2026-12-13)
- /salomon (frontend/src/data/brands/salomon.ts, backend SAL_TARGETS). 뉴발란스와 같은 방식: eBay 정품 보증 신품만, 신발 사이즈. 상세·근거는 docs/SALOMON_HOKA.md. 호카는 보류.

## 2026-12-13 모델 추가 · 추천 표시
- 파타고니아 9개 추가 (patagonia.co.kr 2026-12-13 정가·품번·공식 핏): 잭슨 글래이셔 27921, 클래식 레트로-X 베스트 23049, 베터 스웨터 베스트 25882, 후디니 24142, 이스머스 재킷 26992(이스머스 덱 재킷 제외), R2 테크페이스 83627, 마이크로 퍼프 후디 84031, 레트로 파일 베스트 22822, 다운 스웨터 후디 84702. 기존 10개 정가도 같은 날 일치 확인.
- 뉴발란스 992 추가(국내 309,000, U992 일반 컬러). 878은 eBay 정품 보증 매물 10건·국내가보다 싼 것 1건(국내 세일 119,000)이라 제외.
- 추천(★) 표시: eBay 판매자 긍정 평가 99.5% 이상·평가 500건 이상 + 국내 정가 대비 새 제품 30%·중고 50% 이상 저렴 (frontend/src/utils/recommend.ts). 판매자 평판은 deals.seller_feedback_pct / seller_feedback_score (schema.sql 맨 아래 ALTER). 컬럼이 없으면 수집기는 빼고 저장, 화면은 표시 안 함. 추정(dry-run): 파타고니아 93건, 뉴발란스 33건, 살로몬 0건.
- 공통 제외어에 "W'S" 추가 (여성용 표기).

## 랄프로렌 추가 (2026-12-13)
- /ralph-lauren (frontend/src/data/brands/ralph-lauren.ts, backend RL_TARGETS). 모델 7개: 커스텀 슬림핏 메시 폴로 209,000 · 클래식핏 메시 폴로 199,000 · 클래식핏 옥스포드 259,000 · 케이블 니트 코튼 스웨터 299,000 · 케이블 니트 쿼터 지퍼 369,000 · 고햄 다운 재킷 639,000 · 고햄 다운 베스트 499,000 (ralphlauren.co.kr 2026-12-13, 같은 이름 여러 가격이면 기본형 최저 정가).
- 가품이 많아 수집기는 판매자 긍정 평가 99% 이상·평가 100건 이상만 (`seller_min`). 빅앤톨(2XB·XLT 등)·롱슬리브 폴로·울/캐시미어·고햄 하이브리드/글로시/코트 제외.
- 사이즈표: 공식몰 상품 페이지 '사이즈 표'의 남성 신체 치수(범위 위쪽 값). KR 표기 S=95·M=100…
- 시험 수집: 7개 모델 합계 약 140건, 전부 국내 정가보다 쌈, 추천 기준 통과 약 90건.

## 가품 후기 판매자 제외 (2026-12-13)
- backend/seller_check.py: eBay Feedback API(GET /commerce/feedback/v1/feedback, 앱 토큰 scope commerce.feedback.readonly, 하루 5,000회)로 판매자가 받은 최근 피드백 200개를 읽어 가품 언급(fake/counterfeit/replica/not authentic, "not fake" 같은 부정 제외)이 있으면 그 판매자 매물 전부 제외. 긍정 평가 댓글은 counterfeit/replica/inauthentic만 인정 (오탐: "가품인 줄 알았는데 정품").
- 대상: 정품 보증이 없는 eBay 개인 판매자 매물(파타고니아·랄프로렌). 시험: 판매자 446명 중 16명, 매물 43건 제외.
- 캐시 테이블 seller_checks(schema.sql 맨 아래, 7일마다 재검사). 테이블이 없으면 매번 조회(실행당 약 450회 × 하루 6회 ≈ 2,700회).

## 룰루레몬 추가 (2026-12-13)
- 브랜드 탐색(eBay 신품 중간값 → 실구매가 vs 국내가): 룰루레몬 ABC 팬츠 약 30% 저렴(중고 60%), 버켄스탁 보스턴 38%, 리바이스 501·닥터마틴 1460은 국내 공식 정가 미확인, 필슨은 중고만 메리트. 온·아식스(카야노14·젤1130)·칼하트 WIP는 국내가 더 쌈. 사용자 결정: 룰루레몬만 추가.
- /lululemon (frontend/src/data/brands/lululemon.ts, backend LULU_TARGETS). 모델 5개(lululemon.co.kr 2026-12-13 할인 전 정가): ABC 슬림 핏 팬츠 184,000 · ABC 클래식 핏 팬츠 184,000 · ABC 조거 184,000 · 메탈 벤트 테크 숏슬리브 93,000 · 멘즈 원더 퍼프 재킷 464,000. 골프 트라우저(198,000)·반바지·풀온 팬츠 제외.
- 정품 보증 없음 → 랄프로렌과 같은 `seller_min`(99%/100건) + 가품 후기 판매자 제외.
- 바지 사이즈: 수집기 `size_kind: "waist"` → common.extract_waist 가 "W32" 저장 (32x32, W32, 32W, Size 32, 인심 표기 뒤 숫자 하나). 화면은 "허리 32인치 (83.8cm)", 사이즈 가이드에 공식 바지 사이즈표(BrandConfig.waistChart). 상의 국내 표기는 룰루레몬만 XL=115·XXL=120 (BrandConfig.sizeKrLabels).
- 공통 extract_size: LG/LRG → L, MED → M 추가.
- 수집 결과(2026-12-13): 룰루레몬 약 128건, 화면 118건(국내가보다 싼 것)·추천 41건. 메탈 벤트 새 제품은 국내가와 비슷해 중고 위주.
