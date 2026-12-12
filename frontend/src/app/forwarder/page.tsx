import type { Metadata } from "next";
import ForwarderGuide from "./ForwarderGuide";

export const metadata: Metadata = {
  title: "배대지 기준 가격 안내 | TrailDeal",
  description:
    "TrailDeal의 최종 가격은 미국 배송대행지(배대지)를 거쳐 받는 기준입니다. 미국 내 배송비, 국제배송비 추정치, 관부가세 계산 방법과 배대지 이용 시 주의점을 정리했습니다.",
  alternates: { canonical: "/forwarder" },
};

export default function ForwarderPage() {
  return <ForwarderGuide />;
}
