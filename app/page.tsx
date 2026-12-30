'use client';

import { useState, useEffect, useMemo } from 'react';
import { createClient } from '@supabase/supabase-js';
import AuthModal from '@/components/AuthModal';
import CherryMotionHero from '@/components/CherryMotionHero'; // [삭제 가능] 모션 히어로
import CherryPopularSection from '@/components/CherryPopularSection'; // [삭제 가능] 인기 혜택
import SideMenu from '@/components/SideMenu';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);


interface Benefit {
  id: number;
  title: string;
  provider: string;
  category: string;
  description: string;
  min_age: number;
  max_age: number;
  max_income_bracket: number;
  regions: string[];
  target_statuses: string[];
  support_types: string[];
  annual_value: number;
  tag: string;
  apply_period: string;
  official_url: string;
  bookmark_count?: number;
  is_featured?: boolean;
  view_count?: number;
  region_score?: number | null;
  target_badge?: string | null;
  priority_score?: number | null;
  deadline?: string | null;
}

interface BookmarkItem {
  benefit_id: number;
  is_applied: boolean;
}

interface UserProfile {
  name: string;
  birthYear: number;
  region: string;
  incomeBracket: number;
  statuses: string[];
  isDemo?: boolean;
}

const CATEGORIES = [
  { label: '전체', value: '전체' },
  { label: '정부·지자체 복지', value: '복지' },
  { label: '기업·학생 제휴/할인', value: '기업제휴' },
  { label: '생활·편의시설', value: '편의시설' },
];
const AGES = [
  { label: '전체', value: '전체' },
  { label: '19~24세 (대학생·초년생)', value: '19-24' },
  { label: '25~29세 (취준·사회초년)', value: '25-29' },
  { label: '30~39세 (청년·직장인)', value: '30-39' },
];
const INCOMES = [
  { label: '전체', value: '전체' },
  { label: '1~3분위 (저소득)', value: '1-3' },
  { label: '4~6분위 (중위소득 이하)', value: '4-6' },
  { label: '7~8분위', value: '7-8' },
  { label: '소득무관', value: '99' },
];
const REGIONS = [
  '전국', 
  '서울', '경기', '인천',
  '부산', '대구', '광주', '대전', '울산', '세종',
  '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주'
];
const STATUSES = ['대학생', '취준생', '직장인', '1인가구'];
const SUPPORTS = ['현금·바우처', '무료구독·할인', '금융·대출', '공간·시설이용'];

