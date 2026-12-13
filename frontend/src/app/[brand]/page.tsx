import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BRANDS, getBrand } from "@/data/brands";
import BrandHome from "./BrandHome";

// BRANDS 에 없는 경로는 404
export const dynamicParams = false;

export function generateStaticParams() {
  return BRANDS.map((b) => ({ brand: b.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ brand: string }>;
}): Promise<Metadata> {
  const brand = getBrand((await params).brand);
  if (!brand) return {};
  const title = `${brand.nameKr} 해외직구 최종 가격 비교 | TrailDeal`;
  const description =
      brand.dealSourceNote === "ebay-ag"
        ? `${brand.nameKr}(${brand.name}) eBay 정품 보증 매물을 관부가세·배송비까지 더한 최종 가격으로 국내 정가와 비교합니다. 국내 mm ↔ US 사이즈 변환.`
        : `${brand.nameKr}(${brand.name}) 해외 매물을 관부가세·배송비까지 더한 최종 가격으로 국내 정가와 비교합니다. 새 제품과 중고, 공식 사이즈 가이드.`;
  const image = { url: `/og/${brand.slug}.png`, width: 1200, height: 630 };
  return {
    title,
    description,
    alternates: { canonical: `/${brand.slug}` },
    openGraph: {
      type: "website",
      siteName: "TrailDeal",
      locale: "ko_KR",
      url: `/${brand.slug}`,
      title,
      description,
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

export default async function BrandPage({
  params,
}: {
  params: Promise<{ brand: string }>;
}) {
  const brand = getBrand((await params).brand);
  if (!brand) notFound();
  return <BrandHome slug={brand.slug} />;
}
