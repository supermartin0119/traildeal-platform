# TrailDeal (트레일딜)

파타고니아 신품 핫딜·중고 매물을 해외 플랫폼에서 자동 수집·비교해, 한국 소비자에게 **관부가세·해외배송비 포함 최종 실구매가(KRW)**와 사이즈 가이드를 보여 주는 무인 자동화 플랫폼.
배경·결정 사항 원문은 `docs/HANDOVER.md`.

## 1. 핵심 원칙

- **비로그인(anon) 100% 이용**: 매물 조회·필터·가격 계산·제휴 링크 이동·구매대행 신청까지 회원가입 없이.
- 수익: ① 어필리에이트 커미션(EPN `campid`, AvantLink, Impact) ② 비회원 구매대행 수수료.
- 수집 대상: 1차 eBay US(Browse API) → 2차 Backcountry, REI, Moosejaw, Worn Wear 등.
- **공식 API·제휴 피드만 사용.** 약관상 스크래핑을 금지하는 사이트는 긁지 않는다. 외부 API는 구현 전에 최신 공식 문서를 확인한다.

## 2. 보안·개인정보 (필수)

- 비밀값은 `backend/.env`, `frontend/.env.local`에만 둔다 (git 제외 확인됨). 커밋 전 `git status`로 확인.
- `SUPABASE_SERVICE_ROLE_KEY`(sb_secret_…)는 **백엔드 수집기 전용**. 프론트엔드·`NEXT_PUBLIC_*`에 절대 넣지 않는다.
- `deals` 테이블: RLS on, anon/authenticated `SELECT`만 허용. 새 테이블은 RLS 정책과 함께 `GRANT`도 해야 anon이 접근 가능.
- 구매대행 신청(수령인·연락처·주소·**개인통관고유부호**)은 개인정보:
  - 별도 테이블, RLS로 anon은 `INSERT`만, `SELECT/UPDATE/DELETE` 금지.
  - 수집·이용 동의 체크박스, 개인정보처리방침 페이지, 보관 기간 정해 파기.
  - 로그·에러 메시지에 개인정보를 남기지 않는다.

## 3. 구조

```
backend/
  common.py            .env 로드, Supabase REST(apikey 헤더), 원화 실구매가 계산, 사이즈 추출·여성/아동 제외
  affiliate.py         플랫폼별 어필리에이트 링크 빌더 (ID 없으면 원래 URL)
  ebay_collector.py    eBay Browse API 수집 → deals upsert (external_id 기준). --dry-run
  seed_test_deals.py   테스트 매물 넣기 / --clean / --status (external_id 'seed_', 제목 [TEST])
  schema.sql           deals 테이블 + RLS + GRANT
  proxy_orders.sql     구매대행 신청 테이블 + RLS(anon INSERT만) + GRANT
frontend/  Next.js 16 (App Router, Tailwind 4) — Cloudflare Workers 배포 (OpenNext, `.github/workflows/deploy-cloudflare.yml`)
  src/app/[brand]/page.tsx         브랜드 페이지 (/patagonia …). BRANDS에 없는 경로는 404. / → /patagonia 임시 307 (next.config.ts, 브랜드 목록 페이지 없음)
  src/app/[brand]/BrandHome.tsx    브랜드 화면: 매물 보기 · 사이즈 가이드
  src/app/calculator/              관부가세 계산기 (/calculator, 브랜드 공통, 국제배송비 직접 입력)
  src/app/forwarder/               배대지 기준 가격 안내 (/forwarder)
  src/data/brands.ts               브랜드 목록·BrandConfig·findModel(품번→브랜드·모델)
  src/data/brands/<slug>.ts        브랜드별 모델(국내 정가·품번·핏)·공식 사이즈표·구매 팁
  src/components/SiteHeader.tsx    공통 헤더: 브랜드 탭 · 계산기 · 환율 (SiteFooter.tsx, hooks/useFx.ts)
  src/app/api/proxy-orders/route.ts  구매대행 접수 API (검증·봇 차단·텔레그램 알림)
  src/app/privacy/page.tsx         개인정보처리방침 ([ ] 운영자 정보 채워야 함)
  src/data/deals.ts                deals 조회 → 0건·실패 시 mockDeals 대체
  src/components/ProxyOrderModal.tsx
  src/utils/calculators.ts         관부가세·실구매가 (backend/common.py 와 같은 규칙)
  src/utils/proxyOrder.ts          신청 검증 (DB CHECK 와 같은 규칙)
docs/  인수인계(HANDOVER.md), 제휴 신청 문구
```

- `frontend/AGENTS.md`: 이 Next.js 버전은 기존 지식과 다를 수 있음 → 코드 작성 전 `frontend/node_modules/next/dist/docs/` 확인.

## 4. 인프라

