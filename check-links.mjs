import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';

// 1. .env.local 파일에서 Supabase 접속 열쇠 읽어오기
function loadEnv() {
  if (!fs.existsSync('.env.local')) {
    throw new Error('.env.local 파일이 보이지 않아요. package.json이 있는 폴더에서 실행해 주세요.');
  }
  const lines = fs.readFileSync('.env.local', 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    }
  }
}

loadEnv();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('.env.local 안에 NEXT_PUBLIC_SUPABASE_URL 또는 ANON_KEY가 없어요.');
}

const supabase = createClient(supabaseUrl, supabaseKey);

// 2. 엑셀(CSV) 칸 안의 쉼표나 따옴표가 깨지지 않게 감싸주는 함수
function csvCell(value) {
  const s = String(value ?? '').replace(/\r?\n/g, ' ');
  return `"${s.replace(/"/g, '""')}"`;
}

// 3. 주소 1개가 실제로 열리는지 두드려보는 함수 (8초 제한)
async function checkUrl(rawUrl) {
  const url = (rawUrl || '').trim();
  if (!url) return { ok: false, status: 'EMPTY', reason: '링크가 비어 있음' };
  if (!/^https?:\/\//i.test(url)) return { ok: false, status: 'INVALID', reason: 'http로 시작하지 않음' };

  const tryFetch = async (method) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000); // 8초 지나면 포기
    try {
      const res = await fetch(url, {
        method,
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; LinkChecker/1.0)',
        },
      });
      return { res };
    } catch (err) {
      return { err };
    } finally {
      clearTimeout(timer);
    }
  };

  // 먼저 가볍게 HEAD로 물어보고, 막혀 있으면 GET으로 다시 확인
  let result = await tryFetch('HEAD');
  if (result.err || (result.res && [400, 403, 405, 501].includes(result.res.status))) {
    result = await tryFetch('GET');
  }

  if (result.err) {
    const msg = result.err.name === 'AbortError' ? '8초 시간 초과(응답 없음)' : '접속 실패(주소/서버 오류)';
    return { ok: false, status: 'ERR', reason: msg };
  }

  const code = result.res.status;
  if (code >= 200 && code < 400) {
    return { ok: true, status: String(code), reason: '' };
  }

  // 403은 정부 사이트가 자동 검사기를 잠깐 막은 경우도 많아서 따로 표시
  const note =
    code === 404 ? '없는 페이지(404)' :
    code === 410 ? '삭제된 페이지(410)' :
    code === 403 ? '접근 차단(직접 클릭 확인 필요)' :
    code >= 500 ? `서버 오류(${code})` : `응답 코드(${code})`;

  return { ok: false, status: String(code), reason: note };
}

async function main() {
  console.log('1) Supabase에서 활성 혜택 목록을 가져오는 중...');
  const PAGE_SIZE = 1000;
  let all = [];
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from('benefits')
      .select('id, title, official_url')
      .eq('is_active', true)
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw error;
    if (!data || data.length === 0) break;
    all = all.concat(data);
    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  console.log(`총 ${all.length}개의 혜택 링크 검사를 시작합니다. (동시 15개씩 진행)`);

  const broken = [];
  const CONCURRENCY = 15;
  let done = 0;

  for (let i = 0; i < all.length; i += CONCURRENCY) {
    const batch = all.slice(i, i + CONCURRENCY);
    const results = await Promise.all(
      batch.map(async (item) => {
        const check = await checkUrl(item.official_url);
        return { item, check };
      })
    );

    for (const { item, check } of results) {
      if (!check.ok) {
        broken.push([item.id, item.title, item.official_url, check.status, check.reason]);
      }
    }

    done += batch.length;
    if (done % 150 === 0 || done === all.length) {
      console.log(`진행률: ${done} / ${all.length} 완료 (문제 발견: ${broken.length}개)`);
    }
  }

  // 한글 안 깨지게 UTF-8 BOM(\uFEFF) 붙여서 저장
  const header = ['id', '제목', '링크', '상태코드', '문제이유'].map(csvCell).join(',');
  const rows = broken.map((r) => r.map(csvCell).join(','));
  const csv = '\uFEFF' + [header, ...rows].join('\n');

  fs.writeFileSync('broken-links.csv', csv, 'utf8');
  console.log(`\n끝났습니다! broken-links.csv 파일에 총 ${broken.length}개의 문제 링크를 저장했어요.`);
}

main().catch((err) => {
  console.error('에러 발생:', err.message);
});