import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

function extractText(html: string) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 12000);
}

async function fetchGeminiWithRetry(prompt: string, apiKey: string) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;

  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' },
      }),
    });
    const data = await res.json();

    if (res.ok) return { ok: true as const, data };
    if (res.status !== 503 && res.status !== 429) {
      return { ok: false as const, message: data?.error?.message || 'API 오류가 발생했습니다.' };
    }

    await new Promise((r) => setTimeout(r, 1500));
  }

  return { ok: false as const, message: '구글 AI 서버가 계속 혼잡합니다. 10초 뒤 다시 눌러주세요.' };
}

export async function POST(req: Request) {
  const body = await req.json();

  if (body.password !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: '관리자 비밀번호가 일치하지 않습니다.' }, { status: 401 });
  }

  if (body.action === 'parse') {
    try {
      let plainText = (body.rawText || '').trim().slice(0, 12000);

      if (!plainText && body.url) {
        const pageRes = await fetch(body.url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
            'Accept-Language': 'ko-KR,ko;q=0.9',
          },
        });
        const html = await pageRes.text();
        plainText = extractText(html);
      }

      if (plainText.length < 30) {
        return NextResponse.json(
          { error: '사이트 보안으로 내용을 읽지 못했습니다. 해당 페이지에서 Cmd+A 후 복사해서 [본문 직접 붙여넣기] 칸에 넣고 다시 눌러주세요!' },
          { status: 400 }
        );
      }

      const cleanUrl = body.url ? body.url.split('?')[0] : '';

      const prompt = `다음 웹페이지 본문을 읽고 청년·대학생 혜택 정보를 JSON으로 추출해줘.
웹페이지 URL: ${cleanUrl}
본문: ${plainText}

[작성 규칙]
1. 외국계 기업·영문 서비스인 경우 검색이 잘 되도록 title과 provider에 영문과 한글 표기를 함께 적어줘. (예: "Apple(애플) 교육 할인 스토어", provider: "Apple(애플)")
2. 국내 기관·기업이면 일반 한글 명칭만 적어줘.

반드시 아래 JSON 형식으로만 응답해:
{
  "external_id": "corp_영문소문자식별자",
  "title": "혜택 제목 (35자 이내, 외국계 기업은 한·영 병기)",
  "provider": "기업 또는 기관명 (외국계 기업은 한·영 병기)",
  "category": "기업제휴 또는 편의시설 또는 복지 중 택1",
  "description": "핵심 혜택 요약 (45자 이내)",
  "min_age": 18,
  "max_age": 34,
  "max_income_bracket": 99,
  "regions": ["전국 또는 서울/경기/인천/부산/대구/광주/대전/울산/세종/강원/충북/충남/전북/전남/경북/경남/제주 중 해당 지역"],
  "target_statuses": ["대학생"],
  "support_types": ["무료이용·할인"],
  "annual_value": 100000,
  "tag": "핵심키워드1개(예: 소프트웨어)",
  "apply_period": "상시신청 또는 YYYYMMDD ~ YYYYMMDD",
  "is_always_open": true,
  "official_url": "${cleanUrl}"
}`;

      const aiResult = await fetchGeminiWithRetry(prompt, process.env.GEMINI_API_KEY!);
      if (!aiResult.ok) {
        return NextResponse.json({ error: `Gemini API 오류: ${aiResult.message}` }, { status: 500 });
      }

      const rawJson = aiResult.data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawJson) {
        return NextResponse.json({ error: 'AI 응답이 비어 있습니다. 다시 시도해 주세요.' }, { status: 500 });
      }

      return NextResponse.json({ data: JSON.parse(rawJson) });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : '알 수 없는 오류';
      return NextResponse.json({ error: `분석 실패 (${msg}). 본문을 직접 복사해 붙여넣어 보세요.` }, { status: 500 });
    }
  }

  if (body.action === 'save') {
    const cleanUrl = (body.benefit.official_url || '').split('?')[0];
    const benefitData = { ...body.benefit, official_url: cleanUrl };

    const { data: existing } = await supabase
      .from('benefits')
      .select('external_id')
      .or(`official_url.eq.${cleanUrl},title.eq.${benefitData.title}`)
      .limit(1)
      .maybeSingle();

    if (existing?.external_id) {
      benefitData.external_id = existing.external_id;
    }

    const { error } = await supabase
      .from('benefits')
      .upsert(benefitData, { onConflict: 'external_id' });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: '잘못된 요청입니다.' }, { status: 400 });
}
