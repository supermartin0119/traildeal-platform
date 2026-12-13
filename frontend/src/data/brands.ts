import type { ModelInfo, SizeChartRow } from "@/data/models";
import { PATAGONIA } from "@/data/brands/patagonia";
import { NEW_BALANCE } from "@/data/brands/new-balance";
import { SALOMON } from "@/data/brands/salomon";
import { RALPH_LAUREN } from "@/data/brands/ralph-lauren";
import { LULULEMON } from "@/data/brands/lululemon";

/**
 * 브랜드 하나 = 페이지 하나 (/<slug>).
 * 새 브랜드: src/data/brands/<slug>.ts 를 만들고 BRANDS 에 추가 + backend/ebay_collector.py TARGETS 에 같은 품번 키로 추가.
 * 매물(deals)은 sty_code 가 그 브랜드 models 의 키인 것만 보인다 (모델 키는 브랜드 사이에 겹치면 안 됨).
 */
export interface BrandConfig {
  /** URL 경로 (/patagonia) */
  slug: string;
  /** 영문 브랜드명 */
  name: string;
  /** 한글 브랜드명 (화면·제목) */
  nameKr: string;
  /** 헤더 브랜드 탭의 한 줄 설명 (다루는 매물 종류) */
  tabCaption: string;
  /** 하단 '공식 제휴 아님' 문구에 쓰는 회사명 */
  companyName: string;
  /** 정가·사이즈표 출처 (예: 파타고니아 코리아 공식몰) */
  officialStoreKr: string;
  /** 국내 정가·사이즈표를 마지막으로 확인한 날 */
  priceCheckedAt: string;
  /** 사이즈 방식: 의류(가슴둘레 → S/M/L) 또는 신발(국내 mm → US 남성). 기본 의류 */
  sizing?: "apparel" | "shoe";
  /** 매물 목록 위 안내 (정품 보증 여부). 없으면 eBay 개인 판매자 경고 */
  dealSourceNote?: "ebay-private" | "ebay-ag";
  /** 매물 목록 위 안내에 덧붙이는 한 줄 (판매자 기준 등) */
  dealNoteExtra?: string;
  /** 제휴가 아닌 일반 링크로 안내하는 공식 판매처 (가격 자동 수집 안 함) */
  officialStores?: { name: string; url: string; note: string }[];
  /** 품번 표기 (파타고니아 STY 등) */
  codeLabel: string;
  searchPlaceholder: string;
  /** 공식 남성 신체 사이즈표. 확인된 것만 넣는다 (신발 브랜드는 비워 둔다) */
  sizeChart: SizeChartRow[];
  /** 가슴둘레 외에 표에 보여 줄 열 이름 (없으면 열 숨김) */
  sizeChartColumns: { hip?: string; sleeve?: string };
  sizeChartFootnote?: string;
  /** S/M/L 옆에 보여 줄 국내 표기 (없으면 XS 90 ~ XXL 115 기본값) */
  sizeKrLabels?: Record<string, string>;
  /** 바지 허리 사이즈표 (허리 인치 → 몸 허리둘레 cm). 매물 사이즈 "W32" 표시에 쓴다 */
  waistChart?: { us: number; cm: number }[];
  sizeAdvice: string;
  /** 해외 매물 살 때 확인할 것 */
  buyingTips: string[];
  /** 정품 관련 브랜드 공식 안내 (출처 링크 필수) */
  authenticityNotes: { text: string; sourceUrl: string }[];
  /** 품번 키 → 모델 정보 */
  models: Record<string, ModelInfo>;
}

export const BRANDS: BrandConfig[] = [PATAGONIA, RALPH_LAUREN, LULULEMON, NEW_BALANCE, SALOMON];

export function getBrand(slug: string): BrandConfig | undefined {
  return BRANDS.find((b) => b.slug === slug);
}

/** 품번으로 브랜드·모델 찾기 (계산기처럼 품번만 아는 곳에서) */
export function findModel(
  styCode: string,
): { brand: BrandConfig; model: ModelInfo } | undefined {
  for (const brand of BRANDS) {
    const model = brand.models[styCode];
    if (model) return { brand, model };
  }
  return undefined;
}
