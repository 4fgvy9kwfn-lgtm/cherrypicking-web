'use client';

import { useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';

interface AuthModalProps {
  supabase: SupabaseClient;
  onClose: () => void;
  onSuccess: (mode: 'login' | 'signup') => void;
}

export default function AuthModal({ supabase, onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({
          email,
          password,
        });
        if (error) throw error;
        setMessage('회원가입이 완료되었습니다! 바로 로그인됩니다.');
        onSuccess('signup');
        onClose();
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        onSuccess('login');
        onClose();
      }
    } catch (err: any) {
      setMessage(err.message || '오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-[#2D2A26]">
            {mode === 'login' ? '로그인' : '이메일 회원가입'}
          </h2>
          <button
            onClick={onClose}
            className="text-sm font-bold text-gray-400 hover:text-gray-600"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="email"
            required
            placeholder="이메일 주소"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-[#ECE8E1] px-4 py-2.5 text-sm outline-none focus:border-[#D93848]"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="비밀번호 (6자 이상)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-[#ECE8E1] px-4 py-2.5 text-sm outline-none focus:border-[#D93848]"
          />

          {message && (
            <p className="text-xs font-semibold text-[#D93848]">{message}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#D93848] py-2.5 text-sm font-bold text-white disabled:opacity-50"
          >
            {loading ? '처리 중...' : mode === 'login' ? '로그인' : '가입하기'}
          </button>
        </form>

        <div className="mt-4 text-center text-xs text-gray-500">
          {mode === 'login' ? (
            <>
              계정이 없으신가요?{' '}
              <button
                onClick={() => {
                  setMode('signup');
                  setMessage('');
                }}
                className="font-bold text-[#D93848] underline"
              >
                회원가입
              </button>
            </>
          ) : (
            <>
              이미 계정이 있으신가요?{' '}
              <button
                onClick={() => {
                  setMode('login');
                  setMessage('');
                }}
                className="font-bold text-[#D93848] underline"
              >
                로그인
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}