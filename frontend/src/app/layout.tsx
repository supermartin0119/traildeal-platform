import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.gotraildeal.com"),
  title: "TrailDeal | 아웃도어 해외직구 최종 가격 비교",
  description:
    "아웃도어 브랜드 해외 매물을 관부가세·배송비까지 더한 최종 가격으로 국내 정가와 비교합니다. 새 제품과 중고, 공식 사이즈 가이드.",
  // 링크 공유 미리보기 (이미지: scripts/og_images.py 로 생성)
  openGraph: {
    type: "website",
    siteName: "TrailDeal",
    locale: "ko_KR",
    images: [{ url: "/og/default.png", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image", images: ["/og/default.png"] },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <head>
        {/* Impact 파트너 웹사이트 소유권 인증 (Impact가 준 태그 그대로: value 속성) */}
        <meta
          name="impact-site-verification"
          {...{ value: "fa854b40-0f6f-44db-90cb-9f082c5aff58" }}
        />
        {/* Pretendard (SIL Open Font License) */}
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
