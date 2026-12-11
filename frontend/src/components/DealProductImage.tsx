"use client";
import { useState } from "react";
import { DealItem } from "@/data/mockDeals";
import { ModelInfo, GLOBAL_FALLBACK_IMG } from "@/data/models";

interface Props {
  deal: DealItem;
  modelInfo?: ModelInfo;
}

export default function DealProductImage({ deal, modelInfo }: Props) {
  const initialSrc =
    deal.imageUrl || modelInfo?.defaultImage || GLOBAL_FALLBACK_IMG;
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
    <div className="relative w-full aspect-square bg-stone-100 rounded-md overflow-hidden">
      <img
        src={imgSrc}
        alt={deal.title}
        loading="lazy"
        onError={handleImageError}
        className="w-full h-full object-cover group-hover:scale-[1.03] transition duration-500"
      />
      {isFallbackUsed && (
        <span className="absolute bottom-2 left-2 bg-white/90 text-stone-600 text-[10px] px-1.5 py-0.5 rounded">
          참고 이미지 (실제 상품 사진 아님)
        </span>
      )}
    </div>
  );
}
