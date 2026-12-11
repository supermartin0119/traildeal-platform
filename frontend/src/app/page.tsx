"use client";
import { useState, useMemo, useEffect } from "react";
import {
  MODEL_FIT_DB,
  GLOBAL_FALLBACK_IMG,
  ModelInfo,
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
} from "@/utils/calculators";
import DealProductImage from "@/components/DealProductImage";
import ProxyOrderModal from "@/components/ProxyOrderModal";
import Link from "next/link";

const DEFAULT_EXCHANGE_RATE =
  Number(process.env.NEXT_PUBLIC_EXCHANGE_RATE) || 1435;
const PRICE_SLIDER_MAX = 1000000;
// 준비 안 된 기능은 끈다. 구매대행: Vercel 환경변수 NEXT_PUBLIC_PROXY_ORDERS_ENABLED=1 이면 켜짐 (API도 같은 값으로 막힘)
const PROXY_ORDERS_ENABLED =
  process.env.NEXT_PUBLIC_PROXY_ORDERS_ENABLED === "1";
// 급매물 알리미: 저장·발송 기능이 아직 없음 → 만들기 전까지 숨김
const PRICE_ALERTS_ENABLED = false;
const SIZE_KR_LABEL: Record<string, string> = {
  XS: "90",
  S: "95~100",
  M: "100~105",
  L: "105~110",
  XL: "110+",
};

