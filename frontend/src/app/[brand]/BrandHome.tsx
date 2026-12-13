"use client";
import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { sizeForChest, mmToUsMen, shoeSizeLabel, usMenToMm } from "@/data/models";
import { getBrand } from "@/data/brands";
import type { DealItem } from "@/data/mockDeals";
import { fetchDeals, DealsSource } from "@/data/deals";
import {
  calculateLandedCost,
  recommendSizeForModel,
  UserSpec,
  LandedCostResult,
} from "@/utils/calculators";
import DealProductImage from "@/components/DealProductImage";
import ProxyOrderModal from "@/components/ProxyOrderModal";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { useFx } from "@/hooks/useFx";
import { isRecommended, isTrustedSeller, formatCount, REC_CRITERIA_TEXT } from "@/utils/recommend";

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

const FIT_LABEL: Record<string, string> = {
  Slim: "슬림 핏",
  Regular: "레귤러 핏",
  Relaxed: "릴랙스 핏",
};

type View = "DEALS" | "SIZE";
const NAV: { id: View; label: string }[] = [
  { id: "DEALS", label: "매물 보기" },
  { id: "SIZE", label: "사이즈 가이드" },
];

/**
 * Buyee 메루카리 검색 링크. 제휴(Indoleads) 승인 전이라 일반 링크.
 * 승인되면 Indoleads 딥링크 형식으로 감싸고 rel 의 nofollow 는 sponsored 로 바꾼다.
 */
const buyeeSearchUrl = (q: string) =>
  `https://buyee.jp/mercari/search?keyword=${encodeURIComponent(q)}`;

const won = (n: number) => `${n.toLocaleString()}원`;

