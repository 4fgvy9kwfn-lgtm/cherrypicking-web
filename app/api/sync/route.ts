import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const YOUTH_KEYWORDS = ['청년', '대학생', '대학', '취업', '구직', '월세', '장학', '사회초년'];

// 1. 행정안전부 보조금24 수집 함수
async function fetchGov24(apiKey: string | undefined, page: string) {
  if (!apiKey) return [];
  const url = `https://api.odcloud.kr/api/gov24/v3/serviceList?page=${page}&perPage=500&serviceKey=${apiKey}`;
  const res = await fetch(url);
  const json = await res.json();
  const items = json.data || [];

  return items
    .filter((item: any) => {
      const text = `${item['서비스명']} ${item['서비스목적요약']} ${item['지원대상']}`;
      return YOUTH_KEYWORDS.some((kw) => text.includes(kw));
    })
    .map((item: any) => {
      const org = item['소관기관명'] || '공공기관';
      const regions = org.includes('서울') ? ['서울'] : org.includes('경기') ? ['경기'] : ['전국'];
      const period = item['신청기한'] || '상시신청';

      return {
        external_id: `gov24_${item['서비스ID']}`,
        title: item['서비스명'],
        provider: org,
        category: '복지',
        description: item['서비스목적요약'] || '상세 내용은 공식 홈페이지에서 확인하세요.',
        min_age: 19,
        max_age: 34,
        max_income_bracket: 99,
        regions,
        target_statuses: ['대학생', '취준생', '직장인'],
        support_types: ['현금·바우처'],
        annual_value: 500000,
        tag: item['서비스분야'] || '정부지원',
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

  const parsed = list.map((item: any, idx: number) => {
    const org = item.sprvsnInstCdNm || item.operInstCdNm || item.cnsgNmor || '온통청년';
    const regions = org.includes('서울') ? ['서울'] : org.includes('경기') ? ['경기'] : ['전국'];
    const period = item.aplyYmd || item.bizPrdEtcCn || item.rqutPrdCn || '상시신청';

    return {
      external_id: `youth_${item.plcyNo || item.bizId || `${page}_${idx}`}`,
      title: item.plcyNm || item.polyBizSjnm || '청년 지원 정책',
      provider: org,
      category: '복지',
      description: item.plcyExplnCn || item.plcySprtCn || item.polyItcnCn || '상세 내용은 온통청년에서 확인하세요.',
      min_age: Number(item.sprtTrgtMinAge) || 19,
      max_age: Number(item.sprtTrgtMaxAge) || 34,
      max_income_bracket: 99,
      regions,
      target_statuses: ['대학생', '취준생', '직장인'],
      support_types: ['현금·바우처'],
      annual_value: 600000,
      tag: item.lclsfNm || item.mclsfNm || item.plcyTpNm || '청년정책',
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
  // 저장 직전에 모든 항목의 regions를 짧은 약칭으로 일괄 통일
  const normalizedBenefits = allBenefits.map((b) => ({
    ...b,
    regions: Array.isArray(b.regions)
      ? b.regions.map((r: string) => normalizeRegion(r))
      : [normalizeRegion(b.regions || '')],
  }));

  const { error } = await supabase
    .from('benefits')
    .upsert(normalizedBenefits, { onConflict: 'external_id' });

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
// API에서 내려온 긴 지역명을 체리피킹 필터용 약칭으로 바꾸는 함수
function normalizeRegion(raw: string): string {
  const map: Record<string, string> = {
    서울: '서울', 경기: '경기', 인천: '인천',
    부산: '부산', 대구: '대구', 광주: '광주',
    대전: '대전', 울산: '울산', 세종: '세종',
    강원: '강원',
    충청북: '충북', 충북: '충북',
    충청남: '충남', 충남: '충남',
    전라북: '전북', 전북: '전북',
    전라남: '전남', 전남: '전남',
    경상북: '경북', 경북: '경북',
    경상남: '경남', 경남: '경남',
    제주: '제주',
  };

  for (const [key, shortName] of Object.entries(map)) {
    if (raw.includes(key)) return shortName;
  }
  return '전국';
}