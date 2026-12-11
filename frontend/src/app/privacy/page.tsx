import Link from "next/link";
import { notFound } from "next/navigation";

export const metadata = { title: "개인정보처리방침 | TrailDeal" };

// TODO(운영자): [ ] 표시 부분을 실제 정보로 채운 뒤 공개할 것
const OPERATOR = {
  name: "[운영자/상호명 입력 필요]",
  officer: "[개인정보 보호책임자 성명 입력 필요]",
  contact: "[문의 이메일 입력 필요]",
  effectiveDate: "[시행일 입력 필요]",
};

export default function PrivacyPage() {
  // 개인정보를 받는 기능(구매대행)을 켜기 전에는 미완성 방침을 공개하지 않는다
  if (process.env.NEXT_PUBLIC_PROXY_ORDERS_ENABLED !== "1") notFound();
  const h2 = "text-base font-extrabold text-slate-900 mt-8 mb-2";
  return (
    <main className="max-w-3xl mx-auto px-4 py-10 text-sm text-slate-700 leading-relaxed">
      <Link href="/" className="text-xs text-emerald-700 underline">
        ← TrailDeal 홈
      </Link>
      <h1 className="text-2xl font-black text-slate-900 mt-4">
        개인정보처리방침
      </h1>
      <p className="mt-2">
        {OPERATOR.name}(이하 &quot;TrailDeal&quot;)은 「개인정보 보호법」에 따라
        이용자의 개인정보를 보호하고 관련 고충을 신속하게 처리하기 위해 다음과
        같이 개인정보처리방침을 둡니다. TrailDeal은 회원가입 없이 이용할 수
        있으며, 구매대행을 신청하는 경우에만 개인정보를 받습니다.
      </p>

      <h2 className={h2}>1. 수집하는 항목과 목적</h2>
      <table className="w-full text-xs border border-slate-200">
        <thead className="bg-slate-50">
          <tr>
            <th className="p-2 border border-slate-200 text-left">구분</th>
            <th className="p-2 border border-slate-200 text-left">항목</th>
            <th className="p-2 border border-slate-200 text-left">목적</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="p-2 border border-slate-200">
              구매대행 신청 (필수)
            </td>
            <td className="p-2 border border-slate-200">
              성함, 휴대폰 번호, 배송지 주소, 개인통관고유부호
            </td>
            <td className="p-2 border border-slate-200">
              해외 상품 구매 대행, 수입 통관, 국내 배송, 결제 안내
            </td>
          </tr>
          <tr>
            <td className="p-2 border border-slate-200">
              구매대행 신청 (선택)
            </td>
            <td className="p-2 border border-slate-200">요청사항</td>
            <td className="p-2 border border-slate-200">주문 시 요청 반영</td>
          </tr>
          <tr>
            <td className="p-2 border border-slate-200">브라우저 저장</td>
            <td className="p-2 border border-slate-200">
              키·몸무게·선호 핏·옷 실측 (이용자 기기에만 저장, 서버 전송 없음)
            </td>
            <td className="p-2 border border-slate-200">사이즈 추천</td>
          </tr>
        </tbody>
      </table>

      <h2 className={h2}>2. 보유 및 이용 기간</h2>
      <p>
        구매대행 거래가 끝나거나 취소된 뒤 지체 없이 파기합니다. 다만
        「전자상거래 등에서의 소비자보호에 관한 법률」 등 관계 법령에 따라
        보존해야 하는 경우 그 기간 동안 보관합니다 (예: 계약·청약철회 기록 5년,
        대금결제 및 재화 공급 기록 5년, 소비자 불만·분쟁 처리 기록 3년).
      </p>

      <h2 className={h2}>3. 제3자 제공 및 처리 위탁</h2>
      <p>
        주문 처리를 위해 필요한 범위에서 다음과 같이 제공·위탁합니다. 통관을
        위해 관세청 및 통관 대행 업체에 성함·개인통관고유부호·주소를, 배송을
        위해 배송 대행지(배대지) 및 택배사에 성함·연락처·주소를 제공합니다.
        데이터 보관은 Supabase(데이터베이스, 서울 리전)와 Vercel(웹 호스팅)을
        이용합니다. [실제 이용하는 배대지·택배사 이름 입력 필요]
      </p>

      <h2 className={h2}>4. 파기 절차와 방법</h2>
      <p>
        보유 기간이 끝난 개인정보는 데이터베이스에서 복구할 수 없는 방법으로
        삭제합니다.
      </p>

      <h2 className={h2}>5. 이용자의 권리</h2>
      <p>
        이용자는 언제든지 자신의 개인정보 열람·정정·삭제·처리정지를 요구할 수
        있습니다. 아래 연락처로 접수번호와 함께 요청해 주시면 지체 없이
        처리합니다.
      </p>

      <h2 className={h2}>6. 안전성 확보 조치</h2>
      <p>
        신청 정보는 암호화된 연결(HTTPS)로 전송되며, 데이터베이스 접근 권한을
        운영자로 제한합니다. 웹사이트 방문자는 다른 사람의 신청 정보를 조회할 수
        없습니다.
      </p>

      <h2 className={h2}>7. 개인정보 보호책임자</h2>
      <p>
        책임자: {OPERATOR.officer}
        <br />
        연락처: {OPERATOR.contact}
      </p>

      <h2 className={h2}>8. 시행일</h2>
      <p>이 개인정보처리방침은 {OPERATOR.effectiveDate}부터 적용됩니다.</p>
    </main>
  );
}