export default function Home() {
  const [activeNav, setActiveNav] = useState<"DASHBOARD" | "GUIDE">(
    "DASHBOARD",
  );
  const [categoryTab, setCategoryTab] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [sizeFilter, setSizeFilter] = useState("ALL");
  const [maxPrice, setMaxPrice] = useState(PRICE_SLIDER_MAX);
  const [guideChest, setGuideChest] = useState(0);
  const guideSize = sizeForChest(guideChest);
  const [exchangeRate] = useState(DEFAULT_EXCHANGE_RATE);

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
    height: 175,
    weight: 72,
    fitPref: "REGULAR",
    myChest: 56,
    myLength: 68,
    isActive: true,
  });

  const [showSpecEditor, setShowSpecEditor] = useState(false);
  const [simModalDeal, setSimModalDeal] = useState<
    (DealItem & { modelInfo?: ModelInfo }) | null
  >(null);
  const [proxyModalDeal, setProxyModalDeal] = useState<
    (DealItem & { calc: LandedCostResult }) | null
  >(null);
  const [showTaxCalc, setShowTaxCalc] = useState(false);

  const [calcCountry, setCalcCountry] = useState<"US" | "OTHER">("US");
  const [calcPrice, setCalcPrice] = useState(185);
  const [calcShipping, setCalcShipping] = useState(0);

  const [alertModel, setAlertModel] = useState("클래식 레트로-X (23056)");
  const [alertSize, setAlertSize] = useState("M");
  const [alertTargetPrice, setAlertTargetPrice] = useState("220000");
  const [alertContact, setAlertContact] = useState("");
  const [alertSavedMsg, setAlertSavedMsg] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("traildeal_user_spec");
      // 서버 렌더와 첫 화면을 맞추기 위해 마운트 후 localStorage에서 복원 (의도된 패턴)
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved) setUserSpec(JSON.parse(saved));
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("traildeal_user_spec", JSON.stringify(userSpec));
    } catch {}
  }, [userSpec]);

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
          recommendedSize: recSize,
          isSizeMatch: Boolean(recSize && deal.size === recSize),
        };
      })
      .filter(
        (item) =>
          !item.modelInfo || item.calc.totalKrw <= item.modelInfo.domesticPrice,
      );
  }, [deals, exchangeRate, userSpec]);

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
        const matchSty = item.styCode.includes(q);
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

  const standaloneCalcResult = useMemo(() => {
    return calculateLandedCost(
      {
        styCode: "23056",
        originCountry: calcCountry,
        priceForeign: Number(calcPrice) || 0,
        localShipping: Number(calcShipping) || 0,
      },
      exchangeRate,
    );
  }, [calcCountry, calcPrice, calcShipping, exchangeRate]);

  const handleAlertSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!alertContact.trim()) return;
    setAlertSavedMsg(
      `✅ [${alertModel} / ${alertSize} / ${Number(alertTargetPrice).toLocaleString()}원 이하] 실시간 알림이 등록되었습니다!`,
    );
    setAlertContact("");
    setTimeout(() => setAlertSavedMsg(""), 5000);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-slate-900 text-white sticky top-0 z-30 shadow-md">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div
            className="flex items-center gap-2.5 cursor-pointer"
            onClick={() => setActiveNav("DASHBOARD")}
          >
            <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center font-black text-slate-950 text-lg">
              T
            </div>
            <div>
              <span className="font-extrabold text-lg tracking-tight">
                TrailDeal
              </span>
              <span className="ml-2 text-xs bg-slate-800 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/30">
                파타고니아 글로벌 메타검색
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <button
              onClick={() => setActiveNav("DASHBOARD")}
              className={`px-3 py-1.5 rounded-lg font-medium transition ${
                activeNav === "DASHBOARD"
                  ? "bg-emerald-600 text-white"
                  : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              실시간 핫딜·중고
            </button>
            <button
              onClick={() => setActiveNav("GUIDE")}
              className={`px-3 py-1.5 rounded-lg font-medium transition ${
                activeNav === "GUIDE"
                  ? "bg-emerald-600 text-white"
                  : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              사이즈·정품 STY 가이드
            </button>
            <button
              onClick={() => setShowTaxCalc(!showTaxCalc)}
              className="px-3 py-1.5 rounded-lg font-medium bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 transition"
            >
              🧮 관부가세 계산기
            </button>
          </div>
        </div>

        <div className="bg-slate-800/90 border-t border-slate-700/80 text-xs">
          <div className="max-w-6xl mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3 text-slate-300">
              <span>
                기준 환율:{" "}
                <strong className="text-white">
                  1 USD = {exchangeRate.toLocaleString()}원
                </strong>
              </span>
              <span className="hidden sm:inline text-slate-500">|</span>
              <span className="hidden sm:inline">
                미국 면세:{" "}
                <strong className="text-emerald-400">$200 이하</strong> ·
                유럽/일본:{" "}
                <strong className="text-emerald-400">$150 이하</strong>
              </span>
            </div>

            <div className="flex items-center gap-2">
              {userSpec.isActive ? (
                <span className="bg-indigo-950/90 text-indigo-200 border border-indigo-500/40 px-2.5 py-1 rounded-md">
                  👤 내 체형:{" "}
                  <strong>
                    {userSpec.height}cm / {userSpec.weight}kg
                  </strong>{" "}
                  (
                  {userSpec.fitPref === "SLIM"
                    ? "정핏"
                    : userSpec.fitPref === "OVER"
                      ? "오버핏"
                      : "세미오버"}
                  )
                </span>
              ) : (
                <span className="text-slate-400">체형 추천 꺼짐</span>
              )}
              <button
                onClick={() => setShowSpecEditor(!showSpecEditor)}
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-2.5 py-1 rounded-md font-semibold transition"
              >
                {showSpecEditor ? "닫기" : "내 체형 설정"}
              </button>
            </div>
          </div>
        </div>
      </header>

      {showSpecEditor && (
        <div className="bg-indigo-950 text-white border-b border-indigo-800">
          <div className="max-w-6xl mx-auto px-4 py-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-base text-indigo-200">
                  🎯 스마트 체형 사이즈 & 실측 비교 설정
                </h3>
                <p className="text-xs text-indigo-300 mt-0.5">
                  키/몸무게와 평소 입는 자켓 실측을 입력하면 모델별 핏 편차를
                  계산해 최적 사이즈를 자동 추천합니다.
                </p>
              </div>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={userSpec.isActive}
                  onChange={(e) =>
                    setUserSpec({ ...userSpec, isActive: e.target.checked })
                  }
                />
                <span>상품 카드에 추천 배지 표시</span>
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-3 text-xs">
              <div>
                <label className="block text-indigo-300 mb-1">키 (cm)</label>
                <input
                  type="number"
                  value={userSpec.height}
                  onChange={(e) =>
                    setUserSpec({ ...userSpec, height: Number(e.target.value) })
                  }
                  className="w-full bg-indigo-900/70 border border-indigo-700 rounded px-2.5 py-1.5 text-white font-bold"
                />
              </div>
              <div>
                <label className="block text-indigo-300 mb-1">
                  몸무게 (kg)
                </label>
                <input
                  type="number"
                  value={userSpec.weight}
                  onChange={(e) =>
                    setUserSpec({ ...userSpec, weight: Number(e.target.value) })
                  }
                  className="w-full bg-indigo-900/70 border border-indigo-700 rounded px-2.5 py-1.5 text-white font-bold"
                />
              </div>
              <div>
                <label className="block text-indigo-300 mb-1">선호 핏</label>
                <select
                  value={userSpec.fitPref}
                  onChange={(e) =>
                    setUserSpec({
                      ...userSpec,
                      fitPref: e.target.value as UserSpec["fitPref"],
                    })
                  }
                  className="w-full bg-indigo-900/70 border border-indigo-700 rounded px-2.5 py-1.5 text-white font-bold"
                >
                  <option value="SLIM">딱 맞는 정핏</option>
                  <option value="REGULAR">적당한 세미오버</option>
                  <option value="OVER">여유로운 오버핏</option>
                </select>
              </div>
              <div>
                <label className="block text-indigo-300 mb-1">
                  내 옷 가슴단면 (cm)
                </label>
                <input
                  type="number"
                  value={userSpec.myChest}
                  onChange={(e) =>
                    setUserSpec({
                      ...userSpec,
                      myChest: Number(e.target.value),
                    })
                  }
                  className="w-full bg-indigo-900/70 border border-indigo-700 rounded px-2.5 py-1.5 text-white font-bold"
                />
              </div>
              <div>
                <label className="block text-indigo-300 mb-1">
                  내 옷 총장 (cm)
                </label>
                <input
                  type="number"
                  value={userSpec.myLength}
                  onChange={(e) =>
                    setUserSpec({
                      ...userSpec,
                      myLength: Number(e.target.value),
                    })
                  }
                  className="w-full bg-indigo-900/70 border border-indigo-700 rounded px-2.5 py-1.5 text-white font-bold"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {showTaxCalc && (
        <div className="bg-amber-50 border-b border-amber-200">
          <div className="max-w-6xl mx-auto px-4 py-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-amber-950 text-sm">
                🧮 해외 직구 관부가세 포함 실제 체감가 시뮬레이터
              </h3>
              <button
                onClick={() => setShowTaxCalc(false)}
                className="text-xs text-amber-700 hover:underline"
              >
                닫기 ✕
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end text-xs">
              <div>
                <label className="block text-amber-900 font-semibold mb-1">
                  발송 국가 (면세 기준)
                </label>
                <select
                  value={calcCountry}
                  onChange={(e) =>
                    setCalcCountry(e.target.value as "US" | "OTHER")
                  }
                  className="w-full bg-white border border-amber-300 rounded-lg px-3 py-2 font-medium"
                >
                  <option value="US">미국 발송 ($200 이하 면세)</option>
                  <option value="OTHER">
                    유럽 · 영국 · 일본 ($150 이하 면세)
                  </option>
                </select>
              </div>
              <div>
                <label className="block text-amber-900 font-semibold mb-1">
                  해외 상품 가격 (USD)
                </label>
                <input
                  type="number"
                  value={calcPrice}
                  onChange={(e) => setCalcPrice(Number(e.target.value))}
                  className="w-full bg-white border border-amber-300 rounded-lg px-3 py-2 font-bold"
                />
              </div>
              <div>
                <label className="block text-amber-900 font-semibold mb-1">
                  현지 배송비 (USD)
                </label>
                <input
                  type="number"
                  value={calcShipping}
                  onChange={(e) => setCalcShipping(Number(e.target.value))}
                  className="w-full bg-white border border-amber-300 rounded-lg px-3 py-2 font-bold"
                />
              </div>
              <div className="bg-white border border-amber-300 rounded-lg p-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">최종 체감가:</span>
                  <span className="font-extrabold text-base text-emerald-700">
                    {standaloneCalcResult.totalKrw.toLocaleString()}원
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {standaloneCalcResult.isDutyFree
                    ? "✅ 관세 0원 (배대지 배송비 18,000원 포함)"
                    : `⚠️ 한도 초과 (관세 ${standaloneCalcResult.duty.toLocaleString()}원 + 부가세 ${standaloneCalcResult.vat.toLocaleString()}원 포함)`}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">
        {activeNav === "DASHBOARD" ? (
          <>
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 mb-6">
              <div className="flex flex-wrap gap-2 pb-4 border-b border-slate-100">
                {[
                  { id: "ALL", label: `전체 매물 (${worthDeals.length})` },
                  { id: "NEW", label: "✈️ 해외 직구 핫딜 (새제품)" },
                  { id: "USED", label: "♻️ 해외 중고" },
                  { id: "DUTY_FREE", label: "🎉 관부가세 0원 이하" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setCategoryTab(tab.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
                      categoryTab === tab.id
                        ? "bg-slate-900 text-white shadow-sm"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    모델명 또는 STY 품번 검색
                  </label>
                  <input
                    type="text"
                    placeholder="예: 레트로X, 신칠라, 23056, 85240..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    사이즈 필터
                  </label>
                  <select
                    value={sizeFilter}
                    onChange={(e) => setSizeFilter(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm bg-white"
                  >
                    <option value="ALL">전체 사이즈 보기</option>
                    {sizeOptions.map((s) => (
                      <option key={s} value={s}>
                        {s === "N/A"
                          ? "사이즈 미표기"
                          : SIZE_KR_LABEL[s]
                            ? `${s} (한국 ${SIZE_KR_LABEL[s]})`
                            : s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <span>최대 체감가 한도</span>
                    <span className="text-emerald-700 font-bold">
                      {maxPrice >= PRICE_SLIDER_MAX
                        ? "제한 없음"
                        : `${maxPrice.toLocaleString()}원 이하`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="100000"
                    max={PRICE_SLIDER_MAX}
                    step="10000"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(Number(e.target.value))}
                    className="w-full accent-emerald-600 mt-2"
                  />
                </div>
              </div>
            </div>

            {!dealsLoading && dealsSource === "mock" && (
              <div className="mb-4 text-xs bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-3.5 py-2.5">
                🧪 현재 실시간 수집 매물을 준비 중입니다. 아래는 화면 구성을
                보여 드리기 위한 <strong>예시 매물</strong>이며 실제 판매 중인
                상품이 아닙니다.
              </div>
            )}

            {filteredDeals.length === 0 && (
              <div className="mb-10 text-center text-sm text-slate-500 bg-white border border-dashed border-slate-300 rounded-2xl py-12">
                조건에 맞는 매물이 없습니다. 필터를 조금 넓혀 보세요.
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-10">
              {filteredDeals.map((item) => {
                const krSize =
                  item.modelInfo?.measurements[item.size]?.kr ||
                  SIZE_KR_LABEL[item.size];
                const hasMeasurements = Boolean(
                  item.modelInfo?.measurements[item.size],
                );
                return (
                  <div
                    key={item.id}
                    className={`group bg-white rounded-2xl border p-4 flex flex-col justify-between transition hover:shadow-lg ${
                      item.isSizeMatch
                        ? "border-indigo-400 ring-2 ring-indigo-500/20"
                        : "border-slate-200"
                    }`}
                  >
                    <div>
                      <DealProductImage
                        key={item.imageUrl || item.styCode}
                        deal={item}
                        modelInfo={item.modelInfo}
                        discountRate={
                          item.condition === "NEW" ? item.calc.discountRate : 0
                        }
                      />
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-bold text-slate-600">
                          {item.platform}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {item.postedAt}
                        </span>
                      </div>
                      <div className="mb-2">
                        <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-bold">
                          <span>STY {item.styCode}</span>
                          <span>·</span>
                          <span>
                            {item.modelInfo?.name || item.modelNameKr}
                          </span>
                        </div>
                        <h3 className="font-bold text-slate-900 text-sm mt-0.5 line-clamp-2 leading-snug">
                          {item.title}
                        </h3>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 my-3">
                        <span className="bg-slate-100 text-slate-800 text-xs font-bold px-2.5 py-1 rounded-lg">
                          {item.size === "N/A"
                            ? "사이즈 확인 필요"
                            : `사이즈: ${item.size}`}
                          {krSize ? ` (한국 ${krSize})` : ""}
                        </span>
                        {item.isSizeMatch && (
                          <span className="bg-indigo-600 text-white text-[11px] font-bold px-2 py-1 rounded-lg">
                            ✨ 내 체형 추천!
                          </span>
                        )}
                        {hasMeasurements && (
                          <button
                            onClick={() => setSimModalDeal(item)}
                            className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold underline ml-auto"
                          >
                            실측 시뮬레이션
                          </button>
                        )}
                      </div>

                      <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 mb-3">
                        <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                          <span>
                            {item.modelInfo
                              ? `${item.condition === "USED" ? "새 제품 " : ""}국내 정가 ${item.modelInfo.domesticPrice.toLocaleString()}원`
                              : "국내 정가 정보 없음"}
                          </span>
                          <span
                            className={`font-bold px-1.5 py-0.5 rounded ${
                              item.calc.isDutyFree
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {item.calc.badgeText}
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between mt-1">
                          <div>
                            <span className="text-xs text-slate-500 block">
                              최종 체감가
                            </span>
                            <span className="text-xl font-black text-slate-900">
                              {item.calc.totalKrw.toLocaleString()}원
                            </span>
                          </div>
                          {/* 중고는 새 제품 정가와 비교하면 과장되므로 절약액 표시 안 함 */}
                          {item.condition === "NEW" &&
                            item.calc.savedKrw > 0 && (
                              <span className="text-xs font-extrabold text-rose-600 bg-rose-50 px-2 py-1 rounded-lg">
                                약 {Math.round(item.calc.savedKrw / 10000)}만 원
                                절약
                              </span>
                            )}
                        </div>
                        {item.originCountry !== "KR" &&
                          item.priceForeign !== undefined && (
                            <div className="text-[11px] text-slate-400 mt-1">
                              현지판매가 ${item.priceForeign.toFixed(2)}
                              {item.localShipping
                                ? ` + 현지배송 $${item.localShipping.toFixed(2)}`
                                : ""}{" "}
                              · 배대지 배송비 포함
                            </div>
                          )}
                      </div>
                    </div>

                    <div
                      className={`grid ${PROXY_ORDERS_ENABLED ? "grid-cols-2" : "grid-cols-1"} gap-2 pt-1`}
                    >
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-center bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold py-2.5 rounded-xl transition"
                      >
                        최저가 직구 이동 ↗
                      </a>
                      {PROXY_ORDERS_ENABLED && (
                        <button
                          onClick={() => setProxyModalDeal(item)}
                          className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-2.5 rounded-xl transition"
                        >
                          구매대행 신청
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {PRICE_ALERTS_ENABLED && (
              <section className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-2xl p-6 shadow-md">
                <div className="max-w-3xl">
                  <span className="text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-1 rounded-full">
                    🔔 실시간 텔레그램 / 카톡 급매물 알리미
                  </span>
                  <h2 className="text-xl font-extrabold mt-2">
                    원하는 모델·사이즈가 목표가 이하로 뜨면 즉시 알려드립니다
                  </h2>
                  <form
                    onSubmit={handleAlertSubmit}
                    className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 mt-4 text-xs"
                  >
                    <select
                      value={alertModel}
                      onChange={(e) => setAlertModel(e.target.value)}
                      className="bg-slate-800 border border-slate-600 rounded-xl px-3 py-2.5 text-white"
                    >
                      <option>클래식 레트로-X (23056)</option>
                      <option>신칠라 스냅-티 (25450)</option>
                      <option>토렌트쉘 3L 자켓 (85240)</option>
                      <option>다운 스웨터 자켓 (84674)</option>
                    </select>
                    <select
                      value={alertSize}
                      onChange={(e) => setAlertSize(e.target.value)}
                      className="bg-slate-800 border border-slate-600 rounded-xl px-3 py-2.5 text-white"
                    >
                      <option value="S">S (한국 95~100)</option>
                      <option value="M">M (한국 100~105)</option>
                      <option value="L">L (한국 105~110)</option>
                      <option value="XL">XL (한국 110+)</option>
                    </select>
                    <input
                      type="number"
                      placeholder="목표 상한가 (원)"
                      value={alertTargetPrice}
                      onChange={(e) => setAlertTargetPrice(e.target.value)}
                      className="bg-slate-800 border border-slate-600 rounded-xl px-3 py-2.5 text-white"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="텔레그램 ID 또는 이메일"
                        value={alertContact}
                        onChange={(e) => setAlertContact(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-600 rounded-xl px-3 py-2.5 text-white"
                      />
                      <button
                        type="submit"
                        className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold px-4 rounded-xl whitespace-nowrap transition"
                      >
                        등록
                      </button>
                    </div>
                  </form>
                  {alertSavedMsg && (
                    <p className="text-xs text-emerald-300 font-bold mt-2.5">
                      {alertSavedMsg}
                    </p>
                  )}
                </div>
              </section>
            )}
          </>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-8">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">
                📏 사이즈 · 정품 STY 가이드
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                파타고니아 코리아 공식몰 정보 기준 (확인일 {PRICE_CHECKED_AT}).
                모든 모델은 남성용입니다.
              </p>
            </div>

            {/* 1. 가슴둘레로 공식 사이즈 찾기 */}
            <section className="grid md:grid-cols-2 gap-6">
              <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-5">
                <h3 className="font-extrabold text-emerald-900">
                  ① 내 공식 사이즈 찾기
                </h3>
                <p className="text-xs text-emerald-800 mt-1">
                  옷이 아니라 <strong>몸의 가슴둘레</strong>(겨드랑이 아래 가장
                  넓은 곳을 한 바퀴)를 재서 넣어 주세요.
                </p>
                <div className="flex items-center gap-2 mt-4">
                  <input
                    type="number"
                    inputMode="numeric"
                    min={60}
                    max={170}
                    value={guideChest || ""}
                    onChange={(e) => setGuideChest(Number(e.target.value))}
                    placeholder="예: 100"
                    className="w-28 border border-emerald-200 rounded-lg px-3 py-2 text-sm font-bold"
                  />
                  <span className="text-sm text-emerald-900">cm</span>
                </div>
                {guideSize && (
                  <div className="mt-4 bg-white rounded-xl p-4 border border-emerald-200">
                    <div className="text-xs text-slate-500">
                      공식 사이즈표 기준
                    </div>
                    <div className="text-2xl font-extrabold text-emerald-700">
                      {guideSize}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      레귤러 핏 모델 기준입니다. 슬림 핏(R1 에어)은 몸에 붙게
                      나오니 경계값이면 한 치수 크게 고려하세요. 가슴둘레가 두
                      사이즈 사이라면 작은 쪽은 몸에 맞게, 큰 쪽은 여유 있게
                      입혀집니다.
                    </p>
                    {["XS", "S", "M", "L", "XL", "XXL"].includes(guideSize) && (
                      <button
                        onClick={() => {
                          setSizeFilter(guideSize);
                          setActiveNav("DASHBOARD");
                        }}
                        className="mt-3 text-xs font-bold bg-emerald-600 text-white px-3 py-2 rounded-lg hover:bg-emerald-700"
                      >
                        {guideSize} 매물만 보기 →
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* 2. 공식 신체 사이즈표 */}
              <div>
                <h3 className="font-extrabold text-slate-900">
                  ② 공식 남성 사이즈표 (몸 치수, cm)
                </h3>
                <table className="w-full text-xs text-left border-collapse mt-3">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700">
                      <th className="p-2">사이즈</th>
                      <th className="p-2">가슴둘레</th>
                      <th className="p-2">엉덩이둘레</th>
                      <th className="p-2">팔길이*</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {OFFICIAL_MENS_BODY_CHART.map((r) => (
                      <tr
                        key={r.size}
                        className={
                          r.size === guideSize ? "bg-emerald-50 font-bold" : ""
                        }
                      >
                        <td className="p-2 font-bold">{r.size}</td>
                        <td className="p-2">{r.chest}</td>
                        <td className="p-2">{r.hip}</td>
                        <td className="p-2">{r.sleeve}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="text-[11px] text-slate-400 mt-2">
                  * 팔길이는 목 뒤 중심점부터 손목까지. 출처: 파타고니아 코리아
                  공식몰 상품 페이지 사이즈 가이드.
                </p>
              </div>
            </section>

            {/* 3. 모델별 품번·핏·정가 */}
            <section>
              <h3 className="font-extrabold text-slate-900">
                ③ 모델별 정품 품번 · 공식 핏 · 국내 정가
              </h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-3">
                {Object.entries(MODEL_FIT_DB).map(([sty, info]) => {
                  const cur = info.currentSty || sty;
                  const count = worthDeals.filter(
                    (d) => d.styCode === sty,
                  ).length;
                  return (
                    <div
                      key={sty}
                      className="border border-slate-200 rounded-xl p-4 flex flex-col gap-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-extrabold text-slate-900">
                          {info.name}
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${
                            info.officialFit === "Slim"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {info.fitType}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600">
                        품번{" "}
                        <strong className="text-emerald-700">STY {cur}</strong>
                        {cur !== sty && (
                          <span className="text-slate-400">
                            {" "}
                            · 이전 세대 {sty}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-600">
                        국내 정가{" "}
                        <strong>{info.domesticPrice.toLocaleString()}원</strong>
                      </div>
                      <div className="flex gap-2 mt-auto pt-2">
                        <button
                          onClick={() => {
                            setSearchQuery(sty);
                            setSizeFilter("ALL");
                            setActiveNav("DASHBOARD");
                          }}
                          disabled={count === 0}
                          className="flex-1 text-xs font-bold bg-slate-900 text-white px-3 py-2 rounded-lg disabled:bg-slate-200 disabled:text-slate-400"
                        >
                          {count > 0
                            ? `해외 매물 ${count}건 보기`
                            : "지금 매물 없음"}
                        </button>
                        {info.officialUrl && (
                          <a
                            href={info.officialUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-bold border border-slate-300 px-3 py-2 rounded-lg hover:bg-slate-50"
                          >
                            공식몰
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 4. 정품·모델 확인법 */}
            <section className="bg-slate-50 rounded-2xl p-5 border border-slate-200">
              <h3 className="font-extrabold text-slate-900">
                ④ 해외 매물 살 때 품번 확인법
              </h3>
              <ul className="text-xs text-slate-700 mt-3 space-y-2 list-disc pl-4">
                <li>
                  옷 안쪽 케어라벨에 <strong>STY 다섯 자리 품번</strong>이
                  있습니다. 위 표의 품번(현재 또는 이전 세대)과 같은지
                  판매자에게 라벨 사진을 요청해 확인하세요.
                </li>
                <li>
                  품번 뒤 시즌 표기(예: FA24 = 2024 가을, SP26 = 2026 봄)로 출시
                  시기를 알 수 있습니다. 같은 이름이라도 오래된 세대는
                  디자인·핏이 다를 수 있습니다.
                </li>
                <li>
                  제목에 Women&apos;s, Kids, Vest, Hoody 등이 붙으면 다른
                  제품입니다. 트레일딜은 이런 매물을 자동으로 걸러 내지만, 구매
                  전 상세 페이지를 한 번 더 확인하세요.
                </li>
                <li>
                  사이즈가 &quot;확인 필요&quot;로 표시된 매물은 제목에 사이즈가
                  없거나 여러 개라서, 판매자 사진의 사이즈 라벨을 꼭 확인하세요.
                </li>
              </ul>
            </section>
          </div>
        )}
      </main>

      {simModalDeal && (
        <div
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
          onClick={() => setSimModalDeal(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-base">
                📐 실측 치수 비교 (비공식 참고치)
              </h3>
              <button
                onClick={() => setSimModalDeal(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>
            {(() => {
              const m = simModalDeal.modelInfo?.measurements[
                simModalDeal.size
              ] || { chest: 57, length: 68 };
              const diffChest = m.chest - userSpec.myChest;
              const diffLength = m.length - userSpec.myLength;
              return (
                <div className="mt-4 space-y-4 text-xs">
                  <div className="flex items-center gap-3 bg-indigo-50 p-3 rounded-xl border border-indigo-100">
                    <img
                      src={
                        simModalDeal.imageUrl ||
                        simModalDeal.modelInfo?.defaultImage ||
                        GLOBAL_FALLBACK_IMG
                      }
                      alt={simModalDeal.title}
                      className="w-14 h-14 rounded-lg object-cover border border-indigo-200"
                    />
                    <div>
                      <div className="font-bold text-indigo-950 text-sm">
                        {simModalDeal.modelInfo?.name} ({simModalDeal.size})
                      </div>
                      <div className="text-indigo-700 mt-0.5">
                        내 자켓(가슴 {userSpec.myChest}cm / 총장{" "}
                        {userSpec.myLength}cm) 비교
                      </div>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between font-bold mb-1">
                        <span>가슴단면: {m.chest}cm</span>
                        <span
                          className={
                            diffChest >= 0
                              ? "text-emerald-600"
                              : "text-rose-600"
                          }
                        >
                          {diffChest >= 0
                            ? `+${diffChest}cm 여유`
                            : `${diffChest}cm 슬림`}
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
                        <div
                          className="bg-emerald-500 h-full"
                          style={{
                            width: `${Math.min(100, (m.chest / 75) * 100)}%`,
                          }}
                        ></div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between font-bold mb-1">
                        <span>총장 기장: {m.length}cm</span>
                        <span
                          className={
                            diffLength >= 0
                              ? "text-emerald-600"
                              : "text-rose-600"
                          }
                        >
                          {diffLength >= 0
                            ? `+${diffLength}cm 더 긺`
                            : `${diffLength}cm 짧음`}
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
                        <div
                          className="bg-indigo-500 h-full"
                          style={{
                            width: `${Math.min(100, (m.length / 85) * 100)}%`,
                          }}
                        ></div>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => setSimModalDeal(null)}
                    className="w-full bg-slate-900 text-white font-bold py-2.5 rounded-xl mt-2"
                  >
                    확인 완료
                  </button>
                </div>
              );
            })()}
          </div>
        </div>
      )}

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

      <footer className="bg-slate-900 text-slate-400 text-[11px] py-6 px-4 mt-12">
        <div className="max-w-6xl mx-auto space-y-2">
          <p className="text-slate-300 font-semibold">
            TrailDeal — 독립 아웃도어 가격 비교 및 메타 검색 플랫폼
          </p>
          {PROXY_ORDERS_ENABLED && (
            <p>
              <Link href="/privacy" className="underline hover:text-slate-200">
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
