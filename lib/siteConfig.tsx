export const siteConfig = {
  // 기본 브랜드 정보 (나중에 여기만 수정)
  name: '체리피킹',
  nameEn: 'CherryPicking',
  tagline: '놓치기 아까운 2030 맞춤 혜택 큐레이션',
  description:
    '대학생·청년·1인가구를 위한 정부·지자체 지원금과 기업 제휴 혜택 4,300여 건을 조건별로 한눈에 골라 담아보세요.',

  // 도메인 & 메타데이터
  url: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
  ogImage: '/og-image.png',

  // UI 마이크로 카피 (이름 콘셉트에 맞춰 함께 변경 가능)
  copy: {
    searchPlaceholder: '지원금, 제휴 혜택, 키워드를 검색해 보세요',
    bookmarkLabel: '바구니',
    bookmarkAction: '담기',
    bookmarkDone: '담김',
    viewAllLabel: '전체 보기 →',
  },

  // 테마 컬러 (나중에 '꿀통' 같은 노란 계열로 바꿀 때 대비)
  theme: {
    background: '#FAF8F5',
    primary: '#D93848',
  },
} as const;