"use client";
import { useState } from "react";
import { DealItem } from "@/data/mockDeals";
import { ModelInfo, GLOBAL_FALLBACK_IMG } from "@/data/models";

interface Props {
  deal: DealItem;
  modelInfo?: ModelInfo;
  discountRate: number;
}

export default function DealProductImage({ deal, modelInfo, discountRate }: Props) {
  const initialSrc = deal.imageUrl || modelInfo?.defaultImage || GLOBAL_FALLBACK_IMG;
  const [imgSrc, setImgSrc] = useState(initialSrc);
  const [isFallbackUsed, setIsFallbackUsed] = useState(!deal.imageUrl);
  // 이미지가 바뀌면 부모가 key를 바꿔 새로 마운트하므로 동기화 effect 불필요

  const handleImageError = () => {
    const modelDefault = modelInfo?.defaultImage;
    if (modelDefault && imgSrc !== modelDefault) {
      setImgSrc(modelDefault);
      setIsFallbackUsed(true);
    } else if (imgSrc !== GLOBAL_FALLBACK_IMG) {
      setImgSrc(GLOBAL_FALLBACK_IMG);
      setIsFallbackUsed(true);
    }
  };

  return (
    <div className="relative w-full h-48 bg-slate-100 rounded-xl overflow-hidden mb-3 border border-slate-100">
      <img
        src={imgSrc}
        alt={deal.title}
        onError={handleImageError}
        className="w-full h-full object-cover object-center group-hover:scale-105 transition duration-500"
      />
      <span
        className={`absolute top-2.5 left-2.5 text-[11px] font-extrabold px-2.5 py-1 rounded-lg shadow-sm backdrop-blur-sm ${
          deal.condition === "NEW" ? "bg-sky-600/95 text-white" : "bg-purple-600/95 text-white"
        }`}
      >
        {deal.condition === "NEW" ? "✈️ 새제품 직구" : "♻️ 중고"}
      </span>
      {deal.originCountry !== "KR" && (
        <span className="absolute top-2.5 right-2.5 bg-slate-900/80 text-white text-[10px] font-bold px-2 py-1 rounded-md backdrop-blur-sm">
          {deal.originCountry === "US" ? "🇺🇸 미국발송" : "🌍 해외발송"}
        </span>
      )}
      {isFallbackUsed && (
        <span className="absolute bottom-2.5 left-2.5 bg-black/65 text-slate-200 text-[10px] px-2 py-0.5 rounded backdrop-blur-sm">
          STY {deal.styCode} 대표 실물
        </span>
      )}
      {discountRate > 0 && (
        <span className="absolute bottom-2.5 right-2.5 bg-rose-600 text-white text-xs font-black px-2.5 py-1 rounded-lg shadow-md">
          -{discountRate}% OFF
        </span>
      )}
    </div>
  );
}
