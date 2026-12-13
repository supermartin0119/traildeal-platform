/**
 * "추천" 표시 기준 (2026-12-13). 평판 좋은 판매자 + 확실한 가격 메리트일 때만.
 * 판매자 평점·거래 수는 eBay Browse API seller.feedbackPercentage / feedbackScore (수집기가 저장).
 */
export const REC_MIN_FEEDBACK_PCT = 99.5;
export const REC_MIN_FEEDBACK_SCORE = 500;
/** 국내 정가 대비 최종 가격 비율 상한: 새 제품 70% 이하(30% 이상 저렴), 중고 50% 이하 */
export const REC_MAX_RATIO = { NEW: 0.7, USED: 0.5 } as const;

export const REC_CRITERIA_TEXT = `긍정 평가 ${REC_MIN_FEEDBACK_PCT}% 이상·평가 ${REC_MIN_FEEDBACK_SCORE.toLocaleString()}건 이상인 판매자이면서, 최종 가격이 국내 정가보다 새 제품은 ${Math.round((1 - REC_MAX_RATIO.NEW) * 100)}%, 중고는 ${Math.round((1 - REC_MAX_RATIO.USED) * 100)}% 이상 낮은 매물`;

export function isTrustedSeller(pct?: number, score?: number): boolean {
  return (
    pct !== undefined &&
    score !== undefined &&
    pct >= REC_MIN_FEEDBACK_PCT &&
    score >= REC_MIN_FEEDBACK_SCORE
  );
}

export function isRecommended(args: {
  condition: "NEW" | "USED";
  totalKrw: number;
  domesticPrice?: number;
  sellerFeedbackPct?: number;
  sellerFeedbackScore?: number;
}): boolean {
  if (!args.domesticPrice || args.totalKrw <= 0) return false;
  if (!isTrustedSeller(args.sellerFeedbackPct, args.sellerFeedbackScore))
    return false;
  return args.totalKrw <= args.domesticPrice * REC_MAX_RATIO[args.condition];
}

/** 12345 → "1.2만", 1234 → "1,234" */
export function formatCount(n: number): string {
  return n >= 10000 ? `${(n / 10000).toFixed(1).replace(/\.0$/, "")}만` : n.toLocaleString();
}
