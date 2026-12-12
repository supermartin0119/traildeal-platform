"use client";
import { useEffect, useState } from "react";
import { FALLBACK_EXCHANGE_RATE } from "@/utils/calculators";

export interface Fx {
  rate: number;
  /** 기준일. null 이면 기본 환율 */
  date: string | null;
}

/** 기준 환율: /api/fx (몇 시간 단위 캐시). 실패하면 기본값 */
export function useFx(): Fx {
  const [fx, setFx] = useState<Fx>({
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
  return fx;
}
