-- 비회원 구매대행 신청 (개인정보 포함) — Supabase SQL Editor에서 한 번 실행
-- 원칙: anon 은 INSERT 만. 조회·수정·삭제는 대시보드 / service_role 만.

CREATE TABLE IF NOT EXISTS public.proxy_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- 상품 (화면에서 자동 입력)
  deal_external_id TEXT,
  deal_title TEXT NOT NULL CHECK (char_length(deal_title) <= 300),
  sty_code TEXT CHECK (char_length(sty_code) <= 20),
  size TEXT CHECK (char_length(size) <= 20),
  product_url TEXT CHECK (char_length(product_url) <= 2000),
  quoted_krw INTEGER CHECK (quoted_krw >= 0),        -- 상품+배송+관부가세 예상
  fee_krw INTEGER CHECK (fee_krw >= 0),              -- 구매대행 수수료 예상
  total_krw INTEGER CHECK (total_krw >= 0),          -- 예상 결제 금액 (확정 아님)

  -- 신청자 (개인정보)
  recipient_name TEXT NOT NULL CHECK (char_length(recipient_name) BETWEEN 1 AND 50),
  phone TEXT NOT NULL CHECK (phone ~ '^01[016789][0-9]{7,8}$'),
  address TEXT NOT NULL CHECK (char_length(address) BETWEEN 5 AND 300),
  customs_code TEXT NOT NULL CHECK (customs_code ~ '^P[0-9]{12}$'),  -- 개인통관고유부호
  memo TEXT CHECK (char_length(memo) <= 500),
  privacy_agreed BOOLEAN NOT NULL CHECK (privacy_agreed),

  -- 운영
  status TEXT NOT NULL DEFAULT 'RECEIVED'
    CHECK (status IN ('RECEIVED', 'QUOTED', 'PAID', 'ORDERED', 'SHIPPED', 'DONE', 'CANCELED')),
  notified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_proxy_orders_created_at ON public.proxy_orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_proxy_orders_status ON public.proxy_orders(status);

ALTER TABLE public.proxy_orders ENABLE ROW LEVEL SECURITY;

-- 테이블 권한: anon/authenticated 는 INSERT 만
REVOKE ALL ON public.proxy_orders FROM anon, authenticated;
GRANT INSERT ON public.proxy_orders TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.proxy_orders TO service_role;

-- RLS: 새 신청만 넣을 수 있다 (상태·알림 플래그 조작 금지). SELECT 정책은 만들지 않는다 = 조회 불가
DROP POLICY IF EXISTS "anon insert new orders" ON public.proxy_orders;
CREATE POLICY "anon insert new orders" ON public.proxy_orders
  FOR INSERT TO anon, authenticated
  WITH CHECK (status = 'RECEIVED' AND notified = FALSE AND privacy_agreed);

-- 보관 기간 지난 개인정보 파기 (개인정보처리방침의 기간과 맞출 것 — 예: 완료·취소 후 1년)
-- DELETE FROM public.proxy_orders
--   WHERE status IN ('DONE', 'CANCELED') AND updated_at < NOW() - INTERVAL '1 year';
