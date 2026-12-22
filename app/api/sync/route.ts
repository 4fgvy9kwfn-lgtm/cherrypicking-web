import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const YOUTH_KEYWORDS = ['청년', '대학생', '대학', '취업', '구직', '월세', '장학', '사회초년'];

// 1. 17개 시·도 지역 추출 함수 (기관명 기준)
const REGION_MAP: [string, string[]][] = [
  ['서울', ['서울']],
  ['경기', ['경기']],
  ['인천', ['인천']],
  ['부산', ['부산']],
  ['대구', ['대구']],
  ['광주', ['광주']],
  ['대전', ['대전']],
  ['울산', ['울산']],
  ['세종', ['세종']],
  ['강원', ['강원']],
  ['충북', ['충북', '충청북도']],
  ['충남', ['충남', '충청남도']],
  ['전북', ['전북', '전라북도']],
  ['전남', ['전남', '전라남도']],
  ['경북', ['경북', '경상북도']],
  ['경남', ['경남', '경상남도']],
  ['제주', ['제주']],
];

function extractRegions(org: string, title = ''): string[] {
  const text = `${org} ${title}`;
  for (const [region, keywords] of REGION_MAP) {
    if (keywords.some((kw) => text.includes(kw))) return [region];
  }
  return ['전국'];
}

