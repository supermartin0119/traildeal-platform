// 기준 환율 (USD→KRW). Frankfurter v2: 키 불필요, 여러 중앙은행 공시 환율 기반 (https://frankfurter.dev)
const FX_URL = "https://api.frankfurter.dev/v2/rates?base=usd&quotes=krw";

async function getUsdKrw(): Promise<{ rate: number; date: string }> {
  // 1시간 캐시 (Vercel·Cloudflare 공통으로 동작하는 fetch 캐시)
  const res = await fetch(FX_URL, { next: { revalidate: 3600 } });
  if (!res.ok) throw new Error(`fx HTTP ${res.status}`);
  const data = (await res.json()) as { date: string; rate: number }[];
  const row = data?.[0];
  // 비정상 값(0, 단위 오류 등)은 쓰지 않는다
  if (!row || !(row.rate > 500 && row.rate < 3000))
    throw new Error("fx bad value");
  return { rate: Math.round(row.rate * 100) / 100, date: row.date };
}

export const revalidate = 3600;

export async function GET() {
  try {
    const fx = await getUsdKrw();
    return Response.json({ ...fx, source: "frankfurter" });
  } catch {
    return Response.json(
      { rate: null, date: null, source: "fallback" },
      { status: 503 },
    );
  }
}
