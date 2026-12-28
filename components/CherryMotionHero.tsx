'use client';

import { motion } from 'framer-motion';

const HIGHLIGHT_ITEMS = [
  { badge: '주거', text: '청년월세 특별지원 월 최대 20만원' },
  { badge: '기업제휴', text: 'Cursor Pro 학생 무료' },
  { badge: '생활·금융', text: 'K-패스 청년 교통비 30% 환급' },
  { badge: '기업제휴', text: 'Figma Education 플랜 무료' },
  { badge: '문화·여가', text: '청년문화예술패스 지원' },
  { badge: '기업제휴', text: 'JetBrains 교육용 라이선스 무료' },
  { badge: '교통', text: '코레일 내일로·힘내라 청춘 할인' },
];

export default function CherryMotionHero() {
  // 끊김 없이 이어지도록 배열을 2번 이어 붙임
  const rollingItems = [...HIGHLIGHT_ITEMS, ...HIGHLIGHT_ITEMS];

  return (
    <section className="overflow-hidden border-b border-stone-200/80 bg-[#FAF8F5] pt-10 pb-8">
      <div className="mx-auto max-w-6xl px-4 text-center">
        {/* 스크롤/진입 시 스르륵 떠오르는 문구 */}
        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3.5 py-1 text-xs font-semibold text-rose-600"
        >
          🍒 청년·대학생 맞춤 혜택 큐레이션
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08, ease: 'easeOut' }}
          className="text-3xl font-extrabold tracking-tight text-stone-900 sm:text-4xl"
        >
          놓치고 있던 혜택, <span className="text-rose-600">체리피킹</span>하세요
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.16, ease: 'easeOut' }}
          className="mx-auto mt-3 max-w-xl text-sm text-stone-500 sm:text-base"
        >
          정부·지자체 지원금부터 대학생·기업 제휴 할인까지 한눈에 모아 보여드려요.
        </motion.p>
      </div>

      {/* 무한 흐르는 혜택 마키 배너 */}
      <div className="relative mt-8 w-full overflow-hidden">
        {/* 양쪽 끝 자연스럽게 흐려지는 그라데이션 */}
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#FAF8F5] to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#FAF8F5] to-transparent" />

        <div className="animate-cherry-marquee gap-3 px-4">
          {rollingItems.map((item, idx) => (
            <div
              key={idx}
              className="flex shrink-0 items-center gap-2 rounded-full border border-stone-200 bg-white px-4 py-2 text-sm shadow-sm"
            >
              <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-600">
                {item.badge}
              </span>
              <span className="font-medium text-stone-700">{item.text}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}