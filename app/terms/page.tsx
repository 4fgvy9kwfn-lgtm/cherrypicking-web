import Link from 'next/link';

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-12 text-[#2D2A26]">
      <h1 className="mb-2 text-2xl font-extrabold">체리피킹 서비스 이용약관</h1>
      <p className="mb-8 text-sm text-gray-500">시행일: 2026년 12월 23일</p>

      <section className="space-y-6 text-sm leading-relaxed">
        <div>
          <h2 className="mb-1 text-base font-bold">1. 서비스의 목적</h2>
          <p>
            체리피킹은 20~30대 청년을 대상으로 정부·지자체 복지 혜택 및 제휴 프로모션 정보를
            큐레이션하고, 사용자가 입력한 조건에 맞는 혜택을 추천하는 웹 서비스입니다.
          </p>
        </div>

        <div>
          <h2 className="mb-1 text-base font-bold">2. 정보의 정확성 및 면책</h2>
          <p>
            서비스 내 제공되는 혜택의 신청 기간, 지원 조건, 금액 등은 관계 기관의 공고 및
            사정에 따라 변경되거나 종료될 수 있습니다. 실제 신청 전에는 반드시 연결된 공식
            기관 페이지의 최신 공고를 확인해 주세요.
          </p>
        </div>

        <div>
          <h2 className="mb-1 text-base font-bold">3. 이용자 의무</h2>
          <p>
            이용자는 타인의 계정을 도용하거나 서비스의 정상적인 운영을 방해하는 행위를 해서는
            안 됩니다.
          </p>
        </div>

        <div>
          <h2 className="mb-1 text-base font-bold">4. 서비스 변경 및 종료</h2>
          <p>
            체리피킹은 운영상 필요에 따라 서비스 내용의 일부를 수정하거나 종료할 수 있습니다.
          </p>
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