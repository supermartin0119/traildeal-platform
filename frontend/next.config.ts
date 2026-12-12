import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 루트 도메인은 www 로 통일 (Vercel 시절과 같은 308)
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "gotraildeal.com" }],
        destination: "https://www.gotraildeal.com/:path*",
        permanent: true,
      },
    ];
  },
  // cacheComponents 는 끈다: Cloudflare(OpenNext)에서 아직 완전 지원되지 않아 페이지가 멈춤 (2026-12-12 테스트)
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
