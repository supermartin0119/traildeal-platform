import type { BrandConfig } from "@/data/brands";

/** 파타고니아. 국내 정가·품번·핏·사이즈표는 파타고니아 코리아 공식몰 확인값 (priceCheckedAt) */
export const PATAGONIA: BrandConfig = {
  slug: "patagonia",
  name: "Patagonia",
  nameKr: "파타고니아",
  companyName: "Patagonia, Inc.",
  officialStoreKr: "파타고니아 코리아 공식몰",
  priceCheckedAt: "2026-12-11",
  codeLabel: "STY",
  searchPlaceholder: "레트로X, 신칠라, 23056",
  // 공식 남성 신체 사이즈표 (몸 치수, cm. 옷 치수 아님). 2026-12-11 공식몰 상품 페이지 기준
  sizeChart: [
    { size: "XXS", chest: 84, hip: 81, sleeve: 76 },
    { size: "XS", chest: 89, hip: 86, sleeve: 81 },
    { size: "S", chest: 94, hip: 91, sleeve: 84 },
    { size: "M", chest: 102, hip: 99, sleeve: 86 },
    { size: "L", chest: 112, hip: 109, sleeve: 89 },
    { size: "XL", chest: 119, hip: 117, sleeve: 91 },
    { size: "XXL", chest: 127, hip: 124, sleeve: 94 },
    { size: "XXXL", chest: 142, hip: 140, sleeve: 95 },
  ],
  sizeChartColumns: { hip: "엉덩이둘레", sleeve: "팔길이*" },
  sizeChartFootnote:
    "* 목 뒤 중심점부터 손목까지. 출처: 파타고니아 코리아 공식몰 사이즈 가이드",
  sizeAdvice:
    "두 사이즈 사이라면 작은 쪽은 몸에 맞게, 큰 쪽은 여유 있게 입혀집니다. 슬림 핏(R1 에어)은 몸에 붙게 나오니 경계값이면 한 치수 크게 고려하세요.",
  buyingTips: [
    "옷 안쪽 케어라벨의 STY 다섯 자리 품번이 위 표의 품번(현재 또는 이전 세대)과 같은지, 판매자에게 라벨 사진을 요청해 확인하세요.",
    "품번 뒤 시즌 표기(예: FA24 = 2024 가을, SP26 = 2026 봄)로 출시 시기를 알 수 있습니다. 오래된 세대는 디자인·핏이 다를 수 있습니다.",
    "제목에 Women's, Kids, Vest, Hoody 등이 붙으면 다른 제품입니다. 자동으로 걸러 내지만 구매 전 한 번 더 확인하세요.",
    "\"사이즈 확인 필요\" 매물은 제목에 사이즈가 없거나 여러 개입니다. 판매자 사진의 사이즈 라벨을 확인하세요.",
  ],
  authenticityNotes: [
    {
      text: "파타고니아는 공인 딜러가 eBay·Amazon 같은 온라인 마켓플레이스에서 판매하는 것을 금지하고, 그곳에서 가품을 자주 발견한다고 안내합니다. 이 사이트의 eBay 매물은 공인 유통이 아닙니다.",
      sourceUrl: "https://eu.patagonia.com/dk/en/faqs-products.html",
    },
  ],
  models: {
    "23056": {
      name: "클래식 레트로-X 자켓",
      fitType: "레귤러 핏 (공식)",
      domesticPrice: 389000,
      currentSty: "23057",
      officialFit: "Regular",
      officialUrl: "https://www.patagonia.co.kr/shop/goodsView/0000003395",
      defaultImage:
        "https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=800&q=80",
    },
    "25450": {
      name: "신칠라 스냅-티 풀오버",
      fitType: "레귤러 핏 (공식)",
      domesticPrice: 239000,
      currentSty: "25551",
      officialFit: "Regular",
      officialUrl: "https://www.patagonia.co.kr/shop/goodsView/0000003398",
      defaultImage:
        "https://images.unsplash.com/photo-1578932750294-f5075e85f44a?auto=format&fit=crop&w=800&q=80",
    },
    "85240": {
      name: "토렌트쉘 3L 레인 자켓",
      fitType: "레귤러 핏 (공식)",
      domesticPrice: 319000,
      currentSty: "85241",
      officialFit: "Regular",
      officialUrl: "https://www.patagonia.co.kr/shop/goodsView/0000003261",
      defaultImage:
        "https://images.unsplash.com/photo-1544923246-77307dd654cb?auto=format&fit=crop&w=800&q=80",
    },
    "84674": {
      name: "다운 스웨터 자켓",
      fitType: "레귤러 핏 (공식)",
      domesticPrice: 479000,
      currentSty: "84675",
      officialFit: "Regular",
      officialUrl: "https://www.patagonia.co.kr/shop/goodsView/0000003348",
      defaultImage:
        "https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=800&q=80",
    },
    "84213": {
      name: "나노 퍼프 재킷",
      fitType: "레귤러 핏 (공식)",
      domesticPrice: 379000,
      currentSty: "84213",
      officialFit: "Regular",
      officialUrl: "https://www.patagonia.co.kr/shop/goodsView/0000003344",
      defaultImage: "",
    },
    "25528": {
      name: "베터 스웨터 재킷",
      fitType: "레귤러 핏 (공식)",
      domesticPrice: 259000,
      currentSty: "25528",
      officialFit: "Regular",
      officialUrl: "https://www.patagonia.co.kr/shop/goodsView/0000003305",
      defaultImage: "",
    },
    "85501": {
      name: "피츠로이 다운 후디",
      fitType: "레귤러 핏 (공식)",
      domesticPrice: 699000,
      currentSty: "85501",
      officialFit: "Regular",
      officialUrl: "https://www.patagonia.co.kr/shop/goodsView/0000003355",
      defaultImage: "",
    },
    "84587": {
      name: "피츠로이 다운 재킷",
      fitType: "레귤러 핏 (공식)",
      domesticPrice: 659000,
      currentSty: "84587",
      officialFit: "Regular",
      officialUrl: "https://www.patagonia.co.kr/shop/goodsView/0000003346",
      defaultImage: "",
    },
    "22802": {
      name: "레트로 파일 재킷",
      fitType: "레귤러 핏 (공식)",
      domesticPrice: 249000,
      currentSty: "22802",
      officialFit: "Regular",
      officialUrl: "https://www.patagonia.co.kr/shop/goodsView/0000003303",
      defaultImage: "",
    },
    "40256": {
      name: "R1 에어 풀집 후디",
      fitType: "슬림 핏 (공식)",
      domesticPrice: 279000,
      currentSty: "40256",
      officialFit: "Slim",
      officialUrl: "https://www.patagonia.co.kr/shop/goodsView/0000003264",
      defaultImage: "",
    },
  },
};
