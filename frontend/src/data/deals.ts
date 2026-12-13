import { supabase } from "@/utils/supabase";
import { DealItem, INITIAL_DEALS } from "@/data/mockDeals";
import { KR_DOMESTIC_SHIPPING_KRW } from "@/utils/calculators";
import type { BrandConfig } from "@/data/brands";

/** public.deals 한 행 (backend/schema.sql 과 동일) */
export interface DealRow {
  id: string;
  external_id: string;
  sty_code: string;
  model_name_kr: string;
  title: string;
  condition: "NEW" | "USED";
  platform: string;
  origin_country: "US" | "OTHER" | "KR";
  price_foreign: number | string | null; // NUMERIC은 문자열로 올 수 있음
  local_shipping: number | string | null;
  price_krw_direct: number | null;
  size: string;
  color: string | null;
  image_url: string | null;
  affiliate_url: string;
  created_at: string;
  updated_at: string | null;
  /** eBay 판매자 평판 (2026-12-13 추가 컬럼, 없을 수 있음) */
  seller_feedback_pct?: number | string | null;
  seller_feedback_score?: number | null;
}

export type DealsSource = "db" | "mock";

export interface DealsResult {
  deals: DealItem[];
  source: DealsSource;
  error?: string;
}

const MAX_ROWS = 1000;
/** eBay API 약관: 표시하는 매물 정보는 eBay보다 6시간 이상 오래되면 안 됨 */
export const MAX_AGE_HOURS = 6;

function toNumber(v: number | string | null | undefined): number | undefined {
  if (v === null || v === undefined || v === "") return undefined;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : undefined;
}

export function formatRelativeKo(iso: string, now = Date.now()): string {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "";
  const min = Math.max(0, Math.floor((now - t) / 60000));
  if (min < 1) return "방금 전";
  if (min < 60) return `${min}분 전`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}시간 전`;
  return `${Math.floor(hr / 24)}일 전`;
}

export function mapRowToDeal(row: DealRow): DealItem {
  const isKr = row.origin_country === "KR";
  return {
    id: row.id,
    externalId: row.external_id,
    styCode: row.sty_code,
    modelNameKr: row.model_name_kr,
    title: row.title,
    condition: row.condition,
    platform: row.platform,
    originCountry: row.origin_country,
    // 해외 매물은 외화 가격으로 화면에서 실구매가를 계산, 국내 매물만 원화 직거래가 사용
    priceForeign: isKr ? undefined : toNumber(row.price_foreign),
    localShipping: isKr ? undefined : (toNumber(row.local_shipping) ?? 0),
    // DB price_krw_direct = 실구매가(택배비 포함). 화면 계산기는 판매가에 택배비를 더하므로 빼서 넘긴다
    priceKrwDirect: isKr
      ? Math.max(
          0,
          (toNumber(row.price_krw_direct) ?? 0) - KR_DOMESTIC_SHIPPING_KRW,
        )
      : undefined,
    size: row.size,
    color: row.color ?? "",
    postedAt: `${formatRelativeKo(row.updated_at || row.created_at)} 확인`,
    url: row.affiliate_url,
    sellerFeedbackPct: toNumber(row.seller_feedback_pct),
    sellerFeedbackScore: toNumber(row.seller_feedback_score),
    // eBay 썸네일(s-l225)은 카드에서 흐려 보여 500px 버전을 쓴다
    imageUrl: row.image_url
      ? row.image_url.replace(/\/s-l\d+\./, "/s-l500.")
      : null,
  };
}

/**
 * 한 브랜드의 매물을 deals 테이블에서 최신순으로 가져온다 (sty_code 가 그 브랜드 모델 키인 것).
 * 0건이거나 연결 실패면 그 브랜드의 샘플(mock) 데이터로 대체한다.
 */
export async function fetchDeals(brand: BrandConfig): Promise<DealsResult> {
  const codes = Object.keys(brand.models);
  const mock = INITIAL_DEALS.filter((d) => codes.includes(d.styCode));
  if (!supabase) {
    return {
      deals: mock,
      source: "mock",
      error: "Supabase 환경변수 없음",
    };
  }
  const { data, error } = await supabase
    .from("deals")
    .select("*")
    .in("sty_code", codes)
    .gte(
      "updated_at",
      new Date(Date.now() - MAX_AGE_HOURS * 3600_000).toISOString(),
    )
    .order("created_at", { ascending: false })
    .limit(MAX_ROWS);

  if (error) {
    return { deals: mock, source: "mock", error: error.message };
  }
  if (!data || data.length === 0) {
    return { deals: mock, source: "mock" };
  }
  return { deals: (data as DealRow[]).map(mapRowToDeal), source: "db" };
}
