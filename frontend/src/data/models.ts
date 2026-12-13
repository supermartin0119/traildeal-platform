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
  /** 일본 중고(메루카리) 검색어. Buyee 검색 링크용 — 가격 수집은 하지 않는다 */
  jpQuery?: string;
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

/**
 * 신발: 미국 남성 사이즈 ↔ 국내 사이즈(mm).
 * 뉴발란스 국제 사이즈표의 CM 표기 기준 (US 남성 9 = 27 cm = 국내 270, 반 치수마다 5mm).
 * 살로몬 코리아 공식 사이즈 가이드의 한국(KR) 열도 같다 (US 9 M = 27, 2026-12-13 확인).
 * 발 길이가 아니라 사이즈 표기 체계이며, 국내 공식몰도 같은 mm 표기를 쓴다.
 */
export function usMenToMm(us: number): number {
  return Math.round((us + 18) * 10);
}

export function mmToUsMen(mm: number): string | null {
  if (!mm || mm < 230 || mm > 340 || mm % 5 !== 0) return null;
  return `${mm / 10 - 18}`;
}

/** 매물 사이즈 문자열("10", "10.5 2E")을 화면 표시용으로: "US 10 (280)" / "US 10.5 (285) 발볼 넓음 2E" */
export function shoeSizeLabel(size: string): string {
  const [num, width] = size.split(" ");
  const us = Number(num);
  if (!Number.isFinite(us)) return size;
  return `US ${num} (${usMenToMm(us)})${width ? ` ${width}` : ""}`;
}
