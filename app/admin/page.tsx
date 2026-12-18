'use client';

import { useState } from 'react';

export default function AdminPage() {
  const [password, setPassword] = useState('');
  const [url, setUrl] = useState('');
  const [rawText, setRawText] = useState('');
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    external_id: 'corp_',
    title: '',
    provider: '',
    category: '기업제휴',
    description: '',
    min_age: 18,
    max_age: 34,
    max_income_bracket: 99,
    regions: '전국',
    target_statuses: '대학생',
    support_types: '무료이용·할인',
    annual_value: 0,
    tag: '',
    apply_period: '상시신청',
    is_always_open: true,
    official_url: '',
  });

  // URL 또는 붙여넣은 본문을 AI로 분석해 폼 자동 채우기
  async function handleAnalyze() {
    if (!password) return alert('관리자 비밀번호를 입력해 주세요.');
    if (!url && !rawText) return alert('URL 또는 본문 내용을 입력해 주세요.');
    setLoading(true);
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'parse', password, url, rawText }),
      });
      const json = await res.json();
      if (!res.ok) return alert(json.error);

      const d = json.data;
      setForm({
        ...d,
        regions: Array.isArray(d.regions) ? d.regions.join(', ') : d.regions,
        target_statuses: Array.isArray(d.target_statuses) ? d.target_statuses.join(', ') : d.target_statuses,
        support_types: Array.isArray(d.support_types) ? d.support_types.join(', ') : d.support_types,
      });
    } finally {
      setLoading(false);
    }
  }

  // 검토한 입력값을 DB에 최종 저장
  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!password) return alert('관리자 비밀번호를 입력해 주세요.');

    const payload = {
      ...form,
      min_age: Number(form.min_age),
      max_age: Number(form.max_age),
      max_income_bracket: Number(form.max_income_bracket),
      annual_value: Number(form.annual_value),
      regions: form.regions.split(',').map((s) => s.trim()).filter(Boolean),
      target_statuses: form.target_statuses.split(',').map((s) => s.trim()).filter(Boolean),
      support_types: form.support_types.split(',').map((s) => s.trim()).filter(Boolean),
    };

    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'save', password, benefit: payload }),
    });
    const json = await res.json();
    if (!res.ok) return alert('저장 실패: ' + json.error);

    alert('혜택이 성공적으로 등록되었습니다!');
    setUrl('');
    setRawText('');
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] py-10 px-4">
      <div className="max-w-2xl mx-auto bg-white rounded-3xl p-8 border border-[#ECE8E1] shadow-sm">
        <h1 className="text-2xl font-black text-[#1E1E24] mb-6">🍒 체리피킹 혜택 관리자 등록</h1>

        <div className="space-y-4 mb-8 p-5 rounded-2xl bg-[#FAF8F5] border border-[#ECE8E1]">
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">관리자 비밀번호</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder=".env.local에 설정한 비밀번호"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 bg-white text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">1) 기업·혜택 이벤트 URL</label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 bg-white text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">
              2) 본문 직접 붙여넣기 <span className="font-normal text-gray-400">(Adobe 등 차단된 사이트는 페이지에서 Cmd+A → Cmd+C 후 붙여넣기)</span>
            </label>
            <textarea
              rows={3}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="URL만으로 실패할 때 웹페이지 전체 글자를 복사해서 여기에 붙여넣으세요."
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300 bg-white text-sm"
            />
          </div>

          <button
            type="button"
            onClick={handleAnalyze}
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#1E1E24] text-white text-sm font-bold hover:opacity-90 disabled:opacity-50"
          >
            {loading ? 'AI 분석 중...' : '✨ AI 자동 채우기'}
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">고유 ID (corp_로 시작)</label>
              <input value={form.external_id} onChange={(e) => setForm({ ...form, external_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border" required />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">카테고리</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 rounded-xl border bg-white">
                <option value="기업제휴">기업제휴</option>
                <option value="편의시설">편의시설</option>
                <option value="복지">복지</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">혜택 제목</label>
              <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 rounded-xl border" required />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">제공 기업/기관</label>
              <input value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value })} className="w-full px-3 py-2 rounded-xl border" required />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">한 줄 설명</label>
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border" required />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">지역 (쉼표 구분)</label>
              <input value={form.regions} onChange={(e) => setForm({ ...form, regions: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">대상 (쉼표 구분)</label>
              <input value={form.target_statuses} onChange={(e) => setForm({ ...form, target_statuses: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">태그 (1개)</label>
              <input value={form.tag} onChange={(e) => setForm({ ...form, tag: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">신청 기간</label>
              <input value={form.apply_period} onChange={(e) => setForm({ ...form, apply_period: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">예상 연간 혜택가(원)</label>
              <input type="number" value={form.annual_value} onChange={(e) => setForm({ ...form, annual_value: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">공식 신청 링크</label>
            <input type="url" value={form.official_url} onChange={(e) => setForm({ ...form, official_url: e.target.value })} className="w-full px-3 py-2 rounded-xl border" required />
          </div>

          <button type="submit" className="w-full py-3.5 rounded-full bg-[#D93848] text-white font-extrabold hover:bg-[#b82d3b] transition mt-4">
            DB에 혜택 등록하기
          </button>
        </form>
      </div>
    </div>
  );
}
