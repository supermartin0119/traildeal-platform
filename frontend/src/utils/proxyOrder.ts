// 구매대행 신청 — 화면과 API가 같은 규칙으로 검증 (DB CHECK 제약과도 일치: backend/proxy_orders.sql)

export const PROXY_FEE_RATE = 0.12;

export interface ProxyOrderInput {
  dealExternalId?: string;
  dealTitle: string;
  styCode?: string;
  size?: string;
  productUrl?: string;
  quotedKrw: number;
  recipientName: string;
  phone: string;
  address: string;
  customsCode: string;
  memo?: string;
  privacyAgreed: boolean;
  /** 봇 차단용 숨김 칸 — 사람은 비워 둠 */
  website?: string;
}

export function proxyQuote(baseKrw: number) {
  const fee = Math.round(baseKrw * PROXY_FEE_RATE);
  return { base: baseKrw, fee, total: baseKrw + fee };
}

export const normalizePhone = (s: string) => (s || "").replace(/\D/g, "");
export const normalizeCustomsCode = (s: string) =>
  (s || "").replace(/[\s-]/g, "").toUpperCase();

export type FieldErrors = Partial<
  Record<
    | "recipientName"
    | "phone"
    | "address"
    | "customsCode"
    | "privacyAgreed"
    | "dealTitle",
    string
  >
>;

export function validateProxyOrder(input: ProxyOrderInput): FieldErrors {
  const e: FieldErrors = {};
  const name = (input.recipientName || "").trim();
  if (name.length < 1 || name.length > 50)
    e.recipientName = "수령인 성함을 입력해 주세요.";
  if (!/^01[016789][0-9]{7,8}$/.test(normalizePhone(input.phone)))
    e.phone = "휴대폰 번호를 확인해 주세요. (예: 010-1234-5678)";
  const addr = (input.address || "").trim();
  if (addr.length < 5 || addr.length > 300)
    e.address = "배송지 주소를 정확히 입력해 주세요.";
  if (!/^P[0-9]{12}$/.test(normalizeCustomsCode(input.customsCode)))
    e.customsCode =
      "개인통관고유부호는 P로 시작하는 13자리입니다. (예: P123456789012)";
  if (!input.privacyAgreed)
    e.privacyAgreed = "개인정보 수집·이용에 동의해 주세요.";
  if (!(input.dealTitle || "").trim()) e.dealTitle = "상품 정보가 없습니다.";
  return e;
}

/** 알림 메시지용 이름 마스킹: 홍길동 → 홍*동, 김수 → 김* */
export function maskName(name: string): string {
  const n = (name || "").trim();
  if (n.length <= 1) return "*";
  if (n.length === 2) return n[0] + "*";
  return n[0] + "*".repeat(n.length - 2) + n[n.length - 1];
}
