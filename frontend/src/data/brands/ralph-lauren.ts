import type { BrandConfig } from "@/data/brands";

const RL_SEARCH = "https://www.ralphlauren.co.kr/search?q=";

/**
 * 폴로 랄프로렌 (남성). 국내 정가·사이즈표는 랄프로렌 코리아 공식몰(ralphlauren.co.kr) 확인값 (priceCheckedAt).
 * 가품이 많은 브랜드라 수집기는 평판 좋은 eBay 판매자(긍정 평가 99% 이상·평가 100건 이상) 매물만 모은다 (backend RL_TARGETS).
 * 같은 이름에 국내 가격이 여러 개인 모델(고햄 다운 재킷 639,000~899,000 등)은 기본형의 가장 낮은 정가를 쓴다 (절약액 과장 방지).
 */
export const RALPH_LAUREN: BrandConfig = {
  slug: "ralph-lauren",
  name: "Polo Ralph Lauren",
  nameKr: "랄프로렌",
  tabCaption: "의류 · 평판 좋은 판매자만",
  companyName: "Ralph Lauren Corporation",
  officialStoreKr: "랄프로렌 코리아 공식몰",
  priceCheckedAt: "2026-12-13",
  dealNoteExtra:
    "가품이 많은 브랜드라 긍정 평가 99% 이상·평가 100건 이상인 판매자 매물만 모았습니다.",
  codeLabel: "모델",
  searchPlaceholder: "메시 폴로, 옥스포드, 케이블, 고햄",
  // 공식 남성 신체 사이즈표 (몸 치수, cm). 각 사이즈 범위의 위쪽 값. 2026-12-13 공식몰 상품 페이지 '사이즈 표'
  sizeChart: [
    { size: "XXS", chest: 78.5, sleeve: 78.5 },
    { size: "XS", chest: 86.5, sleeve: 81.5 },
    { size: "S", chest: 94, sleeve: 84 },
    { size: "M", chest: 101.5, sleeve: 89 },
    { size: "L", chest: 114.5, sleeve: 91.5 },
    { size: "XL", chest: 122, sleeve: 94 },
    { size: "XXL", chest: 132, sleeve: 96.5 },
  ],
  sizeChartColumns: { sleeve: "소매*" },
  sizeChartFootnote:
    "가슴·소매는 공식 표의 범위 중 위쪽 값입니다(예: M 가슴 96.5~101.5). 국내 공식몰도 같은 S·M·L 표기를 씁니다(S = KR 95, M = KR 100). * 공식 표의 소매 길이. 출처: 랄프로렌 코리아 공식몰 사이즈 표",
  sizeAdvice:
    "커스텀 슬림핏은 몸에 붙게, 클래식핏은 넉넉하게 나옵니다. 같은 사이즈라도 핏 이름이 다르면 맞음새가 다르니 모델 이름의 핏을 꼭 확인하세요.",
  buyingTips: [
    "랄프로렌은 eBay에 가품이 아주 많은 브랜드입니다. 이 페이지는 평판 좋은 판매자 매물만 모았지만, 평판이 정품을 보증하지는 않습니다.",
    "가격이 다른 매물보다 지나치게 싸거나, 같은 상품을 모든 사이즈·색상으로 대량 판매하는 매물은 주의하세요.",
    "포니 로고 자수의 모양·위치, 목 라벨과 케어라벨 사진을 판매자에게 요청해 확인하세요.",
    "핏(커스텀 슬림·클래식·슬림)이 제목과 라벨에 맞는지 확인하세요. 빅앤톨(Big & Tall)·보이즈 사이즈는 자동으로 뺐습니다.",
    "\"사이즈 확인 필요\" 매물은 제목에 사이즈가 없거나 여러 개입니다. 판매자 사진의 사이즈 라벨을 확인하세요.",
  ],
  authenticityNotes: [
    {
      text: "eBay는 위조품 판매를 금지하며, 받은 상품이 가품이면 eBay 머니백 개런티로 환불을 요청할 수 있다고 안내합니다. 다만 배송대행지를 거치면 보장에서 제외될 수 있습니다.",
      sourceUrl: "https://www.ebay.com/help/policies/prohibited-restricted-items/counterfeit-item-policy?id=4276",
    },
  ],
  models: {
    "RL-MESH-CSF": {
      name: "커스텀 슬림핏 메시 폴로 셔츠",
      fitType: "커스텀 슬림핏 (공식)",
      domesticPrice: 209000,
      officialFit: "Slim",
      officialUrl: `${RL_SEARCH}${encodeURIComponent("커스텀 슬림핏 메시 폴로")}`,
      defaultImage: "",
    },
    "RL-MESH-CF": {
      name: "클래식핏 메시 폴로 셔츠",
      fitType: "클래식핏 (공식)",
      domesticPrice: 199000,
      officialFit: "Regular",
      officialUrl: `${RL_SEARCH}${encodeURIComponent("클래식핏 메시 폴로")}`,
      defaultImage: "",
    },
    "RL-OXFORD-CF": {
      name: "클래식핏 옥스포드 셔츠",
      fitType: "클래식핏 (공식)",
      domesticPrice: 259000,
      officialFit: "Regular",
      officialUrl: `${RL_SEARCH}${encodeURIComponent("클래식핏 옥스포드 셔츠")}`,
      defaultImage: "",
    },
    "RL-CABLE": {
      name: "케이블 니트 코튼 스웨터",
      fitType: "공식몰 핏 표기 없음",
      domesticPrice: 299000,
      officialUrl: `${RL_SEARCH}${encodeURIComponent("케이블 니트 코튼 스웨터")}`,
      defaultImage: "",
    },
    "RL-CABLE-QZ": {
      name: "케이블 니트 쿼터 지퍼 스웨터",
      fitType: "공식몰 핏 표기 없음",
      domesticPrice: 369000,
      officialUrl: `${RL_SEARCH}${encodeURIComponent("케이블 니트 쿼터 지퍼 스웨터")}`,
      defaultImage: "",
    },
    "RL-GORHAM": {
      name: "고햄 다운 재킷",
      fitType: "공식몰 핏 표기 없음 · 탈부착 후드",
      domesticPrice: 639000,
      officialUrl: `${RL_SEARCH}${encodeURIComponent("고햄 다운 재킷")}`,
      defaultImage: "",
    },
    "RL-GORHAM-VEST": {
      name: "고햄 다운 베스트",
      fitType: "공식몰 핏 표기 없음",
      domesticPrice: 499000,
      officialUrl: `${RL_SEARCH}${encodeURIComponent("고햄 다운 베스트")}`,
      defaultImage: "",
    },
  },
};
