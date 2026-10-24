'use client';

import Link from 'next/link';
import { signOut, useSession } from 'next-auth/react';
import { useState } from 'react';

interface PlatformDockProps {
  labSlug?: string;
  labName?: string;
}

export function PlatformDock({ labSlug, labName }: PlatformDockProps) {
  const { data: session, status } = useSession();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const user = session?.user;

  async function handleSaveNote(e: React.FormEvent) {
    e.preventDefault();
    if (!labSlug) return;
    setSaving(true);
    setMessage('');
    try {
      const res = await fetch('/api/labs/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          labSlug,
          title: noteTitle,
          content: noteContent,
          scenarioJson: JSON.stringify({
            path: window.location.pathname,
            search: window.location.search,
            timestamp: new Date().toISOString(),
          }),
          isBookmarked: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || '保存失败');
      } else {
        setNoteTitle('');
        setNoteContent('');
        setMessage('已保存到实验工作台');
        setTimeout(() => {
          setDrawerOpen(false);
          setMessage('');
        }, 1200);
      }
    } catch {
      setMessage('网络异常，请稍后重试');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      data-testid="platform-dock"
      className="fixed right-28 bottom-3 z-[9990] flex flex-col items-end gap-2 font-sans max-sm:right-4 max-sm:bottom-14"
    >
      {drawerOpen && labSlug && user && (
        <div className="w-80 rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-xl backdrop-blur-md">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-sky-700 uppercase">
              实验笔记 · {labName || labSlug}
            </span>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="text-xs text-slate-400 hover:text-slate-700"
            >
              关闭 ✕
            </button>
          </div>
          <form onSubmit={handleSaveNote} className="space-y-2.5">
            <input
              type="text"
              required
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="实验记录标题（例如：串联电压测量）"
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-800 focus:border-sky-500 focus:outline-none"
            />
            <textarea
              required
              rows={3}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="记录实验现象、参数设置或课堂探究结论…"
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-800 focus:border-sky-500 focus:outline-none"
            />
            {message && (
              <p className="text-xs font-medium text-sky-700" role="status">
                {message}
              </p>
            )}
            <div className="flex items-center justify-between pt-1">
              <Link
                href="/workspace"
                className="text-xs text-slate-500 underline hover:text-sky-700"
              >
                查看全部笔记 →
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-700 disabled:opacity-50"
              >
                {saving ? '保存中…' : '保存实验记录'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/90 px-3 py-1.5 text-xs text-slate-700 shadow-lg backdrop-blur-md">
        <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500" />
        <span className="font-semibold text-slate-900">WeduLab</span>

        {status === 'loading' ? (
          <span className="text-slate-400">加载会话…</span>
        ) : user ? (
          <>
            <span
              data-testid="dock-user-badge"
              className="rounded-full bg-sky-50 px-2 py-0.5 font-medium text-sky-700"
            >
              {user.name} · {user.role}
            </span>
            {labSlug && (
              <button
                type="button"
                onClick={() => setDrawerOpen((v) => !v)}
                className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-700 hover:bg-emerald-100"
              >
                + 实验笔记
              </button>
            )}
            <Link
              href="/workspace"
              className="rounded-full px-2 py-0.5 font-medium text-slate-700 hover:bg-slate-100"
            >
              工作台
            </Link>
            {user.role === 'ADMIN' && (
              <Link
                href="/admin"
                data-testid="dock-admin-link"
                className="rounded-full bg-amber-50 px-2.5 py-0.5 font-medium text-amber-800 hover:bg-amber-100"
              >
                管理后台
              </Link>
            )}
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: '/' })}
              className="rounded-full px-2 py-0.5 text-slate-500 hover:bg-slate-100 hover:text-rose-600"
            >
              退出
            </button>
          </>
        ) : (
          <>
            <Link
              href="/login"
              data-testid="dock-login-link"
              className="rounded-full px-2 py-0.5 font-medium text-sky-700 hover:bg-sky-50"
            >
              登录
            </Link>
            <span className="text-slate-300">|</span>
            <Link
              href="/register"
              data-testid="dock-register-link"
              className="rounded-full px-2 py-0.5 font-medium text-slate-600 hover:bg-slate-100"
            >
              邀请码注册
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
