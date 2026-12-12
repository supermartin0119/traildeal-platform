import type { Metadata } from "next";
import Calculator from "./Calculator";

export const metadata: Metadata = {
  title: "해외직구 관부가세 계산기 | TrailDeal",
  description:
    "미국·유럽·일본 직구 가격을 넣으면 배송대행비와 관부가세(의류 관세 13%, 부가세 10%)까지 더한 최종 가격을 계산합니다.",
  alternates: { canonical: "/calculator" },
};

export default function CalculatorPage() {
  return <Calculator />;
}