export default function CherryPickingApp() {
  const [user, setUser] = useState<any>(null);
  const [benefits, setBenefits] = useState<Benefit[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [onlyMatched, setOnlyMatched] = useState(false);

  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('전체');
  const [ageRange, setAgeRange] = useState('전체');
  const [incomeRange, setIncomeRange] = useState('전체');
  const [selRegions, setSelRegions] = useState<string[]>([]);
  const [selStatuses, setSelStatuses] = useState<string[]>([]);
  const [selSupports, setSelSupports] = useState<string[]>([]);

  const [authOpen, setAuthOpen] = useState(false);
  const [authTab, setAuthTab] = useState<'signup' | 'login'>('signup');
  const [basketOpen, setBasketOpen] = useState(false);
  const [detail, setDetail] = useState<Benefit | null>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [birthYear, setBirthYear] = useState(2002);
  const [region, setRegion] = useState('서울');
  const [income, setIncome] = useState(6);
  const [statuses, setStatuses] = useState<string[]>(['대학생']);
  const [visibleCount, setVisibleCount] = useState(24);
  const [sortBy, setSortBy] = useState<'latest' | 'popular'>('latest');

  const [showAuth, setShowAuth] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [viewTab, setViewTab] = useState<'recommended' | 'all'>('recommended');
  const [menuOpen, setMenuOpen] = useState(false);

const ADMIN_EMAIL = 'gunjju2390@gmail';
const currentEmail = (user?.email ?? userEmail ?? '').trim().toLowerCase();
const isAdmin = currentEmail === ADMIN_EMAIL.trim().toLowerCase();

const handleHideBenefit = async (e: React.MouseEvent, id: number) => {
  e.stopPropagation();
  if (!confirm('이 혜택을 사이트에서 숨기시겠어요?')) return;


  const { data, error } = await supabase
    .from('benefits')
    .update({ is_active: false, inactive_reason: '관리자 수동 숨김' })
    .eq('id', id)
    .select('id'); // ← 실제로 수정된 행을 돌려받기


  if (error) {
    alert(`숨기기 실패: ${error.message}`);
    return;
  }

  if (!data || data.length === 0) {
    alert('DB에 반영되지 않았습니다. (권한 또는 RLS 정책 확인 필요)');
    return;
  }

  setBenefits((prev) => prev.filter((b) => b.id !== id));
};

  useEffect(() => {
  async function loadAllBenefits() {
    const PAGE_SIZE = 1000;
    let allData: any[] = []; // Benefit[] 타입이 있다면 교체 가능
    let from = 0;

    while (true) {
      const { data, error } = await supabase
        .from('benefits')
        .select('*')
        .eq('is_active', true) // 숨김 처리(is_active=false)한 혜택 제외
        .order('id', { ascending: true })
        .range(from, from + PAGE_SIZE - 1);

      if (error) {
        console.error('혜택 조회 오류:', error);
        break;
      }

      if (!data || data.length === 0) break;

      allData = allData.concat(data);

      // 가져온 개수가 1,000개 미만이면 마지막 페이지이므로 종료
      if (data.length < PAGE_SIZE) break;

      from += PAGE_SIZE;
    }

    setBenefits(allData);
    
  }

  loadAllBenefits();

  supabase.auth.getUser().then(({ data }) => {
    if (data.user) {
      setUser(data.user);
      loadUser(data.user.id, data.user.email ?? '');
    }
  });



  const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
    if (session?.user) {
      setUser(session.user);
      loadUser(session.user.id, session.user.email ?? '');
    } else {
      setUser(null);
      setBookmarks([]);
      setProfile(null);
    }
  });

  return () => {
    listener.subscription.unsubscribe();
  };
}, []);

  async function loadUser(uid: string, mail: string) {
    const { data: p } = await supabase.from('profiles').select('*').eq('id', uid).single();
    if (p) {
      const loaded: UserProfile = {
        name: p.nickname || mail.split('@')[0],
        birthYear: p.birth_year,
        region: p.region,
        incomeBracket: p.income_bracket,
        statuses: p.statuses ?? [],
      };
      setProfile(loaded);
      setNickname(loaded.name);
      setBirthYear(loaded.birthYear);
      setRegion(loaded.region);
      setIncome(loaded.incomeBracket);
      setStatuses(loaded.statuses);
    } else {
  // 👇 [추가] 구글 등 소셜 로그인으로 처음 들어와서 프로필이 비어 있으면 맞춤설정 창 자동 열기
  setNickname(mail.split('@')[0]);
  setAuthTab('signup');
  setAuthOpen(true);
}
    const { data: bm } = await supabase.from('bookmarks').select('benefit_id, is_applied').eq('user_id', uid);
    if (bm) setBookmarks(bm);
  }

  function startDemo(type: 'student' | 'worker') {
    const now = new Date().getFullYear();
    setProfile(
      type === 'student'
        ? { name: '24세 서울 대학생 (체험)', birthYear: now - 24, region: '서울', incomeBracket: 6, statuses: ['대학생', '1인가구'], isDemo: true }
        : { name: '28세 1인가구 직장인 (체험)', birthYear: now - 28, region: '경기', incomeBracket: 8, statuses: ['직장인', '1인가구'], isDemo: true }
    );
    setOnlyMatched(true);
  }

  async function handleSaveAccount(e: React.FormEvent) {
    e.preventDefault();
    let cur = user;
    if (!cur) {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) return alert('가입 오류: ' + error.message);
      cur = data.user;
      setUser(cur);
    }
    if (cur) {
      const name = nickname.trim() || (cur.email ? cur.email.split('@')[0] : '체리회원');
      const { error } = await supabase.from('profiles').upsert({
        id: cur.id, nickname: name, birth_year: birthYear, region, income_bracket: income, statuses,
      });
      if (error) return alert('저장 오류: ' + error.message);
      setProfile({ name, birthYear, region, incomeBracket: income, statuses });
      setOnlyMatched(true);
      setAuthOpen(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return alert('로그인 오류: ' + error.message);
    if (data.user) {
      setUser(data.user);
      await loadUser(data.user.id, data.user.email ?? '');
      setOnlyMatched(true);
      setAuthOpen(false);
    }
  }

  function isEligible(item: Benefit, p: UserProfile | null) {
    if (!p) return false;
    const age = new Date().getFullYear() - p.birthYear;
    return (
      age >= item.min_age &&
      age <= item.max_age &&
      (item.max_income_bracket >= 99 || p.incomeBracket <= item.max_income_bracket) &&
      (item.regions.includes('전국') || item.regions.includes(p.region)) &&
      (item.target_statuses.length === 0 || item.target_statuses.some((s) => p.statuses.includes(s)))
    );
  }

  async function toggleBookmark(e: React.MouseEvent, id: number) {
    e.stopPropagation();
    const target = benefits.find((b) => b.id === id);
    const curCount = target?.bookmark_count ?? 0;
    const exists = bookmarks.some((b) => b.benefit_id === id);

    if (exists) {
      if (user) await supabase.from('bookmarks').delete().match({ user_id: user.id, benefit_id: id });
      setBookmarks((prev) => prev.filter((b) => b.benefit_id !== id));
      const nextCount = Math.max(0, curCount - 1);
      setBenefits((prev) => prev.map((b) => (b.id === id ? { ...b, bookmark_count: nextCount } : b)));
      await supabase.from('benefits').update({ bookmark_count: nextCount }).eq('id', id);
    } else {
      if (user) await supabase.from('bookmarks').insert({ user_id: user.id, benefit_id: id, is_applied: false });
      setBookmarks((prev) => [...prev, { benefit_id: id, is_applied: false }]);
      const nextCount = curCount + 1;
      setBenefits((prev) => prev.map((b) => (b.id === id ? { ...b, bookmark_count: nextCount } : b)));
      await supabase.from('benefits').update({ bookmark_count: nextCount }).eq('id', id);
    }
  }

  async function toggleApplied(id: number, cur: boolean) {
    if (user) await supabase.from('bookmarks').update({ is_applied: !cur }).match({ user_id: user.id, benefit_id: id });
    setBookmarks((prev) => prev.map((b) => (b.benefit_id === id ? { ...b, is_applied: !cur } : b)));
  }

  const toggleArr = (arr: string[], set: (v: string[]) => void, v: string) =>
    set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  function resetAll() {
    setQuery(''); setCat('전체'); setAgeRange('전체'); setIncomeRange('전체');
    setSelRegions([]); setSelStatuses([]); setSelSupports([]); setOnlyMatched(false);
  }

  // 1. 신청 기간 마감 여부를 판별하는 함수
function isExpired(period?: string) {
  if (!period || period.includes('상시') || period.includes('수시')) return false;

  const matches = [...period.matchAll(/(\d{4})[-./]?(\d{2})[-./]?(\d{2})/g)];
  if (matches.length === 0) return false;

  const last = matches[matches.length - 1];
  const endNum = Number(`${last[1]}${last[2]}${last[3]}`);

  const now = new Date();
  const todayNum =
    now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();

  return endNum < todayNum;
}

// 2. 한글-영어 동의어 묶음 사전
const SYNONYM_GROUPS: string[][] = [
  ['apple', '애플', '맥북', '아이패드'],
  ['notion', '노션'],
  ['adobe', '어도비', '포토샵', '프리미어'],
  ['microsoft', '마이크로소프트', 'ms', '오피스', 'office'],
  ['google', '구글', '제미나이', 'gemini'],
  ['youtube', '유튜브'],
  ['spotify', '스포티파이'],
  ['chatgpt', '챗지피티', 'openai', '오픈에이아이'],
  ['figma', '피그마'],
  ['canva', '캔바'],
  ['github', '깃허브'],
];

// 3. 기본 검색어(띄어쓰기 무시·다중 키워드 AND)와 한·영 동의어를 모두 검사하는 함수
function matchesSearchQuery(targetText: string, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;

  // 본문에서 공백을 제거하고 소문자로 통일
  const normalizedText = targetText.replace(/\s+/g, '').toLowerCase();

  // 띄어쓰기로 나눈 모든 키워드를 만족해야 통과 (AND 조건)
  const keywords = q.split(/\s+/).filter(Boolean);

  return keywords.every((kw) => {
    // 1) 키워드 자체가 본문에 포함되어 있으면 바로 통과
    if (normalizedText.includes(kw)) return true;

    // 2) 1글자 이하의 검색어는 동의어 확장 생략 (노이즈 방지)
    if (kw.length < 2) return false;

    // 3) 키워드와 관련된 동의어 그룹이 본문에 하나라도 포함되어 있으면 통과
    const relatedWords = SYNONYM_GROUPS
      .filter((group) =>
        group.some((rawWord) => {
          const word = rawWord.replace(/\s+/g, '').toLowerCase();
          return word.includes(kw) || kw.includes(word);
        })
      )
      .flat()
      .map((w) => w.replace(/\s+/g, '').toLowerCase());

    return relatedWords.some((word) => normalizedText.includes(word));
  });
}

//마감 임박 표시 함수//
function getDeadlineBadge(item: { deadline?: string | null; apply_period?: string | null }) {
  if (item.deadline) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(item.deadline);
    target.setHours(0, 0, 0, 0);

    const diffDays = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return null; // 이미 지난 건 숨김 처리됨
    if (diffDays === 0) return { label: '오늘 마감', className: 'bg-red-600 text-white' };
    if (diffDays <= 3) return { label: `D-${diffDays}`, className: 'bg-red-100 text-red-700' };
    if (diffDays <= 7) return { label: '이번 주 마감', className: 'bg-orange-100 text-orange-700' };
    return { label: `D-${diffDays}`, className: 'bg-gray-100 text-gray-600' };
  }

  if (item.apply_period && item.apply_period.includes('상시')) {
    return { label: '상시', className: 'bg-emerald-50 text-emerald-700' };
  }

  return null;
}
function getBenefitHighlight(item: {
  annual_value?: number | null;
  title?: string | null;
  description?: string | null;
}) {
  const text = `${item.title ?? ''} ${item.description ?? ''}`;

  // 1) "월 최대 20만 원", "50% 할인", "연 30만 원" 같은 핵심 숫자 패턴 자동 추출
  const match = text.match(
    /(월\s*최대\s*[\d,.]+\s*만?\s*원|연\s*최대\s*[\d,.]+\s*만?\s*원|최대\s*[\d,.]+\s*만?\s*원|[\d]+%\s*(할인|환급|적립)|월\s*[\d,.]+\s*만?\s*원|연\s*[\d,.]+\s*만?\s*원)/
  );
  if (match) return match[0];

  // 2) 패턴이 없으면 기존 annual_value 금액 사용
  if (item.annual_value && item.annual_value > 0) {
    return `연 ${(item.annual_value / 10000).toLocaleString()}만 원`;
  }

  return '조건별 상이';
}
// 1) 마감된 혜택 제외 + 제목/URL 중복 제거된 기본 목록
  const validBenefits = useMemo(() => {
  const seenTitles = new Set<string>();
  const seenUrls = new Set<string>();

  return benefits.filter((b) => {
    if (isExpired(b.apply_period)) return false;

    const normTitle = b.title.replace(/\s+/g, '').toLowerCase();
    if (seenTitles.has(normTitle)) return false;

    // URL 중복 체크: 메인 도메인("/")만 있는 주소는 제외하고, 상세 주소일 때만 비교
    let isDupUrl = false;
    if (b.official_url) {
      try {
        const parsed = new URL(b.official_url);
        const isRootOnly = parsed.pathname === '/' && !parsed.search;
        const fullUrl = `${parsed.origin}${parsed.pathname.replace(/\/$/, '')}${parsed.search}`.toLowerCase();
        if (!isRootOnly && seenUrls.has(fullUrl)) {
          isDupUrl = true;
        } else if (!isRootOnly) {
          seenUrls.add(fullUrl);
        }
      } catch {
        // 잘못된 URL 형식은 제목 기준으로만 처리
      }
    }

    if (isDupUrl) return false;

    seenTitles.add(normTitle);
    return true;
  });
}, [benefits]);

  // 2) 상단 대시보드 숫자 (마감·중복 제거 + 내 조건 매칭)
  const matchedList = useMemo(
    () => (profile ? validBenefits.filter((b) => isEligible(b, profile)) : []),
    [validBenefits, profile]
  );
  const runFilter = (
    except?: 'onlyMatched' | 'query' | 'cat' | 'age' | 'income' | 'regions' | 'statuses' | 'supports'
  ) => {
    return validBenefits.filter((b) => {
      if (except !== 'onlyMatched' && onlyMatched && profile && !isEligible(b, profile)) return false;
      // ... 아래 기존 query, cat, age 등 필터 코드는 그대로 유지

      if (except !== 'query') {
        const fullText = `${b.title} ${b.provider} ${b.description} ${b.tag}`;
        if (!matchesSearchQuery(fullText, query)) return false;
      }

      if (except !== 'cat' && cat !== '전체' && b.category !== cat) return false;

      if (except !== 'age' && ageRange !== '전체') {
        const [mn, mx] = ageRange.split('-').map(Number);
        if (b.max_age < mn || b.min_age > mx) return false;
      }

      if (except !== 'income' && incomeRange !== '전체') {
        if (incomeRange === '99' && b.max_income_bracket < 99) return false;
        if (incomeRange !== '99') {
          const maxB = Number(incomeRange.split('-')[1]);
          if (b.max_income_bracket < 99 && b.max_income_bracket > maxB) return false;
        }
      }

      if (
        except !== 'regions' &&
        selRegions.length > 0 &&
        !b.regions.includes('전국') &&
        !b.regions.some((r) => selRegions.includes(r))
      ) return false;

      if (except !== 'statuses' && selStatuses.length > 0 && !b.target_statuses.some((s) => selStatuses.includes(s))) return false;
      if (except !== 'supports' && selSupports.length > 0 && !b.support_types.some((t) => selSupports.includes(t))) return false;
        return true; // 👈 이 줄이 없으면 0개가 됩니다! 꼭 추가해 주세요.
    });
  };

  const filtered = useMemo(() => {
  const list = runFilter();
  return [...list].sort((a, b) => {
    if (sortBy === 'popular') {
      // 1순위: 우선 노출 점수(priority_score) 높은 순
      const scoreDiff = (b.priority_score ?? 0) - (a.priority_score ?? 0);
      if (scoreDiff !== 0) return scoreDiff;

      // 2순위: 찜 개수(bookmark_count) 많은 순
      const bookmarkDiff = (b.bookmark_count ?? 0) - (a.bookmark_count ?? 0);
      if (bookmarkDiff !== 0) return bookmarkDiff;

      // 3순위: 최신 등록(id 큰 순)
      return b.id - a.id;
    }
    return b.id - a.id;
  });
}, [validBenefits, onlyMatched, profile, query, cat, ageRange, incomeRange, selRegions, selStatuses, selSupports, sortBy]);

