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
