"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { BRANDS } from "@/data/brands";
import type { Fx } from "@/hooks/useFx";

interface Props {
  /** 지금 보고 있는 브랜드 slug. 계산기처럼 브랜드 밖이면 비움 */
  activeBrand?: string;
  activeCalculator?: boolean;
  fx: Fx;
}

/**
 * 공통 헤더. 1줄: 로고 · 관부가세 계산기 · 환율 / 2줄: 브랜드 탭 (브랜드명 + 다루는 매물 한 줄).
 * 첫 화면(/)은 브랜드 목록 없이 파타고니아로 보내고, 다른 브랜드는 이 탭으로 이동한다 (2026-12-13 사용자 결정).
 */
export default function SiteHeader({ activeBrand, activeCalculator, fx }: Props) {
  // 휴대폰에서 탭이 가로 스크롤로 넘칠 때, 지금 보고 있는 브랜드 탭이 화면 밖에 있으면 가운데로 옮긴다
  const tabsRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const ul = tabsRef.current;
    const cur = ul?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!ul || !cur || ul.scrollWidth <= ul.clientWidth) return;
    ul.scrollLeft = cur.offsetLeft - (ul.clientWidth - cur.offsetWidth) / 2;
  }, [activeBrand]);

  return (
    <header className="border-b border-stone-200 bg-white/95 backdrop-blur sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 h-12 flex items-center gap-3">
        <Link href="/" className="text-lg font-bold tracking-tight shrink-0">
          TrailDeal
        </Link>
        <Link
          href="/calculator"
          aria-current={activeCalculator ? "page" : undefined}
          className={`ml-auto md:ml-0 text-sm px-3 py-1.5 rounded-md whitespace-nowrap transition ${
            activeCalculator
              ? "text-stone-900 font-semibold bg-stone-100"
              : "text-stone-500 hover:text-stone-900"
          }`}
        >
          관부가세 계산기
        </Link>
        <div className="hidden md:block ml-auto text-xs text-stone-500 text-right leading-tight shrink-0">
          1달러 = {Math.round(fx.rate).toLocaleString()}원
          <span className="block text-stone-400">
            {fx.date ? `${fx.date} 기준 환율` : "기본 환율"}
          </span>
        </div>
      </div>
      <nav aria-label="브랜드" className="max-w-6xl mx-auto px-4 pb-2.5">
        <ul
          ref={tabsRef}
          className="relative flex gap-2 overflow-x-auto -mx-1 px-1 py-0.5"
        >
          {BRANDS.map((b) => {
            const active = b.slug === activeBrand;
            return (
              <li key={b.slug} className="shrink-0">
                <Link
                  href={`/${b.slug}`}
                  aria-current={active ? "page" : undefined}
                  className={`block rounded-lg border px-3.5 py-1.5 leading-tight transition ${
                    active
                      ? "border-stone-900 bg-stone-900 text-white"
                      : "border-stone-200 bg-white text-stone-800 hover:border-stone-400"
                  }`}
                >
                  <span className="block text-sm font-semibold">{b.nameKr}</span>
                  <span
                    className={`block text-[11px] ${active ? "text-stone-300" : "text-stone-500"}`}
                  >
                    {b.tabCaption}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
