import Link from "next/link";
import { BRANDS } from "@/data/brands";
import type { Fx } from "@/hooks/useFx";

interface Props {
  /** 지금 보고 있는 브랜드 slug. 계산기처럼 브랜드 밖이면 비움 */
  activeBrand?: string;
  activeCalculator?: boolean;
  fx: Fx;
}

/** 공통 헤더: 로고 · 브랜드 탭 · 관부가세 계산기 · 환율 */
export default function SiteHeader({ activeBrand, activeCalculator, fx }: Props) {
  const tab = (active: boolean) =>
    `px-3 py-1.5 rounded-md whitespace-nowrap transition ${
      active
        ? "text-stone-900 font-semibold bg-stone-100"
        : "text-stone-500 hover:text-stone-900"
    }`;

  return (
    <header className="border-b border-stone-200 bg-white/95 backdrop-blur sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center gap-4">
        <Link href="/" className="text-lg font-bold tracking-tight shrink-0">
          TrailDeal
        </Link>
        <nav
          aria-label="브랜드"
          className="flex items-center gap-1 text-sm overflow-x-auto"
        >
          {BRANDS.map((b) => (
            <Link
              key={b.slug}
              href={`/${b.slug}`}
              aria-current={b.slug === activeBrand ? "page" : undefined}
              className={tab(b.slug === activeBrand)}
            >
              {b.nameKr}
            </Link>
          ))}
          <span className="w-px h-4 bg-stone-200 mx-1 shrink-0" />
          <Link
            href="/calculator"
            aria-current={activeCalculator ? "page" : undefined}
            className={tab(Boolean(activeCalculator))}
          >
            관부가세 계산기
          </Link>
        </nav>
        <div className="hidden md:block ml-auto text-xs text-stone-500 text-right leading-tight shrink-0">
          1달러 = {Math.round(fx.rate).toLocaleString()}원
          <span className="block text-stone-400">
            {fx.date ? `${fx.date} 기준 환율` : "기본 환율"}
          </span>
        </div>
      </div>
    </header>
  );
}
