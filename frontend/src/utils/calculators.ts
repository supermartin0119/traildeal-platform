import { sizeForChest, mmToUsMen } from "@/data/models";
import { findModel } from "@/data/brands";

export interface UserSpec {
  /** 몸의 가슴둘레 (cm). 0 이면 미입력 */
  bodyChest: number;
  /** 평소 신는 국내 신발 사이즈 (mm, 예: 270). 0 이면 미입력 */
  shoeMm?: number;
  fitPref: "SLIM" | "REGULAR" | "OVER";
  isActive: boolean;
}

/** /api/fx 가 실패했을 때 쓰는 기준 환율 (backend/common.py FX_FALLBACK 와 같게) */
export const FALLBACK_EXCHANGE_RATE =
  Number(process.env.NEXT_PUBLIC_EXCHANGE_RATE) || 1320;

/** 국내 중고 직거래 택배비 (backend/common.py KR_DOMESTIC_SHIPPING_KRW 와 같게) */
export const KR_DOMESTIC_SHIPPING_KRW = 3500;

/**
 * 배대지(미국 델라웨어) → 한국 국제배송비 추정 (backend/common.py FORWARDER_SHIPPING_KRW 와 같게).
 * 2026-12 확인: 의류 2~3lb 는 저가 배대지 약 1.4만원 ~ 몰테일 약 2.5만원, 신발은 박스 포함 4~5lb(부피무게).
 * 배대지마다 다르므로 중간값으로 잡은 추정치다. 안내: /forwarder
 */
export const FORWARDER_SHIPPING_KRW = { apparel: 18000, shoe: 23000 } as const;
export type ShippingKind = keyof typeof FORWARDER_SHIPPING_KRW;

export interface LandedCostResult {
  totalKrw: number;
  isDutyFree: boolean;
  duty: number;
  vat: number;
  intlShipping: number;
  discountRate: number;
  savedKrw: number;
  badgeText: string;
}

export function calculateLandedCost(
  deal: {
    styCode: string;
    originCountry: "US" | "OTHER" | "KR";
    priceForeign?: number;
    localShipping?: number;
    priceKrwDirect?: number;
  },
  exchangeRate = FALLBACK_EXCHANGE_RATE,
  /** 국제배송비(원). 없으면 모델의 브랜드(의류/신발) 기준 추정치 */
  forwarderKrw?: number,
): LandedCostResult {
  // 국내 정가를 모르는 모델은 할인율·절약액을 0으로 (임의 기준가로 부풀리지 않음)
  const domesticPrice = findModel(deal.styCode)?.model.domesticPrice ?? 0;
  const discountOf = (total: number) =>
    domesticPrice > 0
      ? Math.round(((domesticPrice - total) / domesticPrice) * 100)
      : 0;
  const savedOf = (total: number) =>
    domesticPrice > 0 ? domesticPrice - total : 0;

  if (deal.originCountry === "KR") {
    const total = (deal.priceKrwDirect || 0) + KR_DOMESTIC_SHIPPING_KRW;
    return {
      totalKrw: total,
      isDutyFree: true,
      duty: 0,
      vat: 0,
      intlShipping: KR_DOMESTIC_SHIPPING_KRW,
      discountRate: discountOf(total),
      savedKrw: savedOf(total),
      badgeText: "국내 직거래",
    };
  }

  const totalForeign = (deal.priceForeign || 0) + (deal.localShipping || 0);
  const limitUsd = deal.originCountry === "US" ? 200 : 150;
  const itemKrw = Math.ceil(totalForeign * exchangeRate * 1.012);
  const kind: ShippingKind =
    findModel(deal.styCode)?.brand.sizing === "shoe" ? "shoe" : "apparel";
  const intlShipping = forwarderKrw ?? FORWARDER_SHIPPING_KRW[kind];

  if (totalForeign <= limitUsd) {
    const total = itemKrw + intlShipping;
    return {
      totalKrw: total,
      isDutyFree: true,
      duty: 0,
      vat: 0,
      intlShipping,
      discountRate: discountOf(total),
      savedKrw: savedOf(total),
      badgeText: "관부가세 없음",
    };
  } else {
    const taxableBase = totalForeign * exchangeRate + intlShipping;
    const duty = Math.floor((taxableBase * 0.13) / 10) * 10;
    const vat = Math.floor(((taxableBase + duty) * 0.1) / 10) * 10;
    const totalTax = duty + vat;
    const total = itemKrw + intlShipping + totalTax;
    return {
      totalKrw: total,
      isDutyFree: false,
      duty,
      vat,
      intlShipping,
      discountRate: discountOf(total),
      savedKrw: savedOf(total),
      badgeText: `관부가세 약 ${totalTax.toLocaleString()}원 포함`,
    };
  }
}

/**
 * 공식 남성 신체 사이즈표(가슴둘레)로 사이즈 추천. 지어낸 보정 없이:
 * - 기본: 가슴둘레가 들어가는 가장 작은 공식 사이즈
 * - 오버핏 선호: 한 치수 크게
 */
export function recommendSizeForModel(
  userSpec: UserSpec,
  styCode: string,
): string | null {
  const found = findModel(styCode);
  if (!found) return null;
  // 신발: 국내 mm → 미국 남성 사이즈 (발볼 표기는 비교에서 뺀다)
  if (found.brand.sizing === "shoe") return mmToUsMen(userSpec?.shoeMm ?? 0);
  if (!userSpec?.bodyChest) return null;
  const chart = found.brand.sizeChart;
  const base = sizeForChest(chart, userSpec.bodyChest);
  const order = chart.map((r) => r.size);
  const idx = base ? order.indexOf(base) : -1;
  if (idx < 0) return null;
  const finalIdx =
    userSpec.fitPref === "OVER" ? Math.min(order.length - 1, idx + 1) : idx;
  return order[finalIdx];
}
