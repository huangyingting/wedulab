'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { Suspense, useEffect, useState } from 'react';

interface InvitePreview {
  valid: boolean;
  reason?: string;
  code?: string;
  role?: string;
  email?: string | null;
  note?: string | null;
  expiresAt?: string;
}

export function InviteRegistrationForm({ initialCode = '' }: { initialCode?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const codeFromQuery = searchParams.get('code') || initialCode;

  const [code, setCode] = useState(codeFromQuery);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [checkingCode, setCheckingCode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const trimmed = code.trim();
    if (trimmed.length < 4) {
      setPreview(null);
      return;
    }
    const timer = setTimeout(async () => {
      setCheckingCode(true);
      try {
        const res = await fetch(
          `/api/invitations/validate?code=${encodeURIComponent(trimmed)}${
            email ? `&email=${encodeURIComponent(email)}` : ''
          }`
        );
        const data = await res.json();
        setPreview(data);
        if (data.valid && data.email && !email) {
          setEmail(data.email);
        }
      } catch {
        setPreview(null);
      } finally {
        setCheckingCode(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [code, email]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: code.trim(),
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || '注册失败，请检查邀请码与填写信息。');
        setSubmitting(false);
        return;
      }

      // Sign in automatically after successful invitation redemption
      const loginRes = await signIn('credentials', {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });

      if (loginRes?.ok) {
        router.push('/workspace');
        router.refresh();
      } else {
        router.push('/login');
      }
    } catch {
      setError('网络请求异常，请稍后重试。');
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <div className="mb-6 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 text-slate-900">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0092c7] text-base font-bold text-white">
            W
          </span>
          <div>
            <span className="text-lg font-bold tracking-tight">
              WEDU<span className="text-[#0092c7]">LAB</span>
            </span>
            <span className="block text-xs text-slate-500">
              受邀准入 · 单次有效邀请码注册
            </span>
          </div>
        </Link>
        <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-700">
          INVITE ONLY
        </span>
      </div>

      <h1 className="text-xl font-bold text-slate-900">受邀注册新账号</h1>
      <p className="mt-1 text-sm text-slate-600">
        本平台采用严格邀请制注册。请输入管理员签发的单次有效邀请码完成账号激活。
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="register-code"
            className="block text-xs font-semibold text-slate-700"
          >
            单次邀请码 <span className="text-rose-500">*</span>
          </label>
          <input
            id="register-code"
            name="code"
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="WEDU-XXXX-XXXX"
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm uppercase tracking-wider text-slate-900 focus:border-[#0092c7] focus:outline-none"
          />
          {checkingCode && (
            <p className="mt-1 text-xs text-slate-400">正在核验邀请码状态…</p>
          )}
          {preview && !checkingCode && (
            <div
              data-testid="invite-validation-banner"
              className={`mt-2 rounded-xl border px-3 py-2 text-xs ${
                preview.valid
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
              }`}
            >
              {preview.valid ? (
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span>
                    ✓ 邀请码有效 · 授予角色：<strong>{preview.role}</strong>
                  </span>
                  {preview.expiresAt && (
                    <span className="text-[11px] opacity-80">
                      有效期至 {new Date(preview.expiresAt).toLocaleDateString('zh-CN')}
                    </span>
                  )}
                </div>
              ) : (
                <span>✕ {preview.reason}</span>
              )}
            </div>
          )}
        </div>

        <div>
          <label
            htmlFor="register-name"
            className="block text-xs font-semibold text-slate-700"
          >
            姓名 / 教师或学生称呼 <span className="text-rose-500">*</span>
          </label>
          <input
            id="register-name"
            name="name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="例如：张老师 / 李同学"
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0092c7] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="register-email"
            className="block text-xs font-semibold text-slate-700"
          >
            电子邮箱 <span className="text-rose-500">*</span>
          </label>
          <input
            id="register-email"
            name="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="teacher@school.edu.cn"
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0092c7] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="register-password"
            className="block text-xs font-semibold text-slate-700"
          >
            设置密码（至少 8 位） <span className="text-rose-500">*</span>
          </label>
          <input
            id="register-password"
            name="password"
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="至少 8 位字符"
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0092c7] focus:outline-none"
          />
        </div>

        {error && (
          <div
            role="alert"
            data-testid="register-error"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
          >
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          data-testid="register-submit"
          className="w-full rounded-xl bg-[#0092c7] py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#007ba8] disabled:opacity-50"
        >
          {submitting ? '正在核验邀请码并创建账号…' : '兑换邀请码并完成注册 →'}
        </button>
      </form>

      <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-600">
        <span>已有平台账号？</span>
        <Link
          href="/login"
          className="font-semibold text-[#0092c7] hover:underline"
        >
          直接登录 →
        </Link>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f4f7f9] px-4 py-12">
      <Suspense fallback={<div className="text-sm text-slate-500">加载中…</div>}>
        <InviteRegistrationForm />
      </Suspense>
    </main>
  );
}
