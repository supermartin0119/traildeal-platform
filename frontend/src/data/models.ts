export interface SizeMeasurement {
  chest: number;
  length: number;
  sleeve: number;
  kr: string;
}

export interface ModelInfo {
  name: string;
  fitType: string;
  fitOffset: number;
  /** 파타고니아 코리아 공식몰 정가 (할인가 아님). 마지막 확인: PRICE_CHECKED_AT */
  domesticPrice: number;
  /** 현재 국내 판매 품번. 키(STY)는 이전 세대 품번일 수 있음 */
  currentSty?: string;
  /** 공식몰(patagonia.co.kr) 표기 핏 */
  officialFit?: "Regular" | "Slim" | "Relaxed";
  /** 공식몰 상품 페이지 */
  officialUrl?: string;
  /** 대표 이미지. 실제 제품 사진이 아니면 비워 둔다 */
  defaultImage: string;
  /** 옷 실측표. 공식 자료가 아님(인수인계 데이터, 미검증) — 시뮬레이터에서 '비공식 참고치'로만 표시 */
  measurements: Record<string, SizeMeasurement>;
}

export const PRICE_CHECKED_AT = "2026-12-11";

/** 파타고니아 코리아 공식 남성 신체 사이즈표 (몸 치수, cm. 옷 치수 아님). 2026-12-11 공식몰 상품 페이지 기준 */
export const OFFICIAL_MENS_BODY_CHART: { size: string; chest: number; hip: number; sleeve: number }[] = [
  { size: "XXS", chest: 84, hip: 81, sleeve: 76 },
  { size: "XS", chest: 89, hip: 86, sleeve: 81 },
  { size: "S", chest: 94, hip: 91, sleeve: 84 },
  { size: "M", chest: 102, hip: 99, sleeve: 86 },
  { size: "L", chest: 112, hip: 109, sleeve: 89 },
  { size: "XL", chest: 119, hip: 117, sleeve: 91 },
  { size: "XXL", chest: 127, hip: 124, sleeve: 94 },
  { size: "XXXL", chest: 142, hip: 140, sleeve: 95 },
];

/** 가슴둘레(몸)로 공식 사이즈 찾기: 가슴둘레가 사이즈 기준값 이하인 가장 작은 사이즈 */
export function sizeForChest(chestCm: number): string | null {
  if (!chestCm || chestCm < 60 || chestCm > 170) return null;
  const hit = OFFICIAL_MENS_BODY_CHART.find((r) => chestCm <= r.chest);
  return hit ? hit.size : "XXXL 초과";
}

export const GLOBAL_FALLBACK_IMG =
  "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80";