// 탭 분리: 핵심 추천(최대 30개) vs 전체 혜택
const displayedBenefits = useMemo(() => {
  return viewTab === 'recommended'
    ? filtered
        .filter((item) => item.is_featured || (item.region_score ?? 0) >= 80)
        .slice(0, 30)
    : filtered;
}, [filtered, viewTab]);

  // 0건일 때: 어떤 필터 하나만 풀면 결과가 가장 많이 나오는지 자동 계산
  const filterDiagnostics = useMemo(() => {
    if (filtered.length > 0) return [];

    const candidates: { label: string; count: number; onRemove: () => void }[] = [];
    const check = (label: string, key: Parameters<typeof runFilter>[0], onRemove: () => void) => {
      const count = runFilter(key).length;
      if (count > 0) candidates.push({ label, count, onRemove });
    };

    if (onlyMatched && profile) check('맞춤 조건만 보기', 'onlyMatched', () => setOnlyMatched(false));
    if (query.trim()) check(`검색어 "${query}"`, 'query', () => setQuery(''));
    if (cat !== '전체') check(`유형(${cat})`, 'cat', () => setCat('전체'));
    if (ageRange !== '전체') check('연령 조건', 'age', () => setAgeRange('전체'));
    if (incomeRange !== '전체') check('소득분위 조건', 'income', () => setIncomeRange('전체'));
    if (selRegions.length > 0) check('지역 조건', 'regions', () => setSelRegions([]));
    if (selStatuses.length > 0) check('신분·상황 조건', 'statuses', () => setSelStatuses([]));
    if (selSupports.length > 0) check('지원 형태 조건', 'supports', () => setSelSupports([]));

    return candidates.sort((a, b) => b.count - a.count);
  }, [filtered.length, benefits, onlyMatched, profile, query, cat, ageRange, incomeRange, selRegions, selStatuses, selSupports]);

  
  const matchedSum = matchedList.reduce((s, b) => s + (b.annual_value ?? 0), 0);
  const basketList = bookmarks.map((bm) => {
    const found = benefits.find((b) => b.id === bm.benefit_id);
    return found ? { ...found, is_applied: bm.is_applied } : null;
  }).filter(Boolean) as (Benefit & { is_applied: boolean })[];
  const basketSum = basketList.reduce((s, b) => s + (b.annual_value ?? 0), 0);
  const appliedCnt = basketList.filter((b) => b.is_applied).length;
  const hasUnpricedInBasket = basketList.some((b) => !b.annual_value || b.annual_value <= 0);

  const chips: { label: string; remove: () => void }[] = [];
  if (cat !== '전체') chips.push({ label: CATEGORIES.find((c) => c.value === cat)?.label || cat, remove: () => setCat('전체') });
  if (ageRange !== '전체') chips.push({ label: AGES.find((a) => a.value === ageRange)?.label || ageRange, remove: () => setAgeRange('전체') });
  if (incomeRange !== '전체') chips.push({ label: INCOMES.find((i) => i.value === incomeRange)?.label || incomeRange, remove: () => setIncomeRange('전체') });
  selRegions.forEach((r) => chips.push({ label: `지역: ${r}`, remove: () => setSelRegions((p) => p.filter((x) => x !== r)) }));
  selStatuses.forEach((s) => chips.push({ label: `신분: ${s}`, remove: () => setSelStatuses((p) => p.filter((x) => x !== s)) }));
  selSupports.forEach((t) => chips.push({ label: `형태: ${t}`, remove: () => setSelSupports((p) => p.filter((x) => x !== t)) }));

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1E1E24] pb-24">
      <header className="sticky top-0 z-30 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-[#ECE8E1]">
  <div className="max-w-6xl mx-auto px-3 sm:px-4 h-16 flex items-center justify-between gap-2">
    <div onClick={resetAll} className="flex items-center gap-1.5 sm:gap-2 cursor-pointer shrink-0">
      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-2xl bg-[#D93848] text-white flex items-center justify-center text-base sm:text-lg">🍒</div>
      <span className="font-extrabold text-base sm:text-lg whitespace-nowrap">체리피킹</span>
      <span className="hidden sm:inline text-xs font-semibold text-[#D93848] bg-[#FFF0F1] px-2 py-0.5 rounded-full">CherryPicking</span>
    </div>

    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
      <button
        onClick={() => setBasketOpen(true)}
        className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-2xl bg-white border border-[#ECE8E1] hover:border-[#D93848] text-xs sm:text-sm font-bold whitespace-nowrap"
      >
        <span>🍒 <span className="hidden sm:inline">체리 </span>바구니</span>
        <span className="px-1.5 sm:px-2 py-0.5 text-[11px] sm:text-xs rounded-full bg-[#D93848] text-white font-extrabold">
          {bookmarks.length}
        </span>
      </button>

      {user ? (
        <>
          <span className="hidden md:inline text-xs font-semibold text-gray-500 max-w-[140px] truncate">
            {user.email}
          </span>
          <button
            onClick={() => { setAuthTab('signup'); setAuthOpen(true); }}
            className="px-2.5 sm:px-4 py-2 rounded-2xl bg-[#2E8B57] text-white text-xs sm:text-sm font-bold whitespace-nowrap"
          >
            <span className="sm:hidden">설정</span>
            <span className="hidden sm:inline">내 맞춤설정</span>
          </button>
          <button
            onClick={async () => {
              await supabase.auth.signOut();
              setUser(null);
              setProfile(null);
              setBookmarks([]);
              setOnlyMatched(false);
            }}
            className="hidden sm:inline-block px-3 py-2 rounded-2xl bg-gray-200/70 text-gray-600 text-xs font-semibold whitespace-nowrap"
          >
            로그아웃
          </button>
        </>
      ) : (
        <button
          onClick={() => setShowAuth(true)}
          className="px-3 sm:px-4 py-2 rounded-2xl bg-[#D93848] text-white text-xs sm:text-sm font-bold whitespace-nowrap"
        >
          <span className="sm:hidden">로그인</span>
          <span className="hidden sm:inline">로그인 / 회원가입</span>
        </button>
      )}

      {/* 햄버거 메뉴 버튼 (☰) */}
      <button
        onClick={() => setMenuOpen(true)}
        aria-label="메뉴 열기"
        className="w-9 h-9 rounded-2xl hover:bg-gray-200/60 flex items-center justify-center transition shrink-0"
      >
        <div className="flex flex-col gap-1.5">
          <span className="block w-5 h-0.5 bg-gray-800 rounded-full" />
          <span className="block w-5 h-0.5 bg-gray-800 rounded-full" />
          <span className="block w-5 h-0.5 bg-gray-800 rounded-full" />
        </div>
      </button>
    </div>
  </div>
</header>
<SideMenu
  isOpen={menuOpen}
  onClose={() => setMenuOpen(false)}
  viewTab={viewTab}
  onSelectTab={(tab) => {
    setViewTab(tab);
    setVisibleCount(24);
  }}
  totalCount={filtered.length}
/>  

      <CherryMotionHero /> {/* [삭제 가능] 모션 히어로 */}
      <CherryPopularSection
        benefits={validBenefits}
        onSelect={(item) => setDetail(item)}
        onViewAll={() => {
         setCat('전체');
         document.getElementById('all-benefits')?.scrollIntoView({ behavior: 'smooth' });
       }}
     />


      <main className="max-w-6xl mx-auto px-4 pt-6">
        {!profile ? (
          <section className="rounded-3xl bg-gradient-to-br from-[#FFF2F3] via-white to-[#F2FBF6] border border-[#F3DCE0] p-6 sm:p-9 mb-7">
            <span className="inline-block px-3 py-1 rounded-full bg-white border border-[#F3DCE0] text-xs font-bold text-[#D93848] mb-3">✨ 전국민 · 2030 청년 & 대학생 맞춤 혜택 큐레이션</span>
            <h1 className="text-2xl sm:text-4xl font-extrabold leading-tight mb-3">
              숨어있는 복지 지원금과 학생 제휴,<br />내 조건에 딱 맞는 것만 <span className="text-[#D93848]">체리피킹</span> 하세요
            </h1>
            <p className="text-sm text-gray-600 mb-6">국가·지자체 지원금부터 편의시설, 대학생 무료 구독 이벤트까지 한곳에 모았습니다.</p>
            <div className="flex flex-wrap gap-2.5">
              <button onClick={() => { setAuthTab('signup'); setAuthOpen(true); }} className="px-5 py-3 rounded-2xl bg-[#D93848] text-white font-bold text-sm">🍒 회원가입하고 내 혜택 찾기</button>
              <button onClick={() => startDemo('student')} className="px-4 py-3 rounded-2xl bg-white border border-gray-200 hover:border-[#D93848] text-gray-700 font-bold text-xs sm:text-sm">🎓 24세 서울 대학생 체험</button>
              <button onClick={() => startDemo('worker')} className="px-4 py-3 rounded-2xl bg-white border border-gray-200 hover:border-[#2E8B57] text-gray-700 font-bold text-xs sm:text-sm">💼 28세 1인가구 직장인 체험</button>
            </div>
          </section>
        ) : (
          <section className="rounded-3xl bg-white border-2 border-[#2E8B57]/30 p-6 sm:p-8 mb-7 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="px-3 py-1 rounded-full bg-[#EBF7F0] text-[#2E8B57] text-xs font-extrabold">✓ 맞춤 분석 대시보드</span>
                <span className="text-xs font-semibold text-gray-500">만 {new Date().getFullYear() - profile.birthYear}세 · {profile.region} · 소득 {profile.incomeBracket}분위 · {profile.statuses.join(', ')}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold mb-1">
                <span className="text-[#D93848]">{profile.name}</span>님이 신청 가능한 혜택은 총 <span className="text-[#2E8B57] underline">{matchedList.length}개</span>입니다!
              </h2>
              <p className="text-sm text-gray-500">연간 약 <strong className="text-[#1E1E24]">{(matchedSum / 10000).toLocaleString()}만 원</strong> 상당의 현금 지원 및 구독료 절약 효과가 있어요.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setOnlyMatched(!onlyMatched)} className={`px-5 py-3 rounded-2xl text-sm font-extrabold ${onlyMatched ? 'bg-[#2E8B57] text-white' : 'bg-[#EBF7F0] text-[#2E8B57]'}`}>
                {onlyMatched ? '✓ 내 맞춤 혜택만 보는 중' : '내 맞춤 혜택만 보기'}
              </button>
              <button onClick={() => { setAuthTab('signup'); setAuthOpen(true); }} className="px-4 py-3 rounded-2xl bg-gray-100 text-gray-700 text-xs font-bold">조건 수정</button>
              {profile.isDemo && <button onClick={() => { setProfile(null); setOnlyMatched(false); }} className="px-3.5 py-3 rounded-2xl bg-gray-100 text-gray-500 text-xs font-semibold">체험 종료</button>}
            </div>
          </section>
        )}

        <section
  id="all-benefits"
  className="scroll-mt-24 bg-white rounded-3xl border border-[#ECE8E1] p-4 sm:p-6 mb-6 space-y-3 text-sm"
>
  {/* 검색창: text-base로 iOS 자동 확대 방지 */}
  <input
    type="text"
    value={query}
    onChange={(e) => setQuery(e.target.value)}
    placeholder="🔍 복지, 기업 할인, 편의시설 검색 (예: 월세, 노션, 교통비)"
    className="w-full px-4 py-3.5 rounded-2xl bg-[#FAF8F5] border border-[#E5E0D8] text-base sm:text-sm focus:outline-none focus:border-[#D93848]"
  />

  {/* 카테고리 탭: 모바일에서도 항상 노출 + 가로 스크롤 */}
  <div className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:flex-wrap md:overflow-visible">
    <span className="hidden md:inline-block w-28 font-extrabold text-gray-700 shrink-0">혜택 유형별</span>
    {CATEGORIES.map((o) => (
      <button
        key={o.value}
        onClick={() => setCat(o.value)}
        className={`shrink-0 px-3.5 py-1.5 rounded-full font-semibold transition ${
          cat === o.value ? 'bg-[#1E1E24] text-white' : 'bg-[#FAF8F5] text-gray-600'
        }`}
      >
        {o.label}
      </button>
    ))}
  </div>

  {/* 모바일 전용 필터 열기/접기 토글 버튼 */}
  <div className="md:hidden pt-1">
    <button
      type="button"
      onClick={() => setFiltersOpen((prev) => !prev)}
      className="w-full flex items-center justify-between px-4 py-2.5 rounded-2xl bg-[#FAF8F5] border border-[#ECE8E1] text-xs font-extrabold text-gray-700"
    >
      <span className="flex items-center gap-1.5">
        <span>상세 필터</span>
        {chips.length > 0 && (
          <span className="px-2 py-0.5 rounded-full bg-[#D93848] text-white text-[11px]">
            {chips.length}개 적용중
          </span>
        )}
      </span>
      <span>{filtersOpen ? '접기 ▲' : '열기 ▼'}</span>
    </button>
  </div>

  {/* 상세 필터 영역: 모바일은 토글, 데스크탑(md:)은 항상 노출 */}
  <div className={`${filtersOpen ? 'block' : 'hidden'} md:block space-y-3.5 pt-2 md:pt-0`}>
    <div className="flex flex-col md:flex-row md:items-center gap-1.5">
      <span className="md:w-28 font-extrabold text-gray-700 text-xs md:text-sm shrink-0">연령별</span>
      <div className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:flex-wrap md:overflow-visible">
        {AGES.map((o) => (
          <button
            key={o.value}
            onClick={() => setAgeRange(o.value)}
            className={`shrink-0 px-3.5 py-1.5 rounded-full font-semibold ${
              ageRange === o.value ? 'bg-[#1E1E24] text-white' : 'bg-[#FAF8F5] text-gray-600'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>

    <div className="flex flex-col md:flex-row md:items-center gap-1.5">
      <span className="md:w-28 font-extrabold text-gray-700 text-xs md:text-sm shrink-0">소득분위별</span>
      <div className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:flex-wrap md:overflow-visible">
        {INCOMES.map((o) => (
          <button
            key={o.value}
            onClick={() => setIncomeRange(o.value)}
            className={`shrink-0 px-3.5 py-1.5 rounded-full font-semibold ${
              incomeRange === o.value ? 'bg-[#1E1E24] text-white' : 'bg-[#FAF8F5] text-gray-600'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>

    <hr className="border-[#F2EFE9]" />

    {[
      { title: '지역별', items: REGIONS, sel: selRegions, set: setSelRegions },
      { title: '신분·상황', items: STATUSES, sel: selStatuses, set: setSelStatuses },
      { title: '지원 형태', items: SUPPORTS, sel: selSupports, set: setSelSupports },
    ].map((row) => (
      <div key={row.title} className="flex flex-col md:flex-row md:items-center gap-1.5">
        <div className="md:w-28 flex items-center gap-1 shrink-0">
          <span className="font-extrabold text-gray-700 text-xs md:text-sm">{row.title}</span>
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FFF0F1] text-[#D93848]">중복선택</span>
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:flex-wrap md:overflow-visible">
          <button
            onClick={() => row.set([])}
            className={`shrink-0 px-3.5 py-1.5 rounded-full font-semibold border ${
              row.sel.length === 0
                ? 'bg-[#D93848] text-white border-[#D93848]'
                : 'bg-white text-gray-600 border-gray-200'
            }`}
          >
            전체
          </button>
          {row.items.map((v) => {
            const on = row.sel.includes(v);
            return (
              <button
                key={v}
                onClick={() => toggleArr(row.sel, row.set, v)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full font-semibold border ${
                  on
                    ? 'bg-[#FFF0F1] text-[#D93848] border-[#D93848]'
                    : 'bg-white text-gray-600 border-gray-200'
                }`}
              >
                {on ? `✓ ${v}` : v}
              </button>
            );
          })}
        </div>
      </div>
    ))}
  </div>
</section>

        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-extrabold text-lg">총 <span className="text-[#D93848]">{filtered.length}</span>개의 혜택</span>
            {chips.map((c) => (
              <span key={c.label} className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white border border-[#D93848]/30 text-xs font-bold text-[#D93848]">
                {c.label} <button onClick={c.remove}>×</button>
              </span>
            ))}
            {(chips.length > 0 || query || onlyMatched) && <button onClick={resetAll} className="text-xs font-semibold text-gray-500 underline ml-1">전체 초기화</button>}
          </div>

          <div className="inline-flex rounded-full bg-white border border-[#ECE8E1] p-1 text-xs font-bold">
            <button
              onClick={() => setSortBy('latest')}
              className={`px-3.5 py-1.5 rounded-full transition ${sortBy === 'latest' ? 'bg-[#1E1E24] text-white' : 'text-gray-500 hover:text-gray-800'}`}
            >
              최신순
            </button>
            <button
              onClick={() => setSortBy('popular')}
              className={`px-3.5 py-1.5 rounded-full transition ${sortBy === 'popular' ? 'bg-[#D93848] text-white' : 'text-gray-500 hover:text-gray-800'}`}
            >
              인기순
            </button>
          </div>
        </div>
{filtered.length === 0 ? (
  <div className="py-12 px-6 text-center rounded-3xl bg-white border border-[#ECE8E1]">
    <p className="text-base font-bold text-[#2D2A26] mb-1">
      선택한 조건에 맞는 혜택이 없어요.
    </p>
    <p className="text-sm text-[#6B655E] mb-5">
      아래 조건 하나만 풀면 바로 혜택을 찾을 수 있습니다.
    </p>

    {filterDiagnostics.length > 0 && (
      <div className="flex flex-wrap justify-center gap-2 mb-4">
        {filterDiagnostics.slice(0, 2).map((sug) => (
          <button
            key={sug.label}
            onClick={sug.onRemove}
            className="px-4 py-2 rounded-full text-xs font-bold bg-[#FFF1F2] text-[#D93848] border border-[#FECDD3] hover:bg-[#FFE4E6] transition"
          >
            {sug.label}만 풀고 {sug.count}개 보기
          </button>
        ))}
      </div>
    )}

    <button
      onClick={() => {
        setQuery('');
        setCat('전체');
        setAgeRange('전체');
        setIncomeRange('전체');
        setSelRegions([]);
        setSelStatuses([]);
        setSelSupports([]);
        setOnlyMatched(false);
      }}
      className="px-5 py-2.5 rounded-full text-xs font-bold bg-[#2D2A26] text-white"
    >
      전체 필터 초기화
    </button>
  </div>
) : (
  <>
    {/* 핵심 추천 / 전체 혜택 탭 */}
    <div className="flex gap-2 mb-4">
      <button
        onClick={() => {
          setViewTab('recommended');
          setVisibleCount(24);
        }}
        className={`px-4 py-2 rounded-full text-sm font-semibold transition ${
          viewTab === 'recommended'
            ? 'bg-[#D93848] text-white'
            : 'bg-gray-100 text-gray-600'
        }`}
      >
        핵심 추천
      </button>
      <button
        onClick={() => {
          setViewTab('all');
          setVisibleCount(24);
        }}
        className={`px-4 py-2 rounded-full text-sm font-semibold transition ${
          viewTab === 'all'
            ? 'bg-[#D93848] text-white'
            : 'bg-gray-100 text-gray-600'
        }`}
      >
        전체 혜택 ({filtered.length})
      </button>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      {displayedBenefits.slice(0, visibleCount).map((item) => {
  const saved = bookmarks.some((b) => b.benefit_id === item.id);
  const ok = isEligible(item, profile);
  const dday = getDeadlineBadge(item);
  const highlight = getBenefitHighlight(item);

  return (
    <div
      key={item.id}
      onClick={() => setDetail(item)}
      className="bg-white rounded-3xl border border-[#ECE8E1] hover:border-[#D93848]/50 hover:shadow-lg transition-all duration-200 ease-out hover:-translate-y-1 active:translate-y-0 p-6 flex flex-col justify-between cursor-pointer"
    >
      <div>
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-[#FFF0F1] text-[#D93848]">{item.category}</span>
            {dday && (
              <span className={`text-xs font-extrabold px-2.5 py-1 rounded-full ${dday.className}`}>
                {dday.label}
              </span>
            )}
            {item.tag && <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-gray-100 text-gray-600">#{item.tag}</span>}
            {ok && <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-[#EBF7F0] text-[#2E8B57]">✓ 내 맞춤</span>}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {isAdmin && (
              <button
                onClick={(e) => handleHideBenefit(e, item.id)}
                className="px-2 py-1 rounded-lg bg-gray-100 hover:bg-red-100 text-[11px] font-bold text-gray-500 hover:text-red-600 transition"
              >
                숨기기
              </button>
            )}
            <button
              onClick={(e) => toggleBookmark(e, item.id)}
              className={`w-9 h-9 rounded-full flex items-center justify-center text-lg ${saved ? 'bg-[#FFF0F1] text-[#D93848]' : 'bg-[#FAF8F5] text-gray-400'}`}
            >
              {saved ? '♥' : '♡'}
            </button>
          </div>
        </div>

        <p className="text-xs font-semibold text-gray-400 mb-1">{item.provider}</p>
        {item.target_badge && item.target_badge !== '일반 청년' && (
          <span className="inline-block mb-1.5 px-2 py-0.5 text-xs font-medium rounded-md bg-amber-100 text-amber-800">
            {item.target_badge}
          </span>
        )}
        <h3 className="font-extrabold text-lg mb-1.5">{item.title}</h3>
        <p className="text-sm font-extrabold text-[#D93848] mb-2">
          {highlight}
        </p>
        <p className="text-sm text-gray-600 mb-4 line-clamp-2">{item.description}</p>
      </div>

      <div>
        <div className="flex flex-wrap gap-1.5 mb-4">
          {item.regions.map((r) => <span key={r} className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#FAF8F5] border border-[#ECE8E1]">📍 {r}</span>)}
          {item.target_statuses.slice(0, 3).map((s) => <span key={s} className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#FAF8F5] border border-[#ECE8E1]">{s}</span>)}
        </div>
        <div className="pt-3.5 border-t border-[#F2EFE9] flex items-center justify-between">
          <span className={`text-sm font-extrabold ${highlight !== '조건별 상이' ? 'text-[#2E8B57]' : 'text-[#6B655E]'}`}>
            {highlight}
          </span>
          <span className="text-xs font-bold text-[#D93848]">자세히 보기 →</span>
        </div>
      </div>
    </div>
  );
})}
    </div>
  </>
)}
        
        {displayedBenefits.length > 24 && (
  <div className="mt-8 flex justify-center gap-3">
    {visibleCount < displayedBenefits.length && (
      <button
        onClick={() => setVisibleCount((prev) => prev + 24)}
        className="rounded-full bg-[#D93848] px-7 py-3.5 font-extrabold text-white shadow-sm hover:bg-[#b82d3b] transition"
      >
        혜택 더보기 ({Math.min(visibleCount, displayedBenefits.length)} / {displayedBenefits.length}개)
      </button>
    )}

    {visibleCount > 24 && (
      <button
                onClick={() => setVisibleCount((prev) => Math.max(24, prev - 24))}
                className="rounded-full bg-white border border-[#E5E0D8] px-6 py-3.5 font-extrabold text-gray-700 shadow-sm hover:bg-[#FAF8F5] transition"
              >
                접기 ↑
              </button>
            )}
          </div>
        )}
  
        
      </main>

      {basketOpen && (
        <div onClick={() => setBasketOpen(false)} className="fixed inset-0 z-50 bg-black/40 flex justify-end">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[#FAF8F5] h-full p-6 overflow-y-auto">
            <div className="flex justify-between items-center pb-4 border-b border-[#ECE8E1] mb-5">
              <h3 className="text-xl font-extrabold">🍒 나의 체리 바구니</h3>
              <button onClick={() => setBasketOpen(false)} className="text-2xl font-bold">×</button>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-[#ECE8E1] mb-5">
              <div className="flex justify-between text-sm mb-2"><span>담은 혜택 총 가치</span><span className="font-extrabold text-[#2E8B57]">연 {(basketSum / 10000).toLocaleString()}만 원</span></div>
              <div className="flex justify-between text-xs text-gray-500 mb-1.5"><span>신청 완료 체크리스트</span><span className="font-bold text-[#D93848]">{appliedCnt} / {basketList.length}건 완료</span></div>
              <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden"><div className="h-full bg-[#2E8B57]" style={{ width: `${basketList.length ? (appliedCnt / basketList.length) * 100 : 0}%` }} /></div>
            </div>
            <div className="space-y-3">
              {basketList.map((item) => (
                <div key={item.id} className="bg-white rounded-2xl p-4 border border-[#ECE8E1]">
                  <div className="flex justify-between mb-2">
                    <h4 className={`font-bold text-sm ${item.is_applied ? 'line-through text-gray-400' : ''}`}>{item.title}</h4>
                    <button onClick={(e) => toggleBookmark(e, item.id)} className="text-xs text-gray-400">삭제</button>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-gray-100 text-xs">
                    <label className="flex items-center gap-1.5 font-bold cursor-pointer">
                      <input type="checkbox" checked={item.is_applied} onChange={() => toggleApplied(item.id, item.is_applied)} className="accent-[#2E8B57]" />
                      <span>{item.is_applied ? '신청 완료됨!' : '신청 완료 체크'}</span>
                    </label>
                    <a href={item.official_url} target="_blank" rel="noreferrer" className="font-bold text-[#D93848]">신청 링크 →</a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {authOpen && (
        <div onClick={() => setAuthOpen(false)} className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-extrabold">🍒 {user ? '내 맞춤 조건 수정' : '회원가입 & 맞춤설정'}</h3>
              <button onClick={() => setAuthOpen(false)} className="text-2xl font-bold">×</button>
            </div>
            {!user && (
              <div className="flex bg-[#FAF8F5] p-1 rounded-2xl mb-4 text-sm font-bold">
                <button type="button" onClick={() => setAuthTab('signup')} className={`flex-1 py-2 rounded-xl ${authTab === 'signup' ? 'bg-white text-[#D93848]' : 'text-gray-500'}`}>신규 가입</button>
                <button type="button" onClick={() => setAuthTab('login')} className={`flex-1 py-2 rounded-xl ${authTab === 'login' ? 'bg-white text-[#1E1E24]' : 'text-gray-500'}`}>기존 로그인</button>
              </div>
            )}
            {authTab === 'login' && !user ? (
              <form onSubmit={handleLogin} className="space-y-3 text-sm">
                <input type="email" 
                required 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                placeholder="이메일" 
                className="w-full border rounded-xl px-4 py-3 text-base sm:text-sm" />
                <input type="password" 
                required value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                placeholder="비밀번호(6자 이상)" 
                className="w-full border rounded-xl px-4 py-3 text-base sm:text-sm" />
                <button type="submit" className="w-full py-3.5 rounded-2xl bg-[#1E1E24] text-white font-bold">로그인하기</button>
              </form>
            ) : (
              <form onSubmit={handleSaveAccount} className="space-y-3 text-sm">
                {!user && (
                  <>
                    <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="이메일" className="w-full border rounded-xl px-3.5 py-2.5" />
                    <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="비밀번호(6자 이상)" className="w-full border rounded-xl px-3.5 py-2.5" />
                  </>
                )}
                <input type="text" 
                      value={nickname} 
                       onChange={(e) => setNickname(e.target.value)} 
                       placeholder="닉네임" 
                       className="w-full border rounded-xl px-3.5 py-2.5 text-base sm:text-sm" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" 
                         value={birthYear} 
                         onChange={(e) => setBirthYear(Number(e.target.value))} 
                         placeholder="출생연도" 
                         className="border rounded-xl px-3.5 py-2.5 text-base sm:text-sm" />
                  <select value={region} 
                          onChange={(e) => setRegion(e.target.value)} 
                          className="border rounded-xl px-3.5 py-2.5 bg-white text-base sm:text-sm">
                    <option value="서울">서울</option>
                    <option value="경기">경기</option>
                    <option value="전국">그 외 지역</option>
                  </select>
                </div>
                <input type="number" min={1} max={10} 
                       value={income} onChange={(e) => setIncome(Number(e.target.value))} 
                       placeholder="소득분위 (1~10)" 
                       className="w-full border rounded-xl px-3.5 py-2.5 text-base sm:text-sm" />
                <div className="flex flex-wrap gap-1.5">
                  {STATUSES.map((s) => (
                    <button key={s} type="button" onClick={() => toggleArr(statuses, setStatuses, s)} className={`px-3 py-1.5 rounded-full text-xs font-bold border ${statuses.includes(s) ? 'bg-[#D93848] text-white border-[#D93848]' : 'bg-gray-50 text-gray-600'}`}>{s}</button>
                  ))}
                </div>
                <button type="submit" className="w-full py-3.5 rounded-2xl bg-[#D93848] text-white font-extrabold">저장하고 내 맞춤 혜택 보기</button>
              </form>
            )}
          </div>
        </div>
      )}

      {detail && (
        <div onClick={() => setDetail(null)} className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl">
            <div className="flex justify-between mb-3">
              <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-[#FFF0F1] text-[#D93848]">{detail.category}</span>
              <button onClick={() => setDetail(null)} className="text-2xl font-bold">×</button>
            </div>
            <p className="text-xs text-gray-400 font-bold mb-1">{detail.provider}</p>
            <h3 className="text-2xl font-extrabold mb-3">{detail.title}</h3>
            <p className="text-sm text-gray-600 mb-5">{detail.description}</p>
            <div className="bg-[#FAF8F5] rounded-2xl p-4 space-y-2 text-sm mb-6">
              <div className="flex justify-between"><span className="text-gray-500">연령</span><span className="font-bold">만 {detail.min_age}세 ~ {detail.max_age >= 99 ? '제한없음' : `${detail.max_age}세`}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">소득</span><span className="font-bold">{detail.max_income_bracket >= 99 ? '소득 무관' : `${detail.max_income_bracket}분위 이하`}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">지역</span><span className="font-bold">{detail.regions.join(', ')}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">신청기간</span><span className="font-bold">{detail.apply_period}</span></div>
            </div>
            <div className="flex gap-2">
              <button onClick={(e) => toggleBookmark(e, detail.id)} className="px-4 py-3.5 rounded-2xl font-extrabold text-sm border">
                {bookmarks.some((b) => b.benefit_id === detail.id) ? '♥ 담기 완료' : '♡ 바구니 담기'}
              </button>
              <a href={detail.official_url} target="_blank" rel="noreferrer" className="flex-1 text-center py-3.5 rounded-2xl bg-[#D93848] text-white font-extrabold text-sm">공식 신청 사이트로 이동 →</a>
            </div>
          </div>
        </div>
      )}
      {showAuth && (
       <AuthModal
        supabase={supabase}
        onClose={() => setShowAuth(false)}
        onSuccess={(mode) => {
         if (mode === 'signup') {
          setAuthTab('signup');
          setAuthOpen(true);
        }
      }}
    />
  )}
    </div>
  );
}