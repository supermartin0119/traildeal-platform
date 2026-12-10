import { MODEL_FIT_DB } from "@/data/models";

export interface UserSpec {
  height: number;
  weight: number;
  fitPref: "SLIM" | "REGULAR" | "OVER";
  myChest: number;
  myLength: number;
  isActive: boolean;
}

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
  const modelInfo = MODEL_FIT_DB[deal.styCode] || { domesticPrice: 300000 };
  const domesticPrice = modelInfo.domesticPrice;

  if (deal.originCountry === "KR") {
    const total = (deal.priceKrwDirect || 0) + 3500;
    const discountRate = Math.round(((domesticPrice - total) / domesticPrice) * 100);
    return {
      totalKrw: total,
      isDutyFree: true,
      duty: 0,
      vat: 0,
      intlShipping: 3500,
      discountRate,
      savedKrw: domesticPrice - total,
      badgeText: "국내 직거래 (관세 없음)"
    };
  }

  const totalForeign = (deal.priceForeign || 0) + (deal.localShipping || 0);
  const limitUsd = deal.originCountry === "US" ? 200 : 150;
  const itemKrw = Math.ceil(totalForeign * exchangeRate * 1.012);
  const intlShipping = 18000;

  if (totalForeign <= limitUsd) {
    const total = itemKrw + intlShipping;
    const discountRate = Math.round(((domesticPrice - total) / domesticPrice) * 100);
    return {
      totalKrw: total,
      isDutyFree: true,
      duty: 0,
      vat: 0,
      intlShipping,
      discountRate,
      savedKrw: domesticPrice - total,
      badgeText: "관부가세 0원 핫딜"
    };
  } else {
    const taxableBase = totalForeign * exchangeRate + 18000;
    const duty = Math.floor((taxableBase * 0.13) / 10) * 10;
    const vat = Math.floor(((taxableBase + duty) * 0.1) / 10) * 10;
    const totalTax = duty + vat;
    const total = itemKrw + intlShipping + totalTax;
    const discountRate = Math.round(((domesticPrice - total) / domesticPrice) * 100);
    return {
      totalKrw: total,
      isDutyFree: false,
      duty,
      vat,
      intlShipping,
      discountRate,
      savedKrw: domesticPrice - total,
      badgeText: `관부가세 약 ${totalTax.toLocaleString()}원 포함`
    };
  }
}

export function recommendSizeForModel(userSpec: UserSpec, styCode: string): string | null {
  if (!userSpec || !userSpec.height || !userSpec.weight) return null;
  const { height, weight, fitPref } = userSpec;
  const model = MODEL_FIT_DB[styCode];
  const fitOffset = model ? model.fitOffset : 0;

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
