import type { BrandConfig } from "@/data/brands";

const NB_SEARCH = "https://www.nbkorea.com/product/searchResult.action?schWord=";

/**
 * 뉴발란스 (남성·남녀공용 운동화). 국내 정가는 뉴발란스 코리아 공식몰 확인값 (priceCheckedAt).
 * 매물은 eBay 정품 보증(Authenticity Guarantee) 통과 매물만 수집한다 (backend NB_TARGETS).
 * 모델 키는 색상 품번이 아니라 모델 단위 (NB990V6 등) — 같은 모델이면 색상과 관계없이 국내 정가가 같다.
 */
export const NEW_BALANCE: BrandConfig = {
  slug: "new-balance",
  name: "New Balance",
  nameKr: "뉴발란스",
  tabCaption: "운동화 · 정품 보증 새 제품",
  companyName: "New Balance Athletics, Inc.",
  officialStoreKr: "뉴발란스 코리아 공식몰",
  priceCheckedAt: "2026-12-12",
  sizing: "shoe",
  dealSourceNote: "ebay-ag",
  officialStores: [
    {
      name: "Joe's New Balance Outlet (조씨네뉴발)",
      url: "https://www.joesnewbalanceoutlet.com/",
      note: "뉴발란스가 운영하는 미국 공식 아울렛입니다. 같은 모델을 세일가로 팔 때가 있으니 함께 비교해 보세요. 미국 내 배송만 되어 배송대행지가 필요하고, 배대지로 보낸 뒤의 분실·파손은 구매자 책임입니다. 이 사이트의 가격 비교에는 포함되지 않습니다.",
    },
  ],
  codeLabel: "모델",
  searchPlaceholder: "990, 992, 993, 2002R, 9060",
  sizeChart: [],
  sizeChartColumns: {},
  sizeChartFootnote:
    "뉴발란스 국제 사이즈표의 CM 표기 기준 (US 남성 9 = 270). 국내 공식몰도 같은 mm 표기를 씁니다. U로 시작하는 남녀공용 품번도 미국 남성 사이즈로 표기됩니다.",
  sizeAdvice:
    "국내 매장에서 신는 뉴발란스 사이즈를 그대로 US 사이즈로 바꾼 값입니다. 발볼이 넓다면 2E(넓음)·4E(아주 넓음) 매물을 찾아보세요. 표기가 없거나 D면 보통 발볼입니다.",
  buyingTips: [
    "eBay 정품 보증 매물은 판매자가 감정소로 먼저 보내고, 감정을 통과한 상품만 구매자 주소로 발송됩니다. 감정에 떨어지면 주문이 취소되고 환불됩니다.",
    "eBay 안내상 정품 보증은 미국 배송 주소로 주문할 때 적용되고, 사서함(PO Box)·직접 수령은 제외됩니다. 배송대행지 주소를 따로 막는다는 안내는 없지만, 받은 뒤의 환불 보장은 배대지를 이용하면 제외될 수 있습니다.",
    "사이즈는 미국 남성 기준입니다. 제목에 W(여성)·GS/PS(아동) 표기가 있으면 다른 사이즈 체계라 자동으로 뺐지만, 구매 전 한 번 더 확인하세요.",
    "\"사이즈 확인 필요\" 매물은 여러 사이즈를 함께 파는 경우가 많습니다. 원하는 사이즈의 가격이 다를 수 있으니 eBay 상품 페이지에서 확인하세요.",
    "협업 모델(Teddy Santis, Joe Freshgoods 등)도 같은 모델로 묶었습니다. 국내 정가는 일반 컬러 기준입니다.",
  ],
  authenticityNotes: [
    {
      text: "이 페이지의 매물은 모두 eBay 정품 보증(Authenticity Guarantee) 대상입니다. 독립 감정 업체가 실물을 검수한 뒤 구매자에게 보내며, 감정을 통과하지 못하면 구매자에게 환불됩니다.",
      sourceUrl:
        "https://www.ebay.com/help/buying/default/buying-authenticity-guarantee?id=5470",
    },
  ],
  models: {
    NB990V6: {
      name: "990v6 Made in USA",
      fitType: "남성 · 보통 발볼(D) 기본",
      domesticPrice: 289000,
      currentSty: "M990GL6 · M990BK6",
      officialUrl: `${NB_SEARCH}990v6`,
      defaultImage: "",
    },
    NB993: {
      name: "993 Made in USA",
      fitType: "남성(MR) · 남녀공용(U)",
      domesticPrice: 289000,
      currentSty: "MR993GL · MR993NV · U993",
      officialUrl: `${NB_SEARCH}993`,
      defaultImage: "",
    },
    NB992: {
      name: "992 Made in USA",
      fitType: "남녀공용(U) · 미국 남성 사이즈",
      domesticPrice: 309000,
      currentSty: "U992GY · U992NY · U992BK",
      officialUrl: `${NB_SEARCH}992`,
      defaultImage: "",
    },
    NB2002R: {
      name: "2002R",
      fitType: "남성 · 보통 발볼(D)",
      domesticPrice: 179000,
      currentSty: "ML2002RC · ML2002R0",
      officialUrl: `${NB_SEARCH}2002R`,
      defaultImage: "",
    },
    NB1906R: {
      name: "1906R",
      fitType: "남성 · 남녀공용(U)",
      domesticPrice: 189000,
      currentSty: "M1906R · U1906R",
      officialUrl: `${NB_SEARCH}1906R`,
      defaultImage: "",
    },
    NB9060: {
      name: "9060",
      fitType: "남녀공용(U) · 미국 남성 사이즈",
      domesticPrice: 219000,
      currentSty: "U9060",
      officialUrl: `${NB_SEARCH}9060`,
      defaultImage: "",
    },
  },
};
