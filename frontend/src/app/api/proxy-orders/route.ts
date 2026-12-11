import { createClient } from "@supabase/supabase-js";
import {
  ProxyOrderInput,
  maskName,
  normalizeCustomsCode,
  normalizePhone,
  proxyQuote,
  validateProxyOrder,
} from "@/utils/proxyOrder";

// 같은 서버 인스턴스 기준의 간단한 연속 신청 제한 (서버리스라 완벽하지 않음 — 1차 방어)
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 3;
const recent = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const hits = (recent.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  hits.push(now);
  recent.set(ip, hits);
  if (recent.size > 5000) recent.clear();
  return hits.length > RATE_MAX;
}

/** 운영자 알림. 개인정보(연락처·주소·통관부호)는 보내지 않는다 → 상세는 Supabase 대시보드에서 */
async function notifyOperator(text: string): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return false; // 알림 미설정 — 접수 자체는 정상
  try {
    const res = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(5000),
      },
    );
    return res.ok;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  // 구매대행 준비 전에는 화면을 우회한 직접 요청도 받지 않는다
  if (process.env.NEXT_PUBLIC_PROXY_ORDERS_ENABLED !== "1") {
    return Response.json(
      { ok: false, message: "구매대행 신청은 준비 중입니다." },
      { status: 503 },
    );
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return Response.json(
      { ok: false, message: "접수 서버 설정이 아직 완료되지 않았습니다." },
      { status: 503 },
    );
  }

  let input: ProxyOrderInput;
  try {
    input = (await request.json()) as ProxyOrderInput;
  } catch {
    return Response.json(
      { ok: false, message: "잘못된 요청입니다." },
      { status: 400 },
    );
  }

  // 숨김 칸이 채워져 있으면 봇 — 성공처럼 응답하고 저장하지 않음
  if (input.website) return Response.json({ ok: true, orderNo: "00000000" });

  const ip =
    (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() ||
    "unknown";
  if (rateLimited(ip)) {
    return Response.json(
      { ok: false, message: "잠시 후 다시 시도해 주세요." },
      { status: 429 },
    );
  }

  const errors = validateProxyOrder(input);
  if (Object.keys(errors).length > 0) {
    return Response.json(
      { ok: false, message: "입력값을 확인해 주세요.", errors },
      { status: 400 },
    );
  }

  const quote = proxyQuote(
    Math.max(0, Math.round(Number(input.quotedKrw) || 0)),
  );
  const id = crypto.randomUUID(); // anon 은 SELECT 불가 → 접수번호를 서버에서 미리 만든다
  const orderNo = id.slice(0, 8).toUpperCase();

  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const { error } = await supabase.from("proxy_orders").insert({
    id,
    deal_external_id: input.dealExternalId?.slice(0, 200) || null,
    deal_title: input.dealTitle.trim().slice(0, 300),
    sty_code: input.styCode?.slice(0, 20) || null,
    size: input.size?.slice(0, 20) || null,
    product_url: input.productUrl?.slice(0, 2000) || null,
    quoted_krw: quote.base,
    fee_krw: quote.fee,
    total_krw: quote.total,
    recipient_name: input.recipientName.trim(),
    phone: normalizePhone(input.phone),
    address: input.address.trim(),
    customs_code: normalizeCustomsCode(input.customsCode),
    memo: input.memo?.trim().slice(0, 500) || null,
    privacy_agreed: true,
  });

  if (error) {
    // 개인정보가 섞이지 않도록 코드·메시지만 기록
    console.error("[proxy_orders] insert 실패:", error.code, error.message);
    return Response.json(
      {
        ok: false,
        message: "접수 중 문제가 생겼습니다. 잠시 후 다시 시도해 주세요.",
      },
      { status: 500 },
    );
  }

  await notifyOperator(
    [
      `🛒 TrailDeal 구매대행 신청 #${orderNo}`,
      `${input.dealTitle.slice(0, 80)}`,
      `STY ${input.styCode || "-"} / ${input.size || "-"}`,
      `예상 결제 ${quote.total.toLocaleString("ko-KR")}원 (수수료 ${quote.fee.toLocaleString("ko-KR")}원)`,
      `신청자 ${maskName(input.recipientName)}`,
      `상세: Supabase › proxy_orders`,
    ].join("\n"),
  );

  return Response.json({ ok: true, orderNo });
}
