import Link from "next/link";
import { BRANDS } from "@/data/brands";
import type { Fx } from "@/hooks/useFx";
import { FORWARDER_SHIPPING_KRW } from "@/utils/calculators";

interface Props {
  fx: Fx;
  showPrivacy?: boolean;
}

export default function SiteFooter({ fx, showPrivacy }: Props) {
  const companies = BRANDS.map((b) => b.companyName).join(", ");
  return (
    <footer className="border-t border-stone-200 text-xs text-stone-500 py-8 px-4 mt-16">
      <div className="max-w-6xl mx-auto space-y-2 leading-relaxed">
        <p className="text-stone-700 font-semibold">TrailDeal</p>
        <p>
          가격은 기준 환율 {Math.round(fx.rate).toLocaleString()}원
          {fx.date ? `(${fx.date})` : ""}, 미국 배대지(델라웨어) 기준 미국 내
          배송비, 국제배송비 의류{" "}
          {FORWARDER_SHIPPING_KRW.apparel.toLocaleString()}원·신발{" "}
          {FORWARDER_SHIPPING_KRW.shoe.toLocaleString()}원, 카드 수수료 1.2%를
          넣어 계산한 추정치입니다 (
          <Link href="/forwarder" className="underline hover:text-stone-900">
            계산 방법
          </Link>
          ). 매물 정보는 몇 시간마다 갱신되며 판매 상태는 판매처에서
          확인하세요.
        </p>
        {showPrivacy && (
          <p>
            <Link href="/privacy" className="underline hover:text-stone-900">
              개인정보처리방침
            </Link>
          </p>
        )}
        <p>
          본 서비스는 {companies} 및 입점 해외 리테일러와 공식 제휴하거나
          승인받은 공식 스토어가 아닙니다. 본 사이트의 일부 링크는
          어필리에이트(제휴) 링크일 수 있으며, 이를 통해 구매하시면 사이트가
          일정액의 커미션을 받을 수 있습니다. 구매 가격에는 영향이 없습니다.
        </p>
      </div>
    </footer>
  );
}
