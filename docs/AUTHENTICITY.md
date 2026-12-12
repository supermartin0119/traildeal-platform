# 정품만 다루기 조사 (2026-12-12)

목표: 파타고니아·아크테릭스(이후 노스페이스) 매물 중 **확실한 정품만** 보여 주기.

## 1. eBay 판매자 현황 (Browse API, 미국, 즉시구매)
- "patagonia mens jacket" 1,000건 → 판매자 790명, "patagonia mens fleece" 1,000건 → 775명, "arcteryx mens jacket" 1,000건 → 734명. 거의 전부 개인 리셀러(최다 판매자도 30건 안팎).
- 알려진 공인 판매점·브랜드 eBay 계정 후보 약 50개(patagonia, arcteryx, backcountry, moosejaw, rei, evo, steepandcheap, sierra, campsaver, scheels 등)를 `sellers:{…}` 필터로 조회 → **두 브랜드 모두 0건**.
- → "공인 판매자 허용 목록" 방식은 성립하지 않음.

## 2. 브랜드 공식 입장
- **Patagonia**: 공인 딜러가 Amazon·eBay 등 온라인 마켓플레이스에서 파는 것을 금지하고, 그곳에서 가품을 자주 발견한다고 안내 (eu.patagonia.com FAQ). 정품 구매처 = patagonia.com, 직영점, Store Locator의 공인 딜러.
  → eBay의 파타고니아 매물은 공인 유통이 아님.
- **Arc'teryx**: 경매 사이트·가짜 사이트를 감시 중, 정품은 "Find a Store"의 딜러나 직접 구매 권장. Gamma MX/LT, Cerium LT, Thorium AR, Atom AR 등은 전문가 감정이 필요할 정도의 정교한 가품이 있다고 명시 (arcteryx.com/help/counterfeit). eBay 판매에 대한 명시 정책은 못 찾음.

## 3. eBay 정품 보증 (Authenticity Guarantee)
- 의류: 남성·여성 의류 카테고리, **$200 이상**, 미국 배송지. 판매 후 eBay 감정소를 거쳐 구매자에게 배송.
  - 한 보도(Value Added Resource)는 무료 감정 기준이 $500으로 올랐고 그 아래는 구매자 선택 유료($20)라고 함 → 공식 페이지(현재 $200 표기)와 다름, 확인 필요.
- 대상 브랜드: eBay 스트리트웨어 페이지 FAQ 목록에 **Arc'teryx, The North Face 포함**, Patagonia 없음. 같은 페이지 약관 목록(30개)에는 둘 다 없음 → 페이지 내 불일치.
- **Browse API로 걸러 받기 가능**: `filter=qualifiedPrograms:{AUTHENTICITY_GUARANTEE},deliveryCountry:US,deliveryPostalCode:<우편번호>` (우편번호 필수. 시험은 19720 사용).
  - 남성 코트·재킷(57988), $200~3,000 결과: arcteryx **12건**(신품 8), patagonia **336건**(대부분 빈티지·희귀품, 신품 48), north face **1,501건**(신품 149).
  - 파타고니아는 브랜드 목록에 없는데 API에서는 보증 대상으로 나옴 → 실제 상품 페이지 배지로 확인 필요.
- 한계: $200 미만 매물(레트로-X·스냅-T 등 핵심 모델의 싼 매물 대부분)은 대상 아님. 배대지 주소로도 보증 배송이 되는지 확인 필요.

## 4. 공식 판매처 피드
- 브랜드 공식몰·공인 판매점 피드는 제휴 네트워크 승인 필요 → Impact 마켓플레이스 거부(2026-12-12), REI(AvantLink)는 가입 지역 제한.
- Patagonia Worn Wear(공식 중고): 외부 제휴 프로그램 찾지 못함. Arc'teryx ReGear: 미조사.

## 출처
- https://eu.patagonia.com/dk/en/faqs-products.html
- https://arcteryx.com/us/en/help/counterfeit
- https://www.ebay.com/help/selling/selling-tools/ebay-authenticity-guarantee?id=4644
- https://www.ebay.com/authenticity-guarantee/streetwear
- https://www.valueaddedresource.net/ebay-authenticity-guarantee-overhaul/
