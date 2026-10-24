'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';

const NAV_ITEMS = [
  { href: '/admin', label: '权限与安全概览' },
  { href: '/admin/invitations', label: '邀请码管理' },
  { href: '/admin/users', label: '用户与角色吊销' },
  { href: '/admin/audit-logs', label: '安全审计日志' },
  { href: '/admin/analytics', label: '访问与反馈统计' },
];

export function AdminNav({
  userEmail,
  userName,
}: {
  userEmail: string;
  userName: string;
}) {
  const pathname = usePathname();

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5 text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-600 text-sm font-bold text-white">
              W
            </span>
            <div>
              <span className="text-base font-bold tracking-tight">
                WEDU<span className="text-sky-600">LAB</span>
              </span>
              <span className="block text-[11px] text-slate-500">
                教学工具集 · 权限与安全管理中心
              </span>
            </div>
          </Link>

          <nav className="flex flex-wrap items-center gap-1" aria-label="管理后台导航">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                    active
                      ? 'bg-sky-50 text-sky-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <Link
            href="/workspace"
            className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
          >
            实验工作台
          </Link>
          <Link
            href="/"
            className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
          >
            ↗ 返回教学实验首页
          </Link>
          <span className="hidden text-slate-500 sm:inline">
            {userName} ({userEmail})
          </span>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="rounded-lg bg-slate-100 px-3 py-1.5 font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-700"
          >
            退出登录
          </button>
        </div>
      </div>
    </header>
  );
}
