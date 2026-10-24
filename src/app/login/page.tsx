'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { Suspense, useState } from 'react';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') || '/workspace';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    const res = await signIn('credentials', {
      email: email.trim().toLowerCase(),
      password,
      redirect: false,
    });

    setLoading(false);

    if (!res || res.error) {
      setError('邮箱或密码不正确，或该账号访问权限已被管理员吊销。');
      return;
    }

    router.push(callbackUrl);
    router.refresh();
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
              交互式教学实验平台
            </span>
          </div>
        </Link>
        <span className="rounded-full bg-sky-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-sky-700">
          AUTH / RBAC
        </span>
      </div>

      <h1 className="text-xl font-bold text-slate-900">账号登录</h1>
      <p className="mt-1 text-sm text-slate-600">
        登录以保存实验笔记、同步课堂探究配置或进入管理后台。
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="login-email"
            className="block text-xs font-semibold text-slate-700"
          >
            电子邮箱
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@school.edu.cn"
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0092c7] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="block text-xs font-semibold text-slate-700"
          >
            登录密码
          </label>
          <input
            id="login-password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="输入登录密码"
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0092c7] focus:outline-none"
          />
        </div>

        {error && (
          <div
            role="alert"
            data-testid="login-error"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
          >
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          data-testid="login-submit"
          className="w-full rounded-xl bg-[#0092c7] py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#007ba8] disabled:opacity-50"
        >
          {loading ? '正在验证身份…' : '登录进入平台 →'}
        </button>
      </form>

      <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-600">
        <span>持有教学邀请码？</span>
        <Link
          href="/register"
          className="font-semibold text-[#0092c7] hover:underline"
        >
          使用邀请码注册新账号 →
        </Link>
      </div>

      <div className="mt-3 text-center">
        <Link
          href="/"
          className="text-xs text-slate-400 hover:text-slate-700"
        >
          ← 返回 WeduLab 教学工具首页
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f4f7f9] px-4 py-12">
      <Suspense fallback={<div className="text-sm text-slate-500">加载中…</div>}>
        <LoginForm />
      </Suspense>
    </main>
  );
}
