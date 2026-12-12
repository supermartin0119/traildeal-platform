"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { calculateLandedCost, FORWARDER_SHIPPING_KRW } from "@/utils/calculators";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { useFx } from "@/hooks/useFx";

const PROXY_ORDERS_ENABLED =
  process.env.NEXT_PUBLIC_PROXY_ORDERS_ENABLED === "1";

const won = (n: number) => `${n.toLocaleString()}원`;

/** 관부가세 계산기 (/calculator). 브랜드와 무관 */
export default function Calculator() {
  const fx = useFx();
  const exchangeRate = fx.rate;
  const [calcCountry, setCalcCountry] = useState<"US" | "OTHER">("US");
  const [calcPrice, setCalcPrice] = useState(185);
  const [calcShipping, setCalcShipping] = useState(0);
  const [calcForwarder, setCalcForwarder] = useState<number>(
    FORWARDER_SHIPPING_KRW.apparel,
  );

  const calcResult = useMemo(() => {
    return calculateLandedCost(
      {
        styCode: "",
        originCountry: calcCountry,
        priceForeign: Number(calcPrice) || 0,
        localShipping: Number(calcShipping) || 0,
      },
      exchangeRate,
      Math.max(0, Number(calcForwarder) || 0),
    );
  }, [calcCountry, calcPrice, calcShipping, calcForwarder, exchangeRate]);

  const inputCls =
    "w-full h-10 border border-stone-300 rounded-md px-3 text-sm bg-white focus:outline-none focus:border-stone-900";
  const labelCls = "block text-xs text-stone-500 mb-1.5";

  return (
    <div className="min-h-screen flex flex-col bg-white text-stone-900">
      <SiteHeader activeCalculator fx={fx} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8">
        <div className="max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            관부가세 계산기
          </h1>
          <p className="text-stone-500 mt-2 text-sm">
            해외 가격을 넣으면 배송대행비와 관부가세까지 더한 최종 가격을
            계산합니다. 의류 기준(관세 13%, 부가세 10%)입니다.
          </p>

          <div className="grid sm:grid-cols-3 gap-4 mt-8">
            <div>
              <label className={labelCls}>발송 국가</label>
              <select
                value={calcCountry}
                onChange={(e) =>
                  setCalcCountry(e.target.value as "US" | "OTHER")
                }
                className={inputCls}
              >
                <option value="US">미국 ($200까지 면세)</option>
                <option value="OTHER">유럽·영국·일본 ($150까지 면세)</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>상품 가격 (USD)</label>
              <input
                type="number"
                value={calcPrice}
                onChange={(e) => setCalcPrice(Number(e.target.value))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>현지 배송비 (USD)</label>
              <input
                type="number"
                value={calcShipping}
                onChange={(e) => setCalcShipping(Number(e.target.value))}
                className={inputCls}
              />
            </div>
          </div>

          <div className="mt-4 max-w-xs">
            <label className={labelCls}>국제배송비 (배대지 → 한국, 원)</label>
            <input
              type="number"
              value={calcForwarder}
              onChange={(e) => setCalcForwarder(Number(e.target.value))}
              className={inputCls}
            />
            <div className="flex gap-2 mt-1.5 text-[11px]">
              {(
                [
                  ["의류", FORWARDER_SHIPPING_KRW.apparel],
                  ["신발", FORWARDER_SHIPPING_KRW.shoe],
                ] as const
              ).map(([label, v]) => (
                <button
                  key={label}
                  onClick={() => setCalcForwarder(v)}
                  className="px-2 py-0.5 border border-stone-300 rounded hover:border-stone-900"
                >
                  {label} {v.toLocaleString()}원
                </button>
              ))}
            </div>
            <p className="text-[11px] text-stone-500 mt-1.5">
              이용하는 배대지 요금표의 금액으로 바꿔 넣으세요.{" "}
              <Link href="/forwarder" className="underline">
                배대지 요금 안내
              </Link>
            </p>
          </div>

          <div className="mt-8 border-t border-stone-200 pt-6">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-stone-500">
                  상품가 (환율 {Math.round(exchangeRate).toLocaleString()}원,
                  카드 수수료 1.2% 포함)
                </dt>
                <dd>
                  {won(
                    calcResult.totalKrw -
                      calcResult.intlShipping -
                      calcResult.duty -
                      calcResult.vat,
                  )}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">국제배송비 (배대지)</dt>
                <dd>{won(calcResult.intlShipping)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">관세</dt>
                <dd>{won(calcResult.duty)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">부가세</dt>
                <dd>{won(calcResult.vat)}</dd>
              </div>
            </dl>
            <div className="flex justify-between items-baseline border-t border-stone-900 mt-4 pt-4">
              <span className="font-semibold">최종 가격</span>
              <span className="text-2xl font-bold">
                {won(calcResult.totalKrw)}
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-2">
              {calcResult.isDutyFree
                ? "면세 한도 안이라 관부가세가 없습니다."
                : "면세 한도를 넘어 관부가세가 붙습니다."}{" "}
              실제 세액은 세관 고시 환율과 배송대행지 요금에 따라 조금 다를 수
              있습니다.
            </p>
          </div>
        </div>
      </main>

      <SiteFooter fx={fx} showPrivacy={PROXY_ORDERS_ENABLED} />
    </div>
  );
}
