import type { MetadataRoute } from "next";

// Cloudflare 관리형 robots.txt(콘텐츠 신호 주석)가 있으면 그 내용과 합쳐진다
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/"] }],
    sitemap: "https://www.gotraildeal.com/sitemap.xml",
  };
}
