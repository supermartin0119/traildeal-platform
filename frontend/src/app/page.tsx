"use client";
import { useState, useMemo, useEffect } from "react";
import {
  MODEL_FIT_DB,
  OFFICIAL_MENS_BODY_CHART,
  PRICE_CHECKED_AT,
  sizeForChest,
} from "@/data/models";
import { INITIAL_DEALS, DealItem } from "@/data/mockDeals";
import { fetchDeals, DealsSource } from "@/data/deals";
import {
  calculateLandedCost,
  recommendSizeForModel,
  UserSpec,
  LandedCostResult,
  FALLBACK_EXCHANGE_RATE,
} from "@/utils/calculators";
import DealProductImage from "@/components/DealProductImage";
import ProxyOrderModal from "@/components/ProxyOrderModal";
import Link from "next/link";

const PRICE_SLIDER_MAX = 1000000;
// 준비 안 된 기능은 끈다. 구매대행: Vercel 환경변수 NEXT_PUBLIC_PROXY_ORDERS_ENABLED=1 이면 켜짐 (API도 같은 값으로 막힘)
const PROXY_ORDERS_ENABLED =
  process.env.NEXT_PUBLIC_PROXY_ORDERS_ENABLED === "1";
const SIZE_KR_LABEL: Record<string, string> = {
  XS: "90",
  S: "95",
  M: "100",
  L: "105",
  XL: "110",
  XXL: "115",
};

type View = "DEALS" | "SIZE" | "CALC";
const NAV: { id: View; label: string }[] = [
  { id: "DEALS", label: "매물 보기" },
  { id: "SIZE", label: "사이즈 가이드" },
  { id: "CALC", label: "관부가세 계산기" },
];

const won = (n: number) => `${n.toLocaleString()}원`;

