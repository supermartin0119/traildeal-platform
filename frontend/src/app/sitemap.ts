import type { MetadataRoute } from "next";
import { BRANDS } from "@/data/brands";

const SITE = "https://www.gotraildeal.com";

// 검색엔진용 사이트맵 (/sitemap.xml). 브랜드를 추가하면 자동으로 들어간다.
// /privacy 는 구매대행용이라 기능을 켜기 전까지 넣지 않는다.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...BRANDS.map((b) => ({
      url: `${SITE}/${b.slug}`,
      changeFrequency: "hourly" as const,
      priority: 1,
    })),
    { url: `${SITE}/calculator`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE}/forwarder`, changeFrequency: "monthly", priority: 0.4 },
  ];
}
