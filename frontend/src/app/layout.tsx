import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TrailDeal | 파타고니아 글로벌 직구 핫딜 & 중고 메타 검색",
  description: "미국·유럽·일본 파타고니아 해외직구 관부가세 포함 최종 체감가 계산기 및 체형별 사이즈 추천 플랫폼"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className="bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