export const MODEL_FIT_DB: Record<string, ModelInfo> = {
  "23056": {
    name: "클래식 레트로-X 자켓",
    fitType: "레귤러 핏 (공식)",
    fitOffset: 0,
    domesticPrice: 389000,
    currentSty: "23057",
    officialFit: "Regular",
    officialUrl: "https://www.patagonia.co.kr/shop/goodsView/0000003395",
    defaultImage: "https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=800&q=80",
    measurements: {
      XS: { chest: 50, length: 63, sleeve: 81, kr: "90" },
      S:  { chest: 53, length: 65, sleeve: 84, kr: "95~100" },
      M:  { chest: 57, length: 68, sleeve: 86, kr: "100~105" },
      L:  { chest: 62, length: 70, sleeve: 89, kr: "105~110" },
      XL: { chest: 66, length: 73, sleeve: 91, kr: "110+" }
    }
  },
  "25450": {
    name: "신칠라 스냅-티 풀오버",
    fitType: "레귤러 핏 (공식)",
    fitOffset: 0,
    domesticPrice: 239000,
    currentSty: "25551",
    officialFit: "Regular",
    officialUrl: "https://www.patagonia.co.kr/shop/goodsView/0000003398",
    defaultImage: "https://images.unsplash.com/photo-1578932750294-f5075e85f44a?auto=format&fit=crop&w=800&q=80",
    measurements: {
      XS: { chest: 51, length: 64, sleeve: 80, kr: "90" },
      S:  { chest: 54, length: 67, sleeve: 83, kr: "95~100" },
      M:  { chest: 58, length: 70, sleeve: 85, kr: "100~105" },
      L:  { chest: 63, length: 72, sleeve: 88, kr: "105~110" },
      XL: { chest: 67, length: 75, sleeve: 90, kr: "110+" }
    }
  },
  "85240": {
    name: "토렌트쉘 3L 레인 자켓",
    fitType: "레귤러 핏 (공식)",
    fitOffset: 0,
    domesticPrice: 319000,
    currentSty: "85241",
    officialFit: "Regular",
    officialUrl: "https://www.patagonia.co.kr/shop/goodsView/0000003261",
    defaultImage: "https://images.unsplash.com/photo-1544923246-77307dd654cb?auto=format&fit=crop&w=800&q=80",
    measurements: {
      XS: { chest: 51, length: 71, sleeve: 85, kr: "90" },
      S:  { chest: 54, length: 74, sleeve: 88, kr: "95" },
      M:  { chest: 58, length: 76, sleeve: 90, kr: "100" },
      L:  { chest: 63, length: 79, sleeve: 93, kr: "105" },
      XL: { chest: 67, length: 81, sleeve: 95, kr: "110" }
    }
  },
  "84674": {
    name: "다운 스웨터 자켓",
    fitType: "레귤러 핏 (공식)",
    fitOffset: 0,
    domesticPrice: 479000,
    currentSty: "84675",
    officialFit: "Regular",
    officialUrl: "https://www.patagonia.co.kr/shop/goodsView/0000003348",
    defaultImage: "https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=800&q=80",
    measurements: {
      XS: { chest: 49, length: 64, sleeve: 84, kr: "90" },
      S:  { chest: 52, length: 66, sleeve: 86, kr: "95" },
      M:  { chest: 55, length: 69, sleeve: 89, kr: "100" },
      L:  { chest: 60, length: 71, sleeve: 91, kr: "105" },
      XL: { chest: 64, length: 74, sleeve: 94, kr: "110" }
    }
  },
  "84213": {
    name: "나노 퍼프 재킷",
    fitType: "레귤러 핏 (공식)",
    fitOffset: 0,
    domesticPrice: 379000,
    currentSty: "84213",
    officialFit: "Regular",
    officialUrl: "https://www.patagonia.co.kr/shop/goodsView/0000003344",
    defaultImage: "",
    measurements: {}
  },
  "25528": {
    name: "베터 스웨터 재킷",
    fitType: "레귤러 핏 (공식)",
    fitOffset: 0,
    domesticPrice: 259000,
    currentSty: "25528",
    officialFit: "Regular",
    officialUrl: "https://www.patagonia.co.kr/shop/goodsView/0000003305",
    defaultImage: "",
    measurements: {}
  },
  "85501": {
    name: "피츠로이 다운 후디",
    fitType: "레귤러 핏 (공식)",
    fitOffset: 0,
    domesticPrice: 699000,
    currentSty: "85501",
    officialFit: "Regular",
    officialUrl: "https://www.patagonia.co.kr/shop/goodsView/0000003355",
    defaultImage: "",
    measurements: {}
  },
  "84587": {
    name: "피츠로이 다운 재킷",
    fitType: "레귤러 핏 (공식)",
    fitOffset: 0,
    domesticPrice: 659000,
    currentSty: "84587",
    officialFit: "Regular",
    officialUrl: "https://www.patagonia.co.kr/shop/goodsView/0000003346",
    defaultImage: "",
    measurements: {}
  },
  "22802": {
    name: "레트로 파일 재킷",
    fitType: "레귤러 핏 (공식)",
    fitOffset: 0,
    domesticPrice: 249000,
    currentSty: "22802",
    officialFit: "Regular",
    officialUrl: "https://www.patagonia.co.kr/shop/goodsView/0000003303",
    defaultImage: "",
    measurements: {}
  },
  "40256": {
    name: "R1 에어 풀집 후디",
    fitType: "슬림 핏 (공식)",
    fitOffset: 0.4,
    domesticPrice: 279000,
    currentSty: "40256",
    officialFit: "Slim",
    officialUrl: "https://www.patagonia.co.kr/shop/goodsView/0000003264",
    defaultImage: "",
    measurements: {}
  }
};
