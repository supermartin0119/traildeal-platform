/** 브랜드 공통 모델 정보. 브랜드별 실제 값은 src/data/brands/<brand>.ts */
export interface ModelInfo {
  name: string;
  fitType: string;
  /** 국내 공식몰 정가 (할인가 아님). 마지막 확인: 브랜드 priceCheckedAt */
  domesticPrice: number;
  /** 현재 국내 판매 품번. 키(품번)는 이전 세대 품번일 수 있음 */
  currentSty?: string;
  /** 국내 공식몰 표기 핏 */
  officialFit?: "Regular" | "Slim" | "Relaxed";
  /** 공식몰 상품 페이지 */
  officialUrl?: string;
  /** 대표 이미지. 실제 제품 사진이 아니면 비워 둔다 */
  defaultImage: string;
}

/** 공식 신체 사이즈표 한 줄 (몸 치수, cm. 옷 치수 아님) */
export interface SizeChartRow {
  size: string;
  chest: number;
  hip?: number;
  sleeve?: number;
}

/** 가슴둘레(몸)로 공식 사이즈 찾기: 가슴둘레가 사이즈 기준값 이하인 가장 작은 사이즈 */
export function sizeForChest(
  chart: SizeChartRow[],
  chestCm: number,
): string | null {
  if (!chestCm || chestCm < 60 || chestCm > 170 || chart.length === 0)
    return null;
  const hit = chart.find((r) => chestCm <= r.chest);
  return hit ? hit.size : `${chart[chart.length - 1].size} 초과`;
}

export const GLOBAL_FALLBACK_IMG =
  "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80";
