import { MODEL_FIT_DB } from "@/data/models";

export interface UserSpec {
  height: number;
  weight: number;
  fitPref: "SLIM" | "REGULAR" | "OVER";
  myChest: number;
  myLength: number;
  isActive: boolean;
}

/** 국내 중고 직거래 택배비 (backend/common.py KR_DOMESTIC_SHIPPING_KRW 와 같게) */
export const KR_DOMESTIC_SHIPPING_KRW = 3500;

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
  exchangeRate = 1435
): LandedCostResult {
  // 국내 정가를 모르는 모델은 할인율·절약액을 0으로 (임의 기준가로 부풀리지 않음)
  const domesticPrice = MODEL_FIT_DB[deal.styCode]?.domesticPrice ?? 0;
  const discountOf = (total: number) =>
    domesticPrice > 0 ? Math.round(((domesticPrice - total) / domesticPrice) * 100) : 0;
  const savedOf = (total: number) => (domesticPrice > 0 ? domesticPrice - total : 0);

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
      badgeText: "국내 직거래 (관세 없음)"
    };
  }

  const totalForeign = (deal.priceForeign || 0) + (deal.localShipping || 0);
  const limitUsd = deal.originCountry === "US" ? 200 : 150;
  const itemKrw = Math.ceil(totalForeign * exchangeRate * 1.012);
  const intlShipping = 18000;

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
      badgeText: "관부가세 0원 핫딜"
    };
  } else {
    const taxableBase = totalForeign * exchangeRate + 18000;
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
      badgeText: `관부가세 약 ${totalTax.toLocaleString()}원 포함`
    };
  }
}

export function recommendSizeForModel(userSpec: UserSpec, styCode: string): string | null {
  if (!userSpec || !userSpec.height || !userSpec.weight) return null;
  const { height, weight, fitPref } = userSpec;
  const model = MODEL_FIT_DB[styCode];
  // 실측표가 없는 모델은 추천하지 않는다 (근거 없는 추천 방지)
  if (!model || Object.keys(model.measurements).length === 0) return null;
  const fitOffset = model.fitOffset;

  let baseScore = 2.0;
  if (height < 166 && weight < 60) baseScore = 0.2;
  else if (height < 172 && weight < 67) baseScore = 1.0;
  else if (height < 178 && weight < 76) baseScore = 2.0;
  else if (height < 184 && weight < 86) baseScore = 3.0;
  else baseScore = 3.8;

  const prefOffset = fitPref === "SLIM" ? -0.4 : fitPref === "OVER" ? 0.5 : 0;
  const finalScore = Math.max(0, Math.min(4, Math.round(baseScore + fitOffset + prefOffset)));

  return ["XS", "S", "M", "L", "XL"][finalScore];
}
