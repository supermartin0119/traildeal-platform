CREATE TABLE public.deals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  external_id TEXT UNIQUE NOT NULL,
  sty_code TEXT NOT NULL,
  model_name_kr TEXT NOT NULL,
  title TEXT NOT NULL,
  condition TEXT CHECK (condition IN ('NEW', 'USED')) NOT NULL,
  platform TEXT NOT NULL,
  origin_country TEXT CHECK (origin_country IN ('US', 'OTHER', 'KR')) NOT NULL,
  price_foreign NUMERIC(10, 2) DEFAULT 0,
  local_shipping NUMERIC(10, 2) DEFAULT 0,
  price_krw_direct INTEGER DEFAULT 0,
  size TEXT NOT NULL,
  color TEXT,
  image_url TEXT,
  affiliate_url TEXT NOT NULL,
  is_notified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_deals_sty_code ON public.deals(sty_code);
CREATE INDEX idx_deals_created_at ON public.deals(created_at DESC);

-- RLS: 비로그인 포함 읽기 전용 공개 (Supabase에 적용 완료)
ALTER TABLE public.deals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read access" ON public.deals
  FOR SELECT TO anon, authenticated USING (true);

-- 테이블 권한: RLS 정책만으로는 부족하고 anon 역할에 SELECT 권한이 있어야 함
-- (이 프로젝트는 새 테이블을 Data API에 자동 공개하지 않음 → 없으면 42501 permission denied, 2026-12-11 확인)
GRANT SELECT ON public.deals TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.deals TO service_role;  -- 백엔드 수집기(sb_secret)

-- 2026-12-13: eBay 판매자 평판 ("추천" 표시용). Supabase SQL Editor 에서 실행
ALTER TABLE public.deals
  ADD COLUMN IF NOT EXISTS seller_feedback_pct NUMERIC(5, 1),
  ADD COLUMN IF NOT EXISTS seller_feedback_score INTEGER;

-- 2026-12-13: 가품 후기 판매자 검사 캐시 (수집기 전용, anon 접근 없음)
CREATE TABLE IF NOT EXISTS public.seller_checks (
  seller TEXT PRIMARY KEY,
  flagged BOOLEAN NOT NULL,
  hits INTEGER DEFAULT 0,
  sample TEXT,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.seller_checks ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.seller_checks TO service_role;
