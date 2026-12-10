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
  domesticPrice: number;
  defaultImage: string;
  measurements: Record<string, SizeMeasurement>;
}

export const GLOBAL_FALLBACK_IMG =
  "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80";

export const MODEL_FIT_DB: Record<string, ModelInfo> = {
  "23056": {
    name: "클래식 레트로-X 자켓",
    fitType: "릴렉스 핏 (크게 나옴)",
    fitOffset: -0.5,
    domesticPrice: 359000,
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
    fitType: "릴렉스 핏 (여유 있음)",
    fitOffset: -0.3,
    domesticPrice: 219000,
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
    fitType: "레귤러 핏 (표준)",
    fitOffset: 0.0,
    domesticPrice: 269000,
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
    fitType: "슬림 레귤러 (팔이 긴 편)",
    fitOffset: 0.3,
    domesticPrice: 399000,
    defaultImage: "https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=800&q=80",
    measurements: {
      XS: { chest: 49, length: 64, sleeve: 84, kr: "90" },
      S:  { chest: 52, length: 66, sleeve: 86, kr: "95" },
      M:  { chest: 55, length: 69, sleeve: 89, kr: "100" },
      L:  { chest: 60, length: 71, sleeve: 91, kr: "105" },
      XL: { chest: 64, length: 74, sleeve: 94, kr: "110" }
    }
  }
};
