"use client";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { useFx } from "@/hooks/useFx";
import { FORWARDER_SHIPPING_KRW } from "@/utils/calculators";

const PROXY_ORDERS_ENABLED =
  process.env.NEXT_PUBLIC_PROXY_ORDERS_ENABLED === "1";

const won = (n: number) => `${n.toLocaleString()}원`;

/** 배대지 기준 가격 안내 (/forwarder). 특정 배대지를 추천하지 않는다 (제휴 없음) */
export default function ForwarderGuide() {
  const fx = useFx();
  const h2 = "text-lg font-bold mt-10 mb-3";
  const p = "text-sm text-stone-700 leading-relaxed";

  return (
    <div className="min-h-screen flex flex-col bg-white text-stone-900">
      <SiteHeader fx={fx} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8">
        <article className="max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            배대지 기준 가격 안내
          </h1>
          <p className="text-stone-500 mt-2 text-sm">
            TrailDeal의 최종 가격은 미국 배송대행지(배대지)로 받아 한국으로
            보내는 경우를 기준으로 계산한 추정치입니다.
          </p>

          <h2 className={h2}>가격은 이렇게 계산합니다</h2>
          <ol className="list-decimal pl-5 space-y-2 text-sm text-stone-700 leading-relaxed">
            <li>
              <strong>현지가 + 미국 내 배송비</strong>: 판매자가 배대지까지
              보내는 배송비입니다. 배대지가 많은 델라웨어(우편번호 19720)로
              보낸다고 넣었을 때 eBay가 알려 주는 금액을 씁니다. 배송비를 알 수
              없는 매물은 목록에서 뺍니다.
            </li>
            <li>
              <strong>카드 결제</strong>: 기준 환율
              {` ${Math.round(fx.rate).toLocaleString()}원`}에 해외 결제
              수수료 1.2%를 더합니다.
            </li>
            <li>
              <strong>국제배송비(배대지 → 한국)</strong>: 의류{" "}
              {won(FORWARDER_SHIPPING_KRW.apparel)}, 신발{" "}
              {won(FORWARDER_SHIPPING_KRW.shoe)}으로 잡습니다. 실제 금액은
              배대지와 무게에 따라 다릅니다 (아래 참고).
            </li>
            <li>
              <strong>관부가세</strong>: 미국에서 보낸 물건값(현지가 + 미국 내
              배송비)이 $200를 넘으면, 물건값에 국제배송비를 더한 금액에 관세
              13%, 다시 그 합계에 부가세 10%를 붙입니다(의류·신발 기준). 실제
              세액은 세관 고시 환율에 따라 조금 다릅니다.
            </li>
          </ol>
          <p className={`${p} mt-3`}>
            직접 숫자를 넣어 보려면{" "}
            <Link href="/calculator" className="underline underline-offset-4">
              관부가세 계산기
            </Link>
            를 쓰세요. 이용하는 배대지 요금으로 바꿔 계산할 수 있습니다.
          </p>

          <h2 className={h2}>배대지란</h2>
          <p className={p}>
            미국 주소를 빌려 주고, 그 주소로 온 물건을 한국으로 보내 주는
            업체입니다. eBay 판매자 대부분은 미국 안으로만 보내기 때문에, 배대지
            회원 가입 후 받은 미국 주소를 eBay 배송지로 넣고 주문합니다.
            델라웨어처럼 판매세(sales tax)가 없는 지역 주소를 많이 씁니다.
          </p>

          <h2 className={h2}>국제배송비가 달라지는 이유</h2>
          <ul className="list-disc pl-5 space-y-2 text-sm text-stone-700 leading-relaxed">
            <li>
              무게: 대부분 파운드(lb, 약 0.45kg) 단위로 올려서 받습니다. 플리스·다운
              재킷 한 벌은 포장까지 대략 2~3lb, 신발은 상자까지 4~5lb 정도입니다.
            </li>
            <li>
              부피: 상자가 크고 가벼우면 실제 무게 대신 부피로 환산한 무게를
              받습니다. 신발 상자를 그대로 보내면 더 비싸질 수 있습니다.
            </li>
            <li>
              업체·회원 등급·쿠폰, 센터 수수료, 유류할증료. 2026년 12월 기준으로
              옷 한 벌(2~3lb)은 저렴한 곳 약 1만 4천 원부터 큰 업체 약 2만 5천
              원까지 차이가 납니다.
            </li>
          </ul>
          <p className={`${p} mt-3`}>
            그래서 이 사이트의 국제배송비는 중간쯤으로 잡은 추정치입니다. 주문
            전에 이용할 배대지의 요금표로 다시 확인하세요.
          </p>

          <h2 className={h2}>주의할 점</h2>
          <ul className="list-disc pl-5 space-y-2 text-sm text-stone-700 leading-relaxed">
            <li>
              같은 날 한국에 도착한 물건은 합쳐서 과세될 수 있습니다. 따로 사서
              각각 면세 한도 안이어도, 같이 들어오면 관부가세가 붙을 수 있습니다.
            </li>
            <li>
              배대지를 거치면 eBay 구매자 보호(환불 보장)에서 제외될 수 있고,
              사이즈 교환·반품도 어렵습니다. 사이즈는 꼭 확인하고 주문하세요.
            </li>
            <li>
              판매자가 물건을 보낸 뒤 배대지 도착까지 며칠, 한국까지 다시 며칠이
              걸립니다.
            </li>
          </ul>

          <h2 className={h2}>배대지 고르기</h2>
          <p className={p}>
            TrailDeal은 특정 배대지와 제휴하지 않으며 추천하지 않습니다. 고를
            때는 델라웨어 등 면세 지역 센터가 있는지, 무게별 요금표와 부피무게
            기준, 입고 사진·검수, 여러 개를 한 상자로 묶는 합배송 지원 여부를
            비교해 보세요.
          </p>
        </article>
      </main>

      <SiteFooter fx={fx} showPrivacy={PROXY_ORDERS_ENABLED} />
    </div>
  );
}
