import type { BrandConfig } from "@/data/brands";

const SAL_SEARCH = "https://www.salomon.co.kr/search?q=";

/**
 * 살로몬 (남성·남녀공용 스포츠스타일/트레일 러닝화). 국내 정가는 살로몬 코리아 공식몰(salomon.co.kr) 확인값 (priceCheckedAt).
 * 매물은 eBay 정품 보증(Authenticity Guarantee) 신품만 수집한다 (backend SAL_TARGETS).
 * 국내 정가는 고어텍스(GTX)가 아닌 기본 모델 기준이라, 수집기에서 GTX 매물은 뺀다.
 * 모델 키는 모델 단위 (SAL-XT6 등) — 색상이 달라도 국내 정가가 같다.
 */
export const SALOMON: BrandConfig = {
  slug: "salomon",
  name: "Salomon",
  nameKr: "살로몬",
  tabCaption: "운동화 · 정품 보증 새 제품",
  companyName: "Salomon SAS",
  officialStoreKr: "살로몬 코리아 공식몰",
  priceCheckedAt: "2026-12-12",
  sizing: "shoe",
  dealSourceNote: "ebay-ag",
  codeLabel: "모델",
  searchPlaceholder: "XT-6, XT-4, 위스퍼, XA Pro",
  sizeChart: [],
  sizeChartColumns: {},
  sizeChartFootnote:
    "살로몬 코리아 공식 사이즈 가이드의 남성 신발 표 기준 (US 9 M = 한국 270). 남녀공용 모델도 미국 남성 사이즈로 표기됩니다.",
  sizeAdvice:
    "국내에서 신는 살로몬 사이즈를 US 남성 사이즈로 바꾼 값입니다. 다른 브랜드 신발과는 맞음새가 다를 수 있으니, 살로몬을 처음 산다면 매장에서 한 번 신어 보는 것이 안전합니다.",
  buyingTips: [
    "eBay 정품 보증 매물은 판매자가 감정소로 먼저 보내고, 감정을 통과한 상품만 구매자 주소로 발송됩니다. 감정에 떨어지면 주문이 취소되고 환불됩니다.",
    "eBay 안내상 정품 보증은 미국 배송 주소로 주문할 때 적용되고, 사서함(PO Box)·직접 수령은 제외됩니다. 배송대행지 주소를 따로 막는다는 안내는 없지만, 받은 뒤의 환불 보장은 배대지를 이용하면 제외될 수 있습니다.",
    "국내 정가는 고어텍스(GTX)가 아닌 기본 모델 기준이라 GTX 매물은 목록에서 뺐습니다.",
    "사이즈는 미국 남성 기준입니다. 제목에 여성·아동 표기가 있으면 자동으로 뺐지만, 구매 전 한 번 더 확인하세요.",
    "\"사이즈 확인 필요\" 매물은 여러 사이즈를 함께 파는 경우가 많습니다. 원하는 사이즈의 가격이 다를 수 있으니 eBay 상품 페이지에서 확인하세요.",
  ],
  authenticityNotes: [
    {
      text: "이 페이지의 매물은 모두 eBay 정품 보증(Authenticity Guarantee) 대상입니다. 독립 감정 업체가 실물을 검수한 뒤 구매자에게 보내며, 감정을 통과하지 못하면 구매자에게 환불됩니다.",
      sourceUrl:
        "https://www.ebay.com/help/buying/default/buying-authenticity-guarantee?id=5470",
    },
  ],
  models: {
    "SAL-XT6": {
      name: "XT-6",
      fitType: "남녀공용 · 미국 남성 사이즈",
      domesticPrice: 280000,
      currentSty: "XT-6 (GTX 제외)",
      officialUrl: `${SAL_SEARCH}XT-6`,
      defaultImage: "",
    },
    "SAL-XT4OG": {
      name: "XT-4 OG",
      fitType: "남녀공용 · 미국 남성 사이즈",
      domesticPrice: 290000,
      currentSty: "XT-4 OG (GTX 제외)",
      officialUrl: `${SAL_SEARCH}XT-4`,
      defaultImage: "",
    },
    "SAL-XTWHISPER": {
      name: "XT-위스퍼 (XT-Whisper)",
      fitType: "남녀공용 · 미국 남성 사이즈",
      domesticPrice: 230000,
      currentSty: "XT-Whisper (GTX 제외)",
      officialUrl: `${SAL_SEARCH}XT-WHISPER`,
      defaultImage: "",
    },
    "SAL-XAPRO3DV9": {
      name: "XA 프로 3D V9",
      fitType: "남성",
      domesticPrice: 220000,
      currentSty: "XA Pro 3D V9 (GTX 제외)",
      officialUrl: `${SAL_SEARCH}XA%20PRO%203D%20V9`,
      defaultImage: "",
    },
  },
};
