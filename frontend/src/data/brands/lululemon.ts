import type { BrandConfig } from "@/data/brands";

const LULU_SEARCH = "https://www.lululemon.co.kr/ko-kr/search?q=";

/**
 * 룰루레몬 (남성). 국내 정가·사이즈표는 룰루레몬 코리아 공식몰(lululemon.co.kr) 확인값 (priceCheckedAt).
 * 공식몰은 색상별 할인가가 자주 붙는다 → 할인 전 정가를 쓴다 (다른 브랜드와 같은 기준).
 * eBay 정품 보증이 없는 브랜드라 수집기는 평판 좋은 판매자(긍정 평가 99% 이상·평가 100건 이상) 매물만 모은다 (backend LULU_TARGETS).
 * 바지(ABC 슬림·클래식)는 허리 인치 "W32" 로 수집한다 → waistChart.
 */
export const LULULEMON: BrandConfig = {
  slug: "lululemon",
  name: "lululemon",
  nameKr: "룰루레몬",
  tabCaption: "의류 · 평판 좋은 판매자만",
  companyName: "lululemon athletica",
  officialStoreKr: "룰루레몬 코리아 공식몰",
  priceCheckedAt: "2026-12-13",
  dealNoteExtra:
    "eBay 정품 보증이 없는 브랜드라 긍정 평가 99% 이상·평가 100건 이상인 판매자 매물만 모았습니다.",
  codeLabel: "모델",
  searchPlaceholder: "ABC 팬츠, 조거, 메탈 벤트, 원더 퍼프",
  // 공식 남성 상의 사이즈표 (몸 가슴둘레, cm). 2026-12-13 공식몰 사이즈 가이드
  sizeChart: [
    { size: "XS", chest: 89 },
    { size: "S", chest: 94 },
    { size: "M", chest: 99 },
    { size: "L", chest: 106.5 },
    { size: "XL", chest: 114 },
    { size: "XXL", chest: 122 },
  ],
  sizeChartColumns: {},
  sizeKrLabels: { XS: "90", S: "95", M: "100", L: "105", XL: "115", XXL: "120" },
  // 공식 남성 하의 사이즈표 (허리 인치 → 몸 허리둘레 cm). 같은 공식몰 사이즈 가이드 (39 는 공식 표에 값 없음)
  waistChart: [
    { us: 28, cm: 73.7 },
    { us: 29, cm: 76.2 },
    { us: 30, cm: 78.7 },
    { us: 31, cm: 81.3 },
    { us: 32, cm: 83.8 },
    { us: 33, cm: 86.4 },
    { us: 34, cm: 88.9 },
    { us: 35, cm: 91.4 },
    { us: 36, cm: 94 },
    { us: 37, cm: 96.5 },
    { us: 38, cm: 99.1 },
    { us: 40, cm: 101.6 },
    { us: 42, cm: 106.7 },
  ],
  sizeChartFootnote:
    "상의 기준입니다. 룰루레몬 국내 표기는 XL = 115, XXL = 120으로 다른 브랜드와 다릅니다. ABC 조거도 S·M·L 표기를 씁니다. 출처: 룰루레몬 코리아 공식몰 사이즈 가이드",
  sizeAdvice:
    "ABC 팬츠는 허리 인치(W32)와 인심 길이(30·32·34\")로 나옵니다. 인심 길이는 매물 제목에서 따로 확인하세요.",
  buyingTips: [
    "룰루레몬은 eBay에 가품이 있는 브랜드입니다. 이 페이지는 평판 좋은 판매자 매물만 모았지만, 평판이 정품을 보증하지는 않습니다.",
    "가격이 다른 매물보다 지나치게 싸거나, 같은 상품을 모든 사이즈·색상으로 대량 판매하는 매물은 주의하세요.",
    "허리 안쪽 라벨(사이즈·스타일 번호)과 케어라벨 사진을 판매자에게 요청해 확인하세요.",
    "ABC 팬츠는 인심 길이(30·32·34\")가 여러 가지입니다. 제목의 32L·34\" 같은 표기를 확인하세요.",
    "\"사이즈 확인 필요\" 매물은 제목에 사이즈가 없거나 여러 개입니다. 판매자 사진의 사이즈 라벨을 확인하세요.",
  ],
  authenticityNotes: [
    {
      text: "eBay는 위조품 판매를 금지하며, 받은 상품이 가품이면 eBay 머니백 개런티로 환불을 요청할 수 있다고 안내합니다. 다만 배송대행지를 거치면 보장에서 제외될 수 있습니다.",
      sourceUrl: "https://www.ebay.com/help/policies/prohibited-restricted-items/counterfeit-item-policy?id=4276",
    },
  ],
  models: {
    "LULU-ABC-SLIM": {
      name: "ABC 슬림 핏 팬츠",
      fitType: "슬림 핏 (공식) · 파이브 포켓·트라우저 Warpstreme",
      domesticPrice: 184000,
      officialFit: "Slim",
      officialUrl: `${LULU_SEARCH}${encodeURIComponent("ABC 슬림 핏")}`,
      defaultImage: "",
    },
    "LULU-ABC-CLASSIC": {
      name: "ABC 클래식 핏 팬츠",
      fitType: "클래식 핏 (공식) · 파이브 포켓·트라우저 Warpstreme",
      domesticPrice: 184000,
      officialFit: "Regular",
      officialUrl: `${LULU_SEARCH}${encodeURIComponent("ABC 클래식 핏")}`,
      defaultImage: "",
    },
    "LULU-ABC-JOGGER": {
      name: "ABC 조거",
      fitType: "공식몰 핏 표기 없음 · S·M·L 사이즈",
      domesticPrice: 184000,
      officialUrl: `${LULU_SEARCH}${encodeURIComponent("ABC 조거")}`,
      defaultImage: "",
    },
    "LULU-MVT-SS": {
      name: "메탈 벤트 테크 숏슬리브 셔츠",
      fitType: "공식몰 핏 표기 없음",
      domesticPrice: 93000,
      officialUrl: `${LULU_SEARCH}${encodeURIComponent("메탈 벤트 테크 숏슬리브 셔츠")}`,
      defaultImage: "",
    },
    "LULU-WUNDER-PUFF": {
      name: "원더 퍼프 재킷 (남성)",
      fitType: "공식몰 핏 표기 없음 · 다운",
      domesticPrice: 464000,
      officialUrl: `${LULU_SEARCH}${encodeURIComponent("멘즈 원더 퍼프 재킷")}`,
      defaultImage: "",
    },
  },
};