/** 브랜드 페이지 (/<slug>): 매물 보기 · 사이즈 가이드 */
export default function BrandHome({ slug }: { slug: string }) {
  // 라우트(generateStaticParams, dynamicParams=false)가 있는 브랜드만 넘긴다
  const brand = getBrand(slug)!;
  const [view, setView] = useState<View>("DEALS");
  const [categoryTab, setCategoryTab] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [sizeFilter, setSizeFilter] = useState("ALL");
  const [maxPrice, setMaxPrice] = useState(PRICE_SLIDER_MAX);

  const fx = useFx();
  const exchangeRate = fx.rate;

  // DB 매물. 불러오는 동안은 빈 목록 + "불러오는 중" (예시 매물을 먼저 보여 주면 가짜 상품이 잠깐 보인다)
  const [deals, setDeals] = useState<DealItem[]>([]);
  const [dealsSource, setDealsSource] = useState<DealsSource>("mock");
  const [dealsLoading, setDealsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetchDeals(brand);
        if (cancelled) return;
        if (res.error)
          console.warn(
            "[TrailDeal] deals 조회 실패, 샘플 데이터 사용:",
            res.error,
          );
        // 실시간 매물을 못 받으면 예시 매물 대신 안내만 보여 준다
        setDeals(res.source === "db" ? res.deals : []);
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
  }, [brand]);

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

  const isShoe = brand.sizing === "shoe";
  const jpModels = Object.entries(brand.models).filter(([, m]) => m.jpQuery);
  const mySize = isShoe
    ? mmToUsMen(userSpec.shoeMm ?? 0)
    : sizeForChest(brand.sizeChart, userSpec.bodyChest);
  const krLabel = brand.sizeKrLabels ?? SIZE_KR_LABEL;
  /** 바지 허리 "W32" → "허리 32인치 (83.8cm)" */
  const waistText = (size: string) => {
    const us = Number(size.slice(1));
    const cm = brand.waistChart?.find((w) => w.us === us)?.cm;
    return `허리 ${us}인치${cm ? ` (${cm}cm)` : ""}`;
  };
  /** 매물 사이즈 표시: 의류 "M (100)", 바지 "허리 32인치 (83.8cm)", 신발 "US 10 (280)" */
  const sizeText = (size: string) =>
    size === "N/A"
      ? "사이즈 확인 필요"
      : isShoe
        ? shoeSizeLabel(size)
        : /^W\d{2}$/.test(size)
          ? waistText(size)
          : `${size}${krLabel[size] ? ` (${krLabel[size]})` : ""}`;

  const [proxyModalDeal, setProxyModalDeal] = useState<
    (DealItem & { calc: LandedCostResult }) | null
  >(null);

  // 계산을 붙이고, 국내 정가보다 비싸게 사게 되는 매물은 처음부터 뺀다 (정가를 모르는 모델은 그대로 둠)
  const worthDeals = useMemo(() => {
    return deals
      .map((deal) => {
        const calc = calculateLandedCost(deal, exchangeRate);
        const modelInfo = brand.models[deal.styCode];
        const recSize = userSpec.isActive
          ? recommendSizeForModel(userSpec, deal.styCode)
          : null;
        return {
          ...deal,
          calc,
          modelInfo,
          // 신발은 발볼 표기("10 2E")를 빼고 비교
          isSizeMatch: Boolean(recSize && deal.size.split(" ")[0] === recSize),
          isRec: isRecommended({
            condition: deal.condition,
            totalKrw: calc.totalKrw,
            domesticPrice: modelInfo?.domesticPrice,
            sellerFeedbackPct: deal.sellerFeedbackPct,
            sellerFeedbackScore: deal.sellerFeedbackScore,
          }),
        };
      })
      .filter(
        (item) =>
          !item.modelInfo || item.calc.totalKrw <= item.modelInfo.domesticPrice,
      );
  }, [deals, exchangeRate, userSpec, brand]);

  const counts = useMemo(
    () => ({
      ALL: worthDeals.length,
      NEW: worthDeals.filter((d) => d.condition === "NEW").length,
      USED: worthDeals.filter((d) => d.condition === "USED").length,
      DUTY_FREE: worthDeals.filter((d) => d.calc.isDutyFree).length,
      REC: worthDeals.filter((d) => d.isRec).length,
    }),
    [worthDeals],
  );

  const filteredDeals = useMemo(() => {
    return worthDeals.filter((item) => {
      if (categoryTab === "NEW" && item.condition !== "NEW") return false;
      if (categoryTab === "USED" && item.condition !== "USED") return false;
      if (categoryTab === "DUTY_FREE" && !item.calc.isDutyFree) return false;
      if (categoryTab === "REC" && !item.isRec) return false;
      if (
        sizeFilter !== "ALL" &&
        item.size !== sizeFilter &&
        !(isShoe && item.size.split(" ")[0] === sizeFilter)
      )
        return false;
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
          item.styCode.toLowerCase().includes(q) ||
          Boolean(item.modelInfo?.currentSty?.toLowerCase().includes(q));
        if (!matchTitle && !matchModel && !matchSty) return false;
      }
      return true;
    });
  }, [worthDeals, categoryTab, searchQuery, sizeFilter, maxPrice, isShoe]);

  const sizeOptions = useMemo(() => {
    const order = ["XS", "S", "M", "L", "XL", "XXL"];
    // 신발은 발볼 구분 없이 숫자 사이즈로 묶는다
    const found = Array.from(
      new Set(worthDeals.map((d) => (isShoe ? d.size.split(" ")[0] : d.size))),
    );
    if (isShoe)
      return found.sort(
        (a, b) => (Number(a) || 99) - (Number(b) || 99) || a.localeCompare(b),
      );
    return found.sort((a, b) => {
      const ia = order.indexOf(a),
        ib = order.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
    });
  }, [worthDeals, isShoe]);

  // 매물 카드의 "구매 전 확인 팁" → 사이즈 가이드 탭의 정품 확인 섹션
  const goAuthGuide = () => {
    setView("SIZE");
    requestAnimationFrame(() =>
      document
        .getElementById("authenticity")
        ?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };

  const goDeals = (opts: { search?: string; size?: string }) => {
    if (opts.search !== undefined) setSearchQuery(opts.search);
    if (opts.size !== undefined) setSizeFilter(opts.size);
    setCategoryTab("ALL");
    setView("DEALS");
    window.scrollTo({ top: 0 });
  };

  // 모델별 품번·핏·국내 정가 (매물 탭 아래와 사이즈 가이드에서 같이 쓴다).
  // 브랜드 설정값이라 서버에서 그린 첫 HTML에도 들어간다 (검색엔진이 매물 없이도 읽을 수 있는 내용)
  const modelRows = (
    <>
    {Object.entries(brand.models).map(([sty, info]) => {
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
            {brand.codeLabel} {cur}
            {cur !== sty && !isShoe && (
              <span className="block text-xs text-stone-400">
                이전 세대 {sty}
              </span>
            )}
          </div>
          <div className="text-stone-600">
            {isShoe
              ? info.fitType
              : (FIT_LABEL[info.officialFit ?? ""] ?? "핏 표기 없음")}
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
              {dealsLoading
                ? "매물 확인 중"
                : count > 0
                  ? `매물 ${count}건`
                  : "매물 없음"}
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
    </>
  );

  const inputCls =
    "w-full h-10 border border-stone-300 rounded-md px-3 text-sm bg-white focus:outline-none focus:border-stone-900";
  const labelCls = "block text-xs text-stone-500 mb-1.5";

  return (
    <div className="min-h-screen flex flex-col bg-white text-stone-900">
      <SiteHeader activeBrand={brand.slug} fx={fx} />

      {/* 브랜드 안 보기 전환 */}
      <div className="border-b border-stone-200">
        <nav
          aria-label={`${brand.nameKr} 메뉴`}
          className="max-w-6xl mx-auto px-4 flex gap-6 text-sm"
        >
          {NAV.map((n) => (
            <button
              key={n.id}
              onClick={() => setView(n.id)}
              className={`py-3 -mb-px border-b-2 transition ${
                view === n.id
                  ? "border-stone-900 text-stone-900 font-semibold"
                  : "border-transparent text-stone-500 hover:text-stone-900"
              }`}
            >
              {n.label}
            </button>
          ))}
        </nav>
      </div>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8">
        {view === "DEALS" && (
          <>
            <section className="mb-8">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                {brand.nameKr} 해외직구 최종가 비교
              </h1>
              <p className="text-stone-500 mt-2 text-sm sm:text-base">
                관부가세와 배송비까지 더한 최종 가격으로, 국내 정가보다 싼
                매물만 모았습니다. 가격은 미국 배대지로 받는 기준입니다{" "}
                <Link
                  href="/forwarder"
                  className="underline underline-offset-4 hover:text-stone-900"
                >
                  (계산 방법)
                </Link>
              </p>
            </section>

            {/* 필터 */}
            <section className="mb-6">
              <div className="flex gap-6 border-b border-stone-200 text-sm overflow-x-auto">
                {[
                  ...(counts.REC > 0 ? [{ id: "REC", label: "★ 추천" }] : []),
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
                    placeholder={brand.searchPlaceholder}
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
                          : isShoe
                            ? shoeSizeLabel(s)
                            : /^W\d{2}$/.test(s)
                              ? waistText(s)
                              : krLabel[s]
                                ? `${s} (${krLabel[s]})`
                                : s}
                      </option>
                    ))}
                  </select>
                </div>
                {isShoe ? (
                  <div>
                    <label className={labelCls}>
                      내 국내 사이즈 (mm)
                      {mySize && (
                        <span className="text-stone-900 font-semibold">
                          {" "}
                          → US {mySize}
                        </span>
                      )}
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      step={5}
                      placeholder="예: 270"
                      value={userSpec.shoeMm || ""}
                      onChange={(e) =>
                        setUserSpec({
                          ...userSpec,
                          shoeMm: Number(e.target.value),
                        })
                      }
                      className={inputCls}
                    />
                  </div>
                ) : (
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
                )}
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
                지금은 최근 6시간 안에 확인된 매물이 없거나 매물을 불러오지
                못했습니다. 잠시 후 다시 확인해 주세요.
              </div>
            )}

            {!dealsLoading &&
              dealsSource === "db" &&
              brand.dealSourceNote === "ebay-ag" && (
                <div className="mb-6 text-sm bg-emerald-50 border border-emerald-200 rounded-md px-4 py-3 text-stone-700 leading-relaxed">
                  모든 매물은 <strong>eBay 정품 보증</strong> 대상입니다. 독립
                  감정 업체가 실물을 검수한 뒤 발송하며, 감정을 통과하지 못하면
                  환불됩니다. 판매자는 개인이며 {brand.nameKr} 공인 판매처는
                  아닙니다.{" "}
                  <button
                    onClick={goAuthGuide}
                    className="underline underline-offset-4 font-semibold"
                  >
                    정품 보증과 배대지 이용 시 주의점
                  </button>
                </div>
              )}

            {!dealsLoading && dealsSource === "db" && brand.dealSourceNote !== "ebay-ag" && (
              <div className="mb-6 text-sm bg-amber-50 border border-amber-200 rounded-md px-4 py-3 text-stone-700 leading-relaxed">
                모든 매물은 <strong>eBay 개인 판매자</strong> 상품입니다.{" "}
                {brand.nameKr} 공인 판매처가 아니며 정품을 보증하지 않습니다.
                {brand.dealNoteExtra ? ` ${brand.dealNoteExtra}` : ""}
                배송대행지를 거치면 eBay 환불 보장에서 제외될 수 있으니{" "}
                <button
                  onClick={goAuthGuide}
                  className="underline underline-offset-4 font-semibold"
                >
                  구매 전 정품 확인 방법
                </button>
                을 꼭 확인하세요.
              </div>
            )}

            {jpModels.length > 0 && (
              <details className="mb-6 text-sm border border-stone-200 rounded-md px-4 py-3 text-stone-600 leading-relaxed">
                <summary className="cursor-pointer font-semibold text-stone-900">
                  일본 중고 시세도 보기 (Buyee · 메루카리)
                </summary>
                <p className="mt-2">
                  일본 중고 매물이 더 쌀 때가 있습니다. 모델을 누르면 일본
                  구매대행 서비스 Buyee의 메루카리 검색 결과가 열립니다. 이
                  사이트의 가격 비교에는 포함되지 않으며, Buyee 수수료·일본 내
                  배송비·국제배송비가 따로 들고 일본 발송은 $150까지 면세입니다.
                  개인 판매자 상품이라 정품 보증이 없습니다.
                </p>
                <div className="flex flex-wrap gap-2 mt-3">
                  {jpModels.map(([key, m]) => (
                    <a
                      key={key}
                      href={buyeeSearchUrl(m.jpQuery!)}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="px-2.5 py-1 border border-stone-300 rounded-md text-xs hover:border-stone-900 hover:text-stone-900"
                    >
                      {m.name} ↗
                    </a>
                  ))}
                </div>
              </details>
            )}

            {brand.officialStores && brand.officialStores.length > 0 && (
              <div className="mb-6 text-sm border border-stone-200 rounded-md px-4 py-3 text-stone-600 leading-relaxed space-y-1">
                {brand.officialStores.map((st) => (
                  <p key={st.url}>
                    <span className="font-semibold text-stone-900">
                      공식 판매처도 확인해 보세요 ·{" "}
                    </span>
                    <a
                      href={st.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline underline-offset-4 text-stone-900"
                    >
                      {st.name} ↗
                    </a>{" "}
                    {st.note}{" "}
                    <span className="text-stone-400">(제휴 링크 아님)</span>
                  </p>
                ))}
              </div>
            )}

            {dealsLoading && deals.length === 0 && (
              <div className="text-center text-sm text-stone-500 border border-dashed border-stone-300 rounded-md py-16">
                매물을 불러오는 중입니다…
              </div>
            )}

            {!dealsLoading && dealsSource === "db" && filteredDeals.length === 0 && (
              <div className="text-center text-sm text-stone-500 border border-dashed border-stone-300 rounded-md py-16">
                조건에 맞는 매물이 없습니다. 필터를 넓혀 보세요.
              </div>
            )}

            {counts.REC > 0 && (
              <p className="text-xs text-stone-500 mb-4">
                <span className="inline-block bg-amber-400 text-stone-900 font-semibold rounded px-1.5 py-0.5 mr-1.5">
                  ★ 추천
                </span>
                {REC_CRITERIA_TEXT}입니다. 판매자 평판이 좋아도 정품을 보증하지는
                않으니 구매 전 확인 팁을 함께 보세요.
              </p>
            )}

            {/* 매물 카드 */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8">
              {filteredDeals.map((item) => (
                <article key={item.id} className="group flex flex-col">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block relative"
                  >
                    {item.isRec && (
                      <span
                        title={REC_CRITERIA_TEXT}
                        className="absolute top-2 left-2 z-10 bg-amber-400 text-stone-900 text-xs font-bold rounded px-1.5 py-0.5 shadow-sm"
                      >
                        ★ 추천
                      </span>
                    )}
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
                        {sizeText(item.size)}
                      </span>
                      {item.isSizeMatch && (
                        <span className="bg-emerald-900 text-white rounded px-1.5 py-0.5">
                          내 사이즈
                        </span>
                      )}
                    </div>
                    {item.platform.includes("정품감정") ? (
                      <button
                        onClick={goAuthGuide}
                        className="mt-1.5 self-start text-[11px] text-emerald-800 hover:underline"
                      >
                        ✓ eBay 정품 감정 후 발송 ⓘ
                      </button>
                    ) : (
                      item.platform.startsWith("eBay") && (
                        <button
                          onClick={goAuthGuide}
                          className="mt-1.5 self-start text-[11px] text-amber-800 hover:underline"
                        >
                          개인 판매자 · 구매 전 확인 팁 ⓘ
                        </button>
                      )
                    )}

                    {item.sellerFeedbackPct !== undefined &&
                      item.sellerFeedbackScore !== undefined && (
                        <div
                          className={`mt-1 text-[11px] ${
                            isTrustedSeller(item.sellerFeedbackPct, item.sellerFeedbackScore)
                              ? "text-stone-700"
                              : "text-stone-400"
                          }`}
                        >
                          판매자 긍정 평가 {item.sellerFeedbackPct}% · 평가{" "}
                          {formatCount(item.sellerFeedbackScore)}건
                        </div>
                      )}

                    <div className="mt-3">
                      <div className="text-lg font-bold">
                        {won(item.calc.totalKrw)}
                      </div>
                      <div className="text-xs text-stone-500 mt-0.5">
                        {item.calc.isDutyFree
                          ? "관부가세 없음"
                          : `관부가세 ${won(item.calc.duty + item.calc.vat)} 포함`}
                        {item.originCountry === "KR" ? (
                          " · 택배비 포함"
                        ) : (
                          <>
                            {" · "}
                            <Link
                              href="/forwarder"
                              className="underline decoration-dotted underline-offset-2 hover:text-stone-900"
                            >
                              배대지 배송비 포함
                            </Link>
                          </>
                        )}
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
                              ? ` + 미국 내 배송 $${item.localShipping.toFixed(2)}`
                              : " · 미국 내 배송 무료"}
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

            <section className="mt-16">
              <h2 className="font-semibold">
                {brand.nameKr} 모델별 국내 정가
              </h2>
              <p className="text-sm text-stone-500 mt-1">
                {brand.officialStoreKr} 정가({brand.priceCheckedAt} 확인)와
                비교해 더 싼 해외 매물만 위에 보여 드립니다.
              </p>
              <div className="mt-4 border-t border-stone-200">{modelRows}</div>
            </section>
          </>
        )}

        {view === "SIZE" && (
          <div className="space-y-12">
            <section>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                사이즈 가이드
              </h1>
              <p className="text-stone-500 mt-2 text-sm">
                {brand.officialStoreKr} 정보 기준 ({brand.priceCheckedAt} 확인).
                모두 남성용입니다.
              </p>
            </section>

            {isShoe ? (
              <section className="grid md:grid-cols-2 gap-10">
                <div>
                  <h2 className="font-semibold">내 사이즈 찾기</h2>
                  <p className="text-sm text-stone-500 mt-1">
                    국내에서 신는 운동화 사이즈(mm)를 넣으면 미국 남성 사이즈로
                    바꿔 드립니다. 뉴발란스 기준이 가장 정확합니다.
                  </p>
                  <div className="flex items-center gap-2 mt-4 max-w-xs">
                    <input
                      type="number"
                      inputMode="numeric"
                      step={5}
                      placeholder="예: 270"
                      value={userSpec.shoeMm || ""}
                      onChange={(e) =>
                        setUserSpec({
                          ...userSpec,
                          shoeMm: Number(e.target.value),
                        })
                      }
                      className={inputCls}
                    />
                    <span className="text-sm text-stone-500">mm</span>
                  </div>
                  {mySize && (
                    <div className="mt-6 border-t border-stone-200 pt-5">
                      <div className="text-xs text-stone-500">미국 남성 사이즈</div>
                      <div className="text-4xl font-bold mt-1">US {mySize}</div>
                      <p className="text-xs text-stone-500 mt-2 leading-relaxed">
                        {brand.sizeAdvice}
                      </p>
                      <button
                        onClick={() => goDeals({ size: mySize })}
                        className="mt-4 h-10 px-4 text-sm bg-stone-900 text-white rounded-md hover:bg-stone-700"
                      >
                        US {mySize} 매물 보기
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <h2 className="font-semibold">남성 사이즈 변환표</h2>
                  <table className="w-full text-sm mt-4">
                    <thead>
                      <tr className="text-left text-xs text-stone-500 border-b border-stone-200">
                        <th className="py-2 font-normal">US 남성</th>
                        <th className="py-2 font-normal">국내 (mm)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Array.from({ length: 15 }, (_, i) => 6.5 + i * 0.5).map(
                        (us) => (
                          <tr
                            key={us}
                            className={`border-b border-stone-100 ${
                              `${us}` === mySize ? "bg-stone-100 font-semibold" : ""
                            }`}
                          >
                            <td className="py-1.5 pl-1">{us}</td>
                            <td className="py-1.5">{usMenToMm(us)}</td>
                          </tr>
                        ),
                      )}
                    </tbody>
                  </table>
                  {brand.sizeChartFootnote && (
                    <p className="text-xs text-stone-400 mt-2">
                      {brand.sizeChartFootnote}
                    </p>
                  )}
                </div>
              </section>
            ) : (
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
                      {brand.sizeAdvice}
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
                      {brand.sizeChartColumns.hip && (
                        <th className="py-2 font-normal">
                          {brand.sizeChartColumns.hip}
                        </th>
                      )}
                      {brand.sizeChartColumns.sleeve && (
                        <th className="py-2 font-normal">
                          {brand.sizeChartColumns.sleeve}
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {brand.sizeChart.map((r) => (
                      <tr
                        key={r.size}
                        className={`border-b border-stone-100 ${
                          r.size === mySize ? "bg-stone-100 font-semibold" : ""
                        }`}
                      >
                        <td className="py-2 pl-1">{r.size}</td>
                        <td className="py-2">{r.chest}</td>
                        {brand.sizeChartColumns.hip && (
                          <td className="py-2">{r.hip}</td>
                        )}
                        {brand.sizeChartColumns.sleeve && (
                          <td className="py-2">{r.sleeve}</td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {brand.sizeChartFootnote && (
                  <p className="text-xs text-stone-400 mt-2">
                    {brand.sizeChartFootnote}
                  </p>
                )}
                {brand.waistChart && (
                  <>
                    <h3 className="font-semibold mt-8">공식 남성 바지 사이즈표</h3>
                    <p className="text-sm text-stone-500 mt-1">
                      허리 인치별 몸 허리둘레(cm)입니다.
                    </p>
                    <table className="w-full text-sm mt-4">
                      <thead>
                        <tr className="text-left text-xs text-stone-500 border-b border-stone-200">
                          <th className="py-2 font-normal">허리 (인치)</th>
                          <th className="py-2 font-normal">허리둘레 (cm)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {brand.waistChart.map((w) => (
                          <tr key={w.us} className="border-b border-stone-100">
                            <td className="py-2 pl-1">W{w.us}</td>
                            <td className="py-2">{w.cm}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </>
                )}
              </div>
            </section>
            )}

            <section>
              <h2 className="font-semibold">
                {isShoe ? "모델별 품번 · 국내 정가" : "모델별 품번 · 핏 · 국내 정가"}
              </h2>
              <div className="mt-4 border-t border-stone-200">
                {modelRows}
              </div>
            </section>

            <section id="authenticity" className="max-w-3xl scroll-mt-32">
              <h2 className="font-semibold">정품 확인 · 해외 매물 살 때 확인할 것</h2>
              <div className="mt-4 space-y-3 text-sm text-stone-700 bg-amber-50 border border-amber-200 rounded-md px-4 py-4 leading-relaxed">
                {brand.authenticityNotes.map((n) => (
                  <p key={n.text}>
                    {n.text}{" "}
                    <a
                      href={n.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-stone-500 underline underline-offset-2 whitespace-nowrap"
                    >
                      공식 안내 ↗
                    </a>
                  </p>
                ))}
                <p>
                  eBay 환불 보장(Money Back Guarantee)은 가품이 의심되는
                  상품도 &quot;설명과 다른 상품&quot;으로 보장하지만, 구매자가{" "}
                  <strong>배송대행·우편 전달 서비스를 이용하면 보장 대상에서
                  제외</strong>됩니다. 배대지로 받는다면 환불이 어려울 수 있다는
                  점을 감안하세요.{" "}
                  <a
                    href="https://www.ebay.com/help/policies/ebay-money-back-guarantee-policy/ebay-money-back-guarantee-policy?id=4210"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-stone-500 underline underline-offset-2 whitespace-nowrap"
                  >
                    eBay 정책 ↗
                  </a>
                </p>
                <p>
                  신품인데 정가보다 지나치게 싸거나, 판매자 평가가 적거나, 실물
                  사진 없이 공식 이미지만 쓴 매물은 특히 주의하세요.
                </p>
              </div>
              <ol className="mt-4 space-y-3 text-sm text-stone-600 list-decimal pl-5">
                {brand.buyingTips.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ol>
            </section>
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

      <SiteFooter fx={fx} showPrivacy={PROXY_ORDERS_ENABLED} />
    </div>
  );
}
