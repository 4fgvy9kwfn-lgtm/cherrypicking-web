import Link from 'next/link';

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-12 text-[#2D2A26]">
      <h1 className="mb-2 text-2xl font-extrabold">체리피킹 개인정보처리방침</h1>
      <p className="mb-8 text-sm text-gray-500">시행일: 2026년 12월 23일</p>

      <section className="space-y-6 text-sm leading-relaxed">
        <div>
          <h2 className="mb-1 text-base font-bold">1. 수집하는 개인정보 항목</h2>
          <p>
            체리피킹은 회원가입 및 맞춤형 혜택 추천을 위해 아래 정보를 수집합니다.
          </p>
          <ul className="mt-1 list-disc pl-5 text-gray-700">
            <li>필수: 이메일 주소, 닉네임 (소셜 로그인 시 제공되는 기본 프로필 정보)</li>
            <li>맞춤 설정: 출생연도, 거주 지역, 소득분위, 현재 신분</li>
          </ul>
        </div>

        <div>
          <h2 className="mb-1 text-base font-bold">2. 개인정보의 이용 목적</h2>
          <p>
            수집된 정보는 회원 식별, 맞춤형 청년 복지·혜택 매칭, 관심 혜택(바구니) 저장 및
            서비스 개선 목적으로만 사용됩니다.
          </p>
        </div>

        <div>
          <h2 className="mb-1 text-base font-bold">3. 보유 및 이용 기간</h2>
          <p>
            회원 탈퇴 또는 삭제 요청 시 지체 없이 파기합니다. 단, 관련 법령에 따라 보존이
            필요한 경우 해당 기간 동안 보관합니다.
          </p>
        </div>

        <div>
          <h2 className="mb-1 text-base font-bold">4. 개인정보 보호 문의</h2>
          <p>
            개인정보 열람, 수정, 삭제 요청 및 문의는 아래 이메일로 연락해 주세요.
          </p>
          <p className="mt-1 font-semibold">문의 이메일:gunjju2390@gmail.com</p>
        </div>
      </section>

      <div className="mt-10">
        <Link
          href="/"
          className="inline-block rounded-xl bg-[#D93848] px-5 py-2.5 text-sm font-bold text-white"
        >
          체리피킹으로 돌아가기
        </Link>
      </div>
    </main>
  );
}