- GitHub `supermartin0119/traildeal-platform`, **`main` 푸시(frontend 변경) = Cloudflare 프로덕션 자동 배포** (GitHub Actions, Linux 빌드) → 푸시는 사용자 확인 후에만. Vercel 자동 배포도 아직 켜져 있으나 도메인은 연결 안 됨.
- Live: https://www.gotraildeal.com — 2026-12-12 Vercel → **Cloudflare Workers** 이전. 도메인·DNS 모두 Cloudflare, Worker 사용자 지정 도메인(www, 루트)이라 DNS 기록은 Cloudflare가 자동 관리. 루트 → www 308은 `next.config.ts` redirects, http → https는 Cloudflare "Always Use HTTPS". 테스트 주소 https://traildeal.happywooshin.workers.dev
  - 되돌리기: Workers 설정에서 사용자 지정 도메인 해제 → DNS에 @·www CNAME `22f6c10136e36aa9.vercel-dns-017.com` (DNS only) 추가
  - Cloudflare 주의: `cacheComponents`를 켜면 OpenNext에서 페이지가 멈춤(2026-12 기준). `'use cache'` 대신 fetch `next.revalidate` 사용. OpenNext는 Windows 미지원이라 빌드는 Actions에서
  - 설정: Secrets `CLOUDFLARE_API_TOKEN`(Edit Cloudflare Workers, gotraildeal.com 한정)·`CLOUDFLARE_ACCOUNT_ID`, Variables `NEXT_PUBLIC_SUPABASE_URL`·`NEXT_PUBLIC_SUPABASE_ANON_KEY`·(`NEXT_PUBLIC_PROXY_ORDERS_ENABLED`)
- Vercel 약관상 Hobby(무료)는 비상업용 전용이라 Cloudflare Workers 무료(하루 10만 요청, 요청당 CPU 10ms)로 이전함. 넘치면 Workers Paid 월 $5
- Supabase `traildeal-db` (Seoul): https://dgqctnpsjjrkvlehhhts.supabase.co

## 5. 명령어

| 위치 | 명령 |
|---|---|
| frontend | `npm run dev` / `npm run build` / `npm run lint` |
| backend | `.venv\Scripts\python ebay_collector.py [--dry-run]` · `.venv\Scripts\python seed_test_deals.py [--clean / --status]` (venv 없으면 `python -m venv .venv` → `.venv\Scripts\pip install -r requirements.txt`) |

## 6. 작업 관례

- 사용자 보고는 한국어. 화면 문구는 한국어(모델명·사이즈 표기는 원어 병기 가능).
- **브랜드 추가:** `src/data/brands/<slug>.ts` 작성 → `BRANDS`에 추가 → `backend/ebay_collector.py` TARGETS에 같은 품번 키로 추가. 매물은 `sty_code`가 그 브랜드 모델 키인 것만 해당 페이지에 보인다(DB에 brand 칸 없음) → 모델 키는 브랜드 사이에 겹치면 안 된다. 국내 정가·사이즈표는 그 브랜드 국내 공식몰 확인값만. 첫 화면(`/`)은 브랜드 목록 페이지 없이 파타고니아로 보내고, 브랜드 이동은 헤더 2줄째 브랜드 탭(`tabCaption` 한 줄 설명)으로 (2026-12-13 사용자 결정). 계획: 아크테릭스 → 노스페이스(국내·미국 공통 판매 모델만).
- 가격 계산 규칙(면세 한도 미국 $200·기타 $150, 국제배송비 의류 18,000원·신발 23,000원(`FORWARDER_SHIPPING_KRW`), 국내 택배 3,500원, 환율)은 `calculators.ts`와 `backend/common.py`에 같이 있다 → 바꾸면 양쪽 모두. 배대지 요금은 2026-12 확인(의류 2~3lb 약 1.4만~2.5만원) 중간값, 안내 페이지 `/forwarder`.
- 미국 내 배송비는 배대지(델라웨어 19720) 기준: 수집기가 `X-EBAY-C-ENDUSERCTX` contextualLocation을 보내야 착불(CALCULATED) 배송비가 온다. 배송비를 모르는 매물은 0원으로 치지 않고 제외.
- `deals.price_krw_direct` = 실구매가(배송·관부가세 포함). 화면은 해외 매물을 외화가로 다시 계산한다.
- Supabase 새 테이블: 이 프로젝트는 자동 공개가 꺼져 있어 RLS 정책 + 역할별 `GRANT` 둘 다 필요.
- 시드 데이터는 라이브 사이트에 그대로 보인다 → 확인 후 반드시 `--clean`.
- **eBay API 약관: 화면의 매물 정보는 eBay보다 6시간 이상 오래되면 안 된다.** 화면은 `updated_at` 6시간 이내만 조회(`deals.ts` MAX_AGE_HOURS), 수집기는 4시간마다(`.github/workflows/collect-ebay.yml`), 이번 수집에 없는 eBay 매물은 삭제.
- 중고 매물은 새 제품 정가 대비 할인율·절약액을 표시하지 않는다 (과장 방지).
- 기준 환율은 Frankfurter v2(키 불필요)에서 자동: 프런트 /api/fx(1시간 캐시), 수집기 common.fetch_usd_krw(). 실패 시 1320 기본값.
- 국내 정가는 patagonia.co.kr 정가(할인가 아님)를 `models.ts`에 직접 넣는다 (PRICE_CHECKED_AT). 시즌마다 다시 확인. 실측표·대표 이미지는 확인된 것만 넣고 없으면 비워 둔다.
- 핏·사이즈는 공식몰 표기만 쓴다 (모델별 officialFit, 공식 남성 신체 사이즈표 OFFICIAL_MENS_BODY_CHART). 출처 미검증 옷 실측표·실측 시뮬레이터는 삭제 (2026-12-11 사용자 결정). 사이즈 추천은 몸 가슴둘레 + 공식 사이즈표만 사용.
- 파타고니아는 개선 모델마다 STY가 바뀐다 (예: 레트로-X 23056 → 23057). 수집기 `sty_family`에 이전·현재 품번을 함께 둔다.
- 실패는 숨기지 않고 그대로 보고.