export default function Home() {
  const [view, setView] = useState<View>("DEALS");
  const [categoryTab, setCategoryTab] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [sizeFilter, setSizeFilter] = useState("ALL");
  const [maxPrice, setMaxPrice] = useState(PRICE_SLIDER_MAX);

  // 기준 환율: /api/fx (몇 시간 단위 캐시). 실패하면 기본값
  const [fx, setFx] = useState<{ rate: number; date: string | null }>({
    rate: FALLBACK_EXCHANGE_RATE,
    date: null,
  });
  useEffect(() => {
    fetch("/api/fx")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.rate) setFx({ rate: d.rate, date: d.date });
      })
      .catch(() => {});
  }, []);
  const exchangeRate = fx.rate;

  // DB 매물. 첫 화면이 비지 않도록 샘플로 시작하고, DB에 1건 이상 있으면 교체
  const [deals, setDeals] = useState<DealItem[]>(INITIAL_DEALS);
  const [dealsSource, setDealsSource] = useState<DealsSource>("mock");
  const [dealsLoading, setDealsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetchDeals();
        if (cancelled) return;
        if (res.error)
          console.warn(
            "[TrailDeal] deals 조회 실패, 샘플 데이터 사용:",
            res.error,
          );
        setDeals(res.deals);
        setDealsSource(res.source);
      } catch (e) {
        if (!cancelled)
          console.warn("[TrailDeal] deals 조회 예외, 샘플 데이터 사용:", e);
      } finally {
        if (!cancelled) setDealsLoading(false);
      }
    };
    load();
    // 탭으로 돌아오면 최신 매물 다시 조회
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  const [userSpec, setUserSpec] = useState<UserSpec>({
    bodyChest: 0,
    fitPref: "REGULAR",
    isActive: true,
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem("traildeal_user_spec_v2");
      // 서버 렌더와 첫 화면을 맞추기 위해 마운트 후 localStorage에서 복원 (의도된 패턴)
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved) setUserSpec((prev) => ({ ...prev, ...JSON.parse(saved) }));
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("traildeal_user_spec_v2", JSON.stringify(userSpec));
    } catch {}
  }, [userSpec]);

  const mySize = sizeForChest(userSpec.bodyChest);

  const [proxyModalDeal, setProxyModalDeal] = useState<
    (DealItem & { calc: LandedCostResult }) | null
  >(null);

  const [calcCountry, setCalcCountry] = useState<"US" | "OTHER">("US");
  const [calcPrice, setCalcPrice] = useState(185);
  const [calcShipping, setCalcShipping] = useState(0);

  // 계산을 붙이고, 국내 정가보다 비싸게 사게 되는 매물은 처음부터 뺀다 (정가를 모르는 모델은 그대로 둠)
  const worthDeals = useMemo(() => {
    return deals
      .map((deal) => {
        const calc = calculateLandedCost(deal, exchangeRate);
        const modelInfo = MODEL_FIT_DB[deal.styCode];
        const recSize = userSpec.isActive
          ? recommendSizeForModel(userSpec, deal.styCode)
          : null;
        return {
          ...deal,
          calc,
          modelInfo,
          isSizeMatch: Boolean(recSize && deal.size === recSize),
        };
      })
      .filter(
        (item) =>
          !item.modelInfo || item.calc.totalKrw <= item.modelInfo.domesticPrice,
      );
  }, [deals, exchangeRate, userSpec]);

  const counts = useMemo(
    () => ({
      ALL: worthDeals.length,
      NEW: worthDeals.filter((d) => d.condition === "NEW").length,
      USED: worthDeals.filter((d) => d.condition === "USED").length,
      DUTY_FREE: worthDeals.filter((d) => d.calc.isDutyFree).length,
    }),
    [worthDeals],
  );

  const filteredDeals = useMemo(() => {
    return worthDeals.filter((item) => {
      if (categoryTab === "NEW" && item.condition !== "NEW") return false;
      if (categoryTab === "USED" && item.condition !== "USED") return false;
      if (categoryTab === "DUTY_FREE" && !item.calc.isDutyFree) return false;
      if (sizeFilter !== "ALL" && item.size !== sizeFilter) return false;
      // 슬라이더 최대값이면 "제한 없음"
      if (maxPrice < PRICE_SLIDER_MAX && item.calc.totalKrw > maxPrice)
        return false;
      if (searchQuery.trim() !== "") {
        const q = searchQuery.trim().toLowerCase();
        const qNoSpace = q.replace(/[\s-]/g, "");
        const norm = (s?: string) =>
          (s || "").toLowerCase().replace(/[\s-]/g, "");
        const matchTitle = item.title.toLowerCase().includes(q);
        const matchModel = norm(
          item.modelInfo?.name || item.modelNameKr,
        ).includes(qNoSpace);
        const matchSty =
          item.styCode.includes(q) ||
          Boolean(item.modelInfo?.currentSty?.includes(q));
        if (!matchTitle && !matchModel && !matchSty) return false;
      }
      return true;
    });
  }, [worthDeals, categoryTab, searchQuery, sizeFilter, maxPrice]);

  const sizeOptions = useMemo(() => {
    const order = ["XS", "S", "M", "L", "XL", "XXL"];
    const found = Array.from(new Set(worthDeals.map((d) => d.size)));
    return found.sort((a, b) => {
      const ia = order.indexOf(a),
        ib = order.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
    });
  }, [worthDeals]);

  const calcResult = useMemo(() => {
    return calculateLandedCost(
      {
        styCode: "",
        originCountry: calcCountry,
        priceForeign: Number(calcPrice) || 0,
        localShipping: Number(calcShipping) || 0,
      },
      exchangeRate,
    );
  }, [calcCountry, calcPrice, calcShipping, exchangeRate]);

  const goDeals = (opts: { search?: string; size?: string }) => {
    if (opts.search !== undefined) setSearchQuery(opts.search);
    if (opts.size !== undefined) setSizeFilter(opts.size);
    setCategoryTab("ALL");
    setView("DEALS");
    window.scrollTo({ top: 0 });
  };

  const inputCls =
    "w-full h-10 border border-stone-300 rounded-md px-3 text-sm bg-white focus:outline-none focus:border-stone-900";
  const labelCls = "block text-xs text-stone-500 mb-1.5";

  return (
    <div className="min-h-screen flex flex-col bg-white text-stone-900">
      {/* 헤더 */}
      <header className="border-b border-stone-200 bg-white/95 backdrop-blur sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <button
            onClick={() => setView("DEALS")}
            className="text-lg font-bold tracking-tight"
          >
            TrailDeal
          </button>
          <nav className="flex items-center gap-1 text-sm">
            {NAV.map((n) => (
              <button
                key={n.id}
                onClick={() => setView(n.id)}
                className={`px-3 py-1.5 rounded-md transition ${
                  view === n.id
                    ? "text-stone-900 font-semibold bg-stone-100"
                    : "text-stone-500 hover:text-stone-900"
                }`}
              >
                {n.label}
              </button>
            ))}
          </nav>
          <div className="hidden md:block text-xs text-stone-500 text-right leading-tight">
            1달러 = {Math.round(exchangeRate).toLocaleString()}원
            <span className="block text-stone-400">
              {fx.date ? `${fx.date} 기준 환율` : "기본 환율"}
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8">
        {view === "DEALS" && (
          <>
            <section className="mb-8">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                파타고니아, 해외에서 사면 얼마일까
              </h1>
              <p className="text-stone-500 mt-2 text-sm sm:text-base">
                관부가세와 배송비까지 더한 최종 가격으로, 국내 정가보다 싼
                매물만 모았습니다.
              </p>
            </section>

            {/* 필터 */}
            <section className="mb-6">
              <div className="flex gap-6 border-b border-stone-200 text-sm overflow-x-auto">
                {[
                  { id: "ALL", label: "전체" },
                  { id: "NEW", label: "새 제품" },
                  { id: "USED", label: "중고" },
                  { id: "DUTY_FREE", label: "관부가세 없음" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setCategoryTab(tab.id)}
                    className={`pb-3 -mb-px border-b-2 whitespace-nowrap transition ${
                      categoryTab === tab.id
                        ? "border-stone-900 text-stone-900 font-semibold"
                        : "border-transparent text-stone-500 hover:text-stone-900"
                    }`}
                  >
                    {tab.label}
                    <span className="ml-1.5 text-stone-400 font-normal">
                      {counts[tab.id as keyof typeof counts]}
                    </span>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-5">
                <div className="col-span-2 lg:col-span-1">
                  <label className={labelCls}>모델명 또는 품번</label>
                  <input
                    type="text"
                    placeholder="레트로X, 신칠라, 23056"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>사이즈</label>
                  <select
                    value={sizeFilter}
                    onChange={(e) => setSizeFilter(e.target.value)}
                    className={inputCls}
                  >
                    <option value="ALL">전체</option>
                    {sizeOptions.map((s) => (
                      <option key={s} value={s}>
                        {s === "N/A"
                          ? "사이즈 미표기"
                          : SIZE_KR_LABEL[s]
                            ? `${s} (${SIZE_KR_LABEL[s]})`
                            : s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>
                    내 가슴둘레 (몸, cm)
                    {mySize && (
                      <span className="text-stone-900 font-semibold">
                        {" "}
                        → {mySize}
                      </span>
                    )}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      inputMode="numeric"
                      placeholder="예: 100"
                      value={userSpec.bodyChest || ""}
                      onChange={(e) =>
                        setUserSpec({
                          ...userSpec,
                          bodyChest: Number(e.target.value),
                        })
                      }
                      className={inputCls}
                    />
                    <label className="flex items-center gap-1 text-xs text-stone-600 whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={userSpec.fitPref === "OVER"}
                        onChange={(e) =>
                          setUserSpec({
                            ...userSpec,
                            fitPref: e.target.checked ? "OVER" : "REGULAR",
                          })
                        }
                        className="accent-stone-900"
                      />
                      오버핏
                    </label>
                  </div>
                </div>
                <div className="col-span-2 lg:col-span-1">
                  <div className="flex justify-between">
                    <span className={labelCls}>최대 가격</span>
                    <span className="text-xs font-semibold">
                      {maxPrice >= PRICE_SLIDER_MAX
                        ? "제한 없음"
                        : `${won(maxPrice)} 이하`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="100000"
                    max={PRICE_SLIDER_MAX}
                    step="10000"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(Number(e.target.value))}
                    className="w-full accent-stone-900 h-10"
                  />
                </div>
              </div>
            </section>

            {!dealsLoading && dealsSource === "mock" && (
              <div className="mb-6 text-sm bg-stone-50 border border-stone-200 rounded-md px-4 py-3 text-stone-600">
                실시간 매물을 불러오지 못해 <strong>예시 매물</strong>을 보여
                드리고 있습니다. 실제 판매 중인 상품이 아닙니다.
              </div>
            )}

            {filteredDeals.length === 0 && (
              <div className="text-center text-sm text-stone-500 border border-dashed border-stone-300 rounded-md py-16">
                조건에 맞는 매물이 없습니다. 필터를 넓혀 보세요.
              </div>
            )}

            {/* 매물 카드 */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8">
              {filteredDeals.map((item) => (
                <article key={item.id} className="group flex flex-col">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block"
                  >
                    <DealProductImage
                      key={item.imageUrl || item.styCode}
                      deal={item}
                      modelInfo={item.modelInfo}
                    />
                  </a>
                  <div className="mt-3 flex-1 flex flex-col">
                    <div className="flex items-center gap-1.5 text-xs text-stone-500">
                      <span>
                        {item.condition === "NEW" ? "새 제품" : "중고"}
                      </span>
                      <span className="text-stone-300">·</span>
                      <span>{item.platform}</span>
                      <span className="ml-auto text-stone-400">
                        {item.postedAt}
                      </span>
                    </div>
                    <div className="mt-1 text-sm font-semibold">
                      {item.modelInfo?.name || item.modelNameKr}
                    </div>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-stone-500 line-clamp-2 mt-0.5 hover:underline"
                    >
                      {item.title}
                    </a>
                    <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                      <span className="border border-stone-300 rounded px-1.5 py-0.5">
                        {item.size === "N/A"
                          ? "사이즈 확인 필요"
                          : `${item.size}${SIZE_KR_LABEL[item.size] ? ` (${SIZE_KR_LABEL[item.size]})` : ""}`}
                      </span>
                      {item.isSizeMatch && (
                        <span className="bg-emerald-900 text-white rounded px-1.5 py-0.5">
                          내 사이즈
                        </span>
                      )}
                    </div>

                    <div className="mt-3">
                      <div className="text-lg font-bold">
                        {won(item.calc.totalKrw)}
                      </div>
                      <div className="text-xs text-stone-500 mt-0.5">
                        {item.calc.isDutyFree
                          ? "관부가세 없음"
                          : `관부가세 ${won(item.calc.duty + item.calc.vat)} 포함`}
                        {" · 배송비 포함"}
                      </div>
                      {item.modelInfo && (
                        <div className="text-xs text-stone-500 mt-0.5">
                          {item.condition === "USED" ? "새 제품 " : ""}국내 정가{" "}
                          <span className="line-through">
                            {won(item.modelInfo.domesticPrice)}
                          </span>
                          {/* 중고는 새 제품 정가와 비교하면 과장되므로 절약액 표시 안 함 */}
                          {item.condition === "NEW" &&
                            item.calc.savedKrw > 0 && (
                              <span className="text-emerald-800 font-semibold">
                                {" "}
                                {won(item.calc.savedKrw)} 저렴
                              </span>
                            )}
                        </div>
                      )}
                      {item.originCountry !== "KR" &&
                        item.priceForeign !== undefined && (
                          <div className="text-[11px] text-stone-400 mt-0.5">
                            현지가 ${item.priceForeign.toFixed(2)}
                            {item.localShipping
                              ? ` + 현지배송 $${item.localShipping.toFixed(2)}`
                              : ""}
                          </div>
                        )}
                    </div>

                    {PROXY_ORDERS_ENABLED && (
                      <button
                        onClick={() => setProxyModalDeal(item)}
                        className="mt-3 h-9 text-xs border border-stone-900 rounded-md hover:bg-stone-900 hover:text-white transition"
                      >
                        구매대행 신청
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        {view === "SIZE" && (
          <div className="space-y-12">
            <section>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                사이즈 가이드
              </h1>
              <p className="text-stone-500 mt-2 text-sm">
                파타고니아 코리아 공식몰 정보 기준 ({PRICE_CHECKED_AT} 확인).
                모두 남성용입니다.
              </p>
            </section>

            <section className="grid md:grid-cols-2 gap-10">
              <div>
                <h2 className="font-semibold">내 사이즈 찾기</h2>
                <p className="text-sm text-stone-500 mt-1">
                  옷이 아니라 몸의 가슴둘레를 재 주세요. 겨드랑이 바로 아래 가장
                  넓은 곳을 한 바퀴 잽니다.
                </p>
                <div className="flex items-center gap-2 mt-4 max-w-xs">
                  <input
                    type="number"
                    inputMode="numeric"
                    placeholder="예: 100"
                    value={userSpec.bodyChest || ""}
                    onChange={(e) =>
                      setUserSpec({
                        ...userSpec,
                        bodyChest: Number(e.target.value),
                      })
                    }
                    className={inputCls}
                  />
                  <span className="text-sm text-stone-500">cm</span>
                </div>
                {mySize && (
                  <div className="mt-6 border-t border-stone-200 pt-5">
                    <div className="text-xs text-stone-500">
                      공식 사이즈표 기준
                    </div>
                    <div className="text-4xl font-bold mt-1">{mySize}</div>
                    <p className="text-xs text-stone-500 mt-2 leading-relaxed">
                      두 사이즈 사이라면 작은 쪽은 몸에 맞게, 큰 쪽은 여유 있게
                      입혀집니다. 슬림 핏(R1 에어)은 몸에 붙게 나오니 경계값이면
                      한 치수 크게 고려하세요.
                    </p>
                    {["XS", "S", "M", "L", "XL", "XXL"].includes(mySize) && (
                      <button
                        onClick={() => goDeals({ size: mySize })}
                        className="mt-4 h-10 px-4 text-sm bg-stone-900 text-white rounded-md hover:bg-stone-700"
                      >
                        {mySize} 매물 보기
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div>
                <h2 className="font-semibold">공식 남성 사이즈표</h2>
                <p className="text-sm text-stone-500 mt-1">
                  몸 치수(cm)이며 옷 치수가 아닙니다.
                </p>
                <table className="w-full text-sm mt-4">
                  <thead>
                    <tr className="text-left text-xs text-stone-500 border-b border-stone-200">
                      <th className="py-2 font-normal">사이즈</th>
                      <th className="py-2 font-normal">가슴둘레</th>
                      <th className="py-2 font-normal">엉덩이둘레</th>
                      <th className="py-2 font-normal">팔길이*</th>
                    </tr>
                  </thead>
                  <tbody>
                    {OFFICIAL_MENS_BODY_CHART.map((r) => (
                      <tr
                        key={r.size}
                        className={`border-b border-stone-100 ${
                          r.size === mySize ? "bg-stone-100 font-semibold" : ""
                        }`}
                      >
                        <td className="py-2 pl-1">{r.size}</td>
                        <td className="py-2">{r.chest}</td>
                        <td className="py-2">{r.hip}</td>
                        <td className="py-2">{r.sleeve}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="text-xs text-stone-400 mt-2">
                  * 목 뒤 중심점부터 손목까지. 출처: 파타고니아 코리아 공식몰
                  사이즈 가이드
                </p>
              </div>
            </section>

            <section>
              <h2 className="font-semibold">모델별 품번 · 핏 · 국내 정가</h2>
              <div className="mt-4 border-t border-stone-200">
                {Object.entries(MODEL_FIT_DB).map(([sty, info]) => {
                  const cur = info.currentSty || sty;
                  const count = worthDeals.filter(
                    (d) => d.styCode === sty,
                  ).length;
                  return (
                    <div
                      key={sty}
                      className="grid grid-cols-2 sm:grid-cols-[1.6fr_1fr_1fr_1fr_auto] items-center gap-x-4 gap-y-1 py-4 border-b border-stone-200 text-sm"
                    >
                      <div className="col-span-2 sm:col-span-1 font-semibold">
                        {info.name}
                      </div>
                      <div className="text-stone-600">
                        STY {cur}
                        {cur !== sty && (
                          <span className="block text-xs text-stone-400">
                            이전 세대 {sty}
                          </span>
                        )}
                      </div>
                      <div className="text-stone-600">
                        {info.officialFit === "Slim" ? "슬림 핏" : "레귤러 핏"}
                      </div>
                      <div className="text-stone-600">
                        {won(info.domesticPrice)}
                      </div>
                      <div className="col-span-2 sm:col-span-1 flex gap-3 text-sm">
                        <button
                          onClick={() => goDeals({ search: sty, size: "ALL" })}
                          disabled={count === 0}
                          className="underline underline-offset-4 disabled:no-underline disabled:text-stone-400"
                        >
                          {count > 0 ? `매물 ${count}건` : "매물 없음"}
                        </button>
                        {info.officialUrl && (
                          <a
                            href={info.officialUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-stone-500 hover:text-stone-900"
                          >
                            공식몰 ↗
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="max-w-3xl">
              <h2 className="font-semibold">해외 매물 살 때 확인할 것</h2>
              <ol className="mt-4 space-y-3 text-sm text-stone-600 list-decimal pl-5">
                <li>
                  옷 안쪽 케어라벨의 <strong>STY 다섯 자리 품번</strong>이 위
                  표의 품번(현재 또는 이전 세대)과 같은지, 판매자에게 라벨
                  사진을 요청해 확인하세요.
                </li>
                <li>
                  품번 뒤 시즌 표기(예: FA24 = 2024 가을, SP26 = 2026 봄)로 출시
                  시기를 알 수 있습니다. 오래된 세대는 디자인·핏이 다를 수
                  있습니다.
                </li>
                <li>
                  제목에 Women&apos;s, Kids, Vest, Hoody 등이 붙으면 다른
                  제품입니다. 자동으로 걸러 내지만 구매 전 한 번 더 확인하세요.
                </li>
                <li>
                  &quot;사이즈 확인 필요&quot; 매물은 제목에 사이즈가 없거나
                  여러 개입니다. 판매자 사진의 사이즈 라벨을 확인하세요.
                </li>
              </ol>
            </section>
          </div>
        )}

        {view === "CALC" && (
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
                  <dt className="text-stone-500">배송대행비</dt>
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
        )}
      </main>

      {PROXY_ORDERS_ENABLED && proxyModalDeal && (
        <ProxyOrderModal
          deal={proxyModalDeal}
          disabledReason={
            dealsSource === "mock" || proxyModalDeal.title.startsWith("[TEST]")
              ? "예시·테스트 매물은 신청할 수 없습니다. 실제 매물이 올라오면 이용해 주세요."
              : undefined
          }
          onClose={() => setProxyModalDeal(null)}
        />
      )}

      <footer className="border-t border-stone-200 text-xs text-stone-500 py-8 px-4 mt-16">
        <div className="max-w-6xl mx-auto space-y-2 leading-relaxed">
          <p className="text-stone-700 font-semibold">TrailDeal</p>
          <p>
            가격은 기준 환율 {Math.round(exchangeRate).toLocaleString()}원
            {fx.date ? `(${fx.date})` : ""}, 배송대행비 18,000원, 카드 수수료
            1.2%를 넣어 계산한 추정치입니다. 매물 정보는 몇 시간마다 갱신되며
            판매 상태는 판매처에서 확인하세요.
          </p>
          {PROXY_ORDERS_ENABLED && (
            <p>
              <Link href="/privacy" className="underline hover:text-stone-900">
                개인정보처리방침
              </Link>
            </p>
          )}
          <p>
            본 서비스는 Patagonia, Inc. 및 입점 해외 리테일러와 공식 제휴하거나
            승인받은 공식 스토어가 아닙니다. 본 사이트의 일부 링크는
            어필리에이트(제휴) 링크일 수 있으며, 이를 통해 구매하시면 사이트가
            일정액의 커미션을 받을 수 있습니다. 구매 가격에는 영향이 없습니다.
          </p>
        </div>
      </footer>
    </div>
  );
}