// 2. 태그 중복 제거 함수 ("일자리,일자리" -> "일자리")
function normalizeTag(raw: string | undefined, fallback: string): string {
  if (!raw) return fallback;
  const unique = Array.from(
    new Set(
      raw
        .split(/[,/·]/)
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );
  return unique.length > 0 ? unique.join('·') : fallback;
}

// 3. 신분·지원 형태 키워드 자동 분류 (하드코딩 제거)
function extractStatuses(text: string): string[] {
  const statuses: string[] = [];
  if (/대학생|재학생|학자금|휴학생|대학원/.test(text)) statuses.push('대학생');
  if (/취준|구직|미취업|취업준비|채용|인턴|면접/.test(text)) statuses.push('취준생');
  if (/직장인|재직자|근로자|중소기업 청년|재직/.test(text)) statuses.push('직장인');
  if (/1인가구|1인 가구|독립/.test(text)) statuses.push('1인가구');
  return statuses.length > 0 ? statuses : ['대학생', '취준생', '직장인'];
}

function extractSupportTypes(text: string): string[] {
  const types: string[] = [];
  if (/지원금|수당|바우처|장학금|보조금|지급|쿠폰|포인트/.test(text)) types.push('현금·바우처');
  if (/대출|융자|이자|보증|금리|적금|자산형성/.test(text)) types.push('금융·대출');
  if (/무료|할인|구독|이용권|패스/.test(text)) types.push('무료구독·할인');
  if (/공간|시설|센터|스터디|공유|입주|기숙사|주택/.test(text)) types.push('공간·시설이용');
  return types.length > 0 ? types : ['현금·바우처'];
}

// 4. 기업·사업자 전용 공고 제외 필터
const EXCLUDE_KEYWORDS = ['근로환경', '기업지원', '고용환경개선', '인력난', '사업자 대상', '법인', '협회 지원'];

function isPersonalYouthBenefit(title: string, desc: string, target: string): boolean {
  const full = `${title} ${desc} ${target}`;
  if (EXCLUDE_KEYWORDS.some((kw) => full.includes(kw))) return false;
  return true;
}

// 5. 텍스트에서 실제 연간 금액 추출 (없으면 0 -> 화면에서 '조건별 상이' 처리)
function extractAnnualValue(text: string): number {
  if (!text) return 0;
  const monthlyMatch = text.match(/월\s*최대?\s*([0-9,]+)\s*만\s*원/);
  if (monthlyMatch) {
    const amount = Number(monthlyMatch[1].replace(/,/g, ''));
    if (amount > 0 && amount <= 500) return amount * 10000 * 12;
  }
  const yearlyMatch = text.match(/연\s*최대?\s*([0-9,]+)\s*만\s*원/);
  if (yearlyMatch) {
    const amount = Number(yearlyMatch[1].replace(/,/g, ''));
    if (amount > 0 && amount <= 5000) return amount * 10000;
  }
  return 0;
}

// 1. 행정안전부 보조금24 수집 함수
async function fetchGov24(apiKey: string | undefined, page: string) {
  if (!apiKey) return [];
  const url = `https://api.odcloud.kr/api/gov24/v3/serviceList?page=${page}&perPage=500&serviceKey=${apiKey}`;
  const res = await fetch(url);
  const json = await res.json();
  const items = json.data || [];

  return items
    .filter((item: any) => {
      const title = item['서비스명'] || '';
      const desc = item['서비스목적요약'] || '';
      const target = item['지원대상'] || '';
      const text = `${title} ${desc} ${target}`;
      return (
        YOUTH_KEYWORDS.some((kw) => text.includes(kw)) &&
        isPersonalYouthBenefit(title, desc, target)
      );
    })
    .map((item: any) => {
      const org = item['소관기관명'] || '공공기관';
      const title = item['서비스명'] || '';
      const desc = item['서비스목적요약'] || '상세 내용은 공식 홈페이지에서 확인하세요.';
      const target = item['지원대상'] || '';
      const supportContent = item['지원내용'] || desc;
      const period = item['신청기한'] || '상시신청';

      return {
        external_id: `gov24_${item['서비스ID']}`,
        title,
        provider: org,
        category: '복지',
        description: desc,
        min_age: 19,
        max_age: 34,
        max_income_bracket: 99,
        regions: extractRegions(org, title),
        target_statuses: extractStatuses(`${title} ${desc} ${target}`),
        support_types: extractSupportTypes(`${title} ${supportContent}`),
        annual_value: extractAnnualValue(supportContent),
        tag: normalizeTag(item['서비스분야'], '정부지원'),
        apply_period: period,
        is_always_open: period.includes('상시'),
        official_url: item['상세조회URL'] || 'https://www.gov.kr',
      };
    });
}

// 2. 온통청년 청년정책 수집 함수
async function fetchYouthCenter(apiKey: string | undefined, page: string) {
  if (!apiKey) return { items: [], debug: 'YOUTH_CENTER_API_KEY가 없습니다.' };

  const params = new URLSearchParams({
    apiKeyNm: apiKey.trim(),
    pageNum: page,
    pageSize: '1000',
    rtnType: 'json',
  });

  const url = `https://www.youthcenter.go.kr/go/ythip/getPlcy?${params.toString()}`;
  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'Mozilla/5.0',
    },
  });

  const text = await res.text();
  let json: any;
  try {
    json = JSON.parse(text);
  } catch {
    return { items: [], debug: `JSON 변환 실패: ${text.slice(0, 200)}` };
  }

  const list =
    json?.result?.youthPolicyList ||
    json?.youthPolicyList ||
    json?.result?.list ||
    json?.data ||
    [];

  if (!Array.isArray(list) || list.length === 0) {
    return { items: [], debug: '더 이상 불러올 데이터가 없습니다.' };
  }

  const parsed = list
    .filter((item: any) =>
      isPersonalYouthBenefit(
        item.plcyNm || item.polyBizSjnm || '',
        item.plcyExplnCn || item.plcySprtCn || '',
        item.sprtTrgtCn || ''
      )
    )
    .map((item: any, idx: number) => {
      const org = item.sprvsnInstCdNm || item.operInstCdNm || item.cnsgNmor || '온통청년';
      const title = item.plcyNm || item.polyBizSjnm || '청년 지원 정책';
      const desc = item.plcyExplnCn || item.plcySprtCn || item.polyItcnCn || '상세 내용은 온통청년에서 확인하세요.';
      const supportContent = item.plcySprtCn || desc;
      const period = item.aplyYmd || item.bizPrdEtcCn || item.rqutPrdCn || '상시신청';

      return {
        external_id: `youth_${item.plcyNo || item.bizId || `${page}_${idx}`}`,
        title,
        provider: org,
        category: '복지',
        description: desc,
        min_age: Number(item.sprtTrgtMinAge) || 19,
        max_age: Number(item.sprtTrgtMaxAge) || 34,
        max_income_bracket: 99,
        regions: extractRegions(org, title),
        target_statuses: extractStatuses(`${title} ${desc} ${item.sprtTrgtCn || ''}`),
        support_types: extractSupportTypes(`${title} ${supportContent}`),
        annual_value: extractAnnualValue(supportContent),
        tag: normalizeTag(item.lclsfNm || item.mclsfNm || item.plcyTpNm, '청년정책'),
        apply_period: period,
        is_always_open: period.includes('상시') || !item.aplyYmd,
        official_url: item.aplyUrlAddr || item.refUrlAddr1 || 'https://www.youthcenter.go.kr',
      };
    });

  return { items: parsed, debug: '성공' };
}

export async function GET(request: NextRequest) {
  try {
    const page = request.nextUrl.searchParams.get('page') || '1';

    const [govResult, youthResult] = await Promise.allSettled([
      fetchGov24(process.env.PUBLIC_DATA_API_KEY, page),
      fetchYouthCenter(process.env.YOUTH_CENTER_API_KEY, page),
    ]);

    const govBenefits = govResult.status === 'fulfilled' ? govResult.value : [];
    const youthData =
      youthResult.status === 'fulfilled'
        ? youthResult.value
        : { items: [], debug: String(youthResult.reason) };

    const allBenefits = [...govBenefits, ...youthData.items];

    if (allBenefits.length > 0) {
      const { error } = await supabase
        .from('benefits')
        .upsert(allBenefits, { onConflict: 'external_id' });

      if (error) throw error;
    }

    return NextResponse.json({
      success: true,
      page: Number(page),
      gov24Count: govBenefits.length,
      youthCenterCount: youthData.items.length,
      youthDebug: youthData.debug,
      totalSaved: allBenefits.length,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}