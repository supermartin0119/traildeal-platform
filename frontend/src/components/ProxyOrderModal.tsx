"use client";
import { useState } from "react";
import Link from "next/link";
import { DealItem } from "@/data/mockDeals";
import {
  FieldErrors,
  proxyQuote,
  validateProxyOrder,
  PROXY_FEE_RATE,
} from "@/utils/proxyOrder";

interface Props {
  deal: DealItem & { calc: { totalKrw: number } };
  /** 예시·테스트 매물이면 신청 불가 */
  disabledReason?: string;
  onClose: () => void;
}

type Phase = "FORM" | "SENDING" | "DONE";

export default function ProxyOrderModal({
  deal,
  disabledReason,
  onClose,
}: Props) {
  const quote = proxyQuote(deal.calc.totalKrw);
  const [phase, setPhase] = useState<Phase>("FORM");
  const [orderNo, setOrderNo] = useState("");
  const [serverMsg, setServerMsg] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [form, setForm] = useState({
    recipientName: "",
    phone: "",
    address: "",
    customsCode: "",
    memo: "",
    privacyAgreed: false,
    website: "",
  });

  const set =
    (k: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const v =
        e.target.type === "checkbox"
          ? (e.target as HTMLInputElement).checked
          : e.target.value;
      setForm((f) => ({ ...f, [k]: v }));
    };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (disabledReason) return;
    const payload = {
      dealExternalId: deal.externalId,
      dealTitle: deal.title,
      styCode: deal.styCode,
      size: deal.size,
      productUrl: deal.url,
      quotedKrw: deal.calc.totalKrw,
      ...form,
    };
    const errs = validateProxyOrder(payload);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setPhase("SENDING");
    setServerMsg("");
    try {
      const res = await fetch("/api/proxy-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setOrderNo(data.orderNo);
        setPhase("DONE");
        return;
      }
      if (data.errors) setErrors(data.errors);
      setServerMsg(
        data.message || "접수에 실패했습니다. 잠시 후 다시 시도해 주세요.",
      );
    } catch {
      setServerMsg(
        "네트워크 문제로 접수하지 못했습니다. 잠시 후 다시 시도해 주세요.",
      );
    }
    setPhase("FORM");
  };

  const input =
    "w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500";
  const err = (k: keyof FieldErrors) =>
    errors[k] ? (
      <p className="text-[11px] text-rose-600 mt-1">{errors[k]}</p>
    ) : null;

  return (
    <div
      className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="proxy-modal-title"
      >
        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
          <h3 id="proxy-modal-title" className="font-extrabold text-base">
            {phase === "DONE"
              ? "✅ 구매대행 신청 접수 완료"
              : "🛒 비회원 구매대행 신청"}
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700"
            aria-label="닫기"
          >
            ✕
          </button>
        </div>

        {phase === "DONE" ? (
          <div className="mt-4 space-y-3 text-sm">
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-center">
              <div className="text-xs text-emerald-700">접수번호</div>
              <div className="text-2xl font-black tracking-widest text-emerald-900 mt-1">
                {orderNo}
              </div>
            </div>
            <ul className="text-xs text-slate-600 space-y-1.5 list-disc pl-4">
              <li>
                담당자가 재고·최종 금액을 확인한 뒤 입력하신 휴대폰 번호로 결제
                안내를 드립니다.
              </li>
              <li>
                안내받은 금액을 결제하시기 전까지는 어떤 비용도 청구되지
                않습니다.
              </li>
              <li>문의 시 접수번호를 알려 주세요.</li>
            </ul>
            <button
              onClick={onClose}
              className="w-full bg-slate-900 text-white font-bold py-2.5 rounded-xl"
            >
              확인
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-4 space-y-3 text-xs" noValidate>
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5">
              <p className="font-bold text-sm text-slate-900 line-clamp-2">
                {deal.title}
              </p>
              <p className="text-slate-500">
                STY {deal.styCode} · 사이즈{" "}
                {deal.size === "N/A" ? "확인 필요" : deal.size}
              </p>
              <div className="flex justify-between pt-1">
                <span>상품가 + 국제배송비 + 관부가세</span>
                <span>{quote.base.toLocaleString()}원</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>
                  구매대행 수수료 ({Math.round(PROXY_FEE_RATE * 100)}%)
                </span>
                <span>+{quote.fee.toLocaleString()}원</span>
              </div>
              <div className="border-t border-slate-200 pt-1.5 flex justify-between font-black text-sm text-slate-900">
                <span>예상 결제 금액</span>
                <span>{quote.total.toLocaleString()}원</span>
              </div>
              <p className="text-[11px] text-slate-400">
                환율·재고에 따라 바뀔 수 있으며, 결제 전 최종 금액을
                안내드립니다.
              </p>
            </div>

            {disabledReason && (
              <p className="bg-amber-50 border border-amber-200 text-amber-900 rounded-lg px-3 py-2">
                {disabledReason}
              </p>
            )}

            <div>
              <label
                className="block font-semibold text-slate-700 mb-1"
                htmlFor="po-name"
              >
                수령인 성함
              </label>
              <input
                id="po-name"
                className={input}
                value={form.recipientName}
                onChange={set("recipientName")}
                autoComplete="name"
                maxLength={50}
              />
              {err("recipientName")}
            </div>
            <div>
              <label
                className="block font-semibold text-slate-700 mb-1"
                htmlFor="po-phone"
              >
                휴대폰 번호
              </label>
              <input
                id="po-phone"
                className={input}
                value={form.phone}
                onChange={set("phone")}
                inputMode="tel"
                autoComplete="tel"
                placeholder="010-1234-5678"
                maxLength={13}
              />
              {err("phone")}
            </div>
            <div>
              <label
                className="block font-semibold text-slate-700 mb-1"
                htmlFor="po-address"
              >
                배송지 주소
              </label>
              <textarea
                id="po-address"
                className={input}
                rows={2}
                value={form.address}
                onChange={set("address")}
                autoComplete="street-address"
                maxLength={300}
                placeholder="도로명 주소 + 상세 주소"
              />
              {err("address")}
            </div>
            <div>
              <label
                className="block font-semibold text-slate-700 mb-1"
                htmlFor="po-customs"
              >
                개인통관고유부호
                <a
                  href="https://unipass.customs.go.kr/csp/persIndex.do"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-1.5 font-normal text-indigo-600 underline"
                >
                  발급·조회
                </a>
              </label>
              <input
                id="po-customs"
                className={`${input} uppercase tracking-wider`}
                value={form.customsCode}
                onChange={set("customsCode")}
                placeholder="P123456789012"
                maxLength={15}
                autoComplete="off"
              />
              {err("customsCode")}
            </div>
            <div>
              <label
                className="block font-semibold text-slate-700 mb-1"
                htmlFor="po-memo"
              >
                요청사항 (선택)
              </label>
              <input
                id="po-memo"
                className={input}
                value={form.memo}
                onChange={set("memo")}
                maxLength={500}
              />
            </div>

            {/* 봇 차단용 숨김 칸 */}
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={form.website}
              onChange={set("website")}
              className="hidden"
              aria-hidden="true"
            />

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-[11px] text-slate-600 space-y-1">
              <p className="font-bold text-slate-700">
                개인정보 수집·이용 동의 (필수)
              </p>
              <p>수집 항목: 성함, 휴대폰 번호, 배송지 주소, 개인통관고유부호</p>
              <p>이용 목적: 구매대행 주문 처리, 통관, 배송, 결제 안내</p>
              <p>
                보유 기간: 거래 완료 후 관계 법령에 따른 기간 (자세한 내용은{" "}
                <Link href="/privacy" className="underline" target="_blank">
                  개인정보처리방침
                </Link>
                )
              </p>
              <p>
                동의를 거부할 수 있으나, 이 경우 구매대행 신청이 불가합니다.
              </p>
              <label className="flex items-center gap-2 pt-1 font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.privacyAgreed}
                  onChange={set("privacyAgreed")}
                />
                위 내용에 동의합니다.
              </label>
              {err("privacyAgreed")}
            </div>

            {serverMsg && (
              <p className="text-rose-600 font-semibold">{serverMsg}</p>
            )}

            <button
              type="submit"
              disabled={phase === "SENDING" || Boolean(disabledReason)}
              className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 text-white font-bold py-3 rounded-xl"
            >
              {phase === "SENDING" ? "접수 중..." : "구매대행 신청하기"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
