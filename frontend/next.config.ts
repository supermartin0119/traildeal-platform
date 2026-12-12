import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
