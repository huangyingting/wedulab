import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getActiveSessionUser } from '@/lib/auth';
import { WEDULAB_LABS } from '@/lib/labs-catalog';
import { prisma } from '@/lib/prisma';
import { WorkspaceClient } from './WorkspaceClient';

export const dynamic = 'force-dynamic';

export default async function WorkspacePage() {
  const user = await getActiveSessionUser();
  if (!user) {
    redirect('/login?callbackUrl=/workspace');
  }

  const initialNotes = await prisma.labNote.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: 'desc' },
  });

  const liveLabs = WEDULAB_LABS.filter((l) => l.status === 'live');

  return (
    <div className="min-h-screen bg-[#f4f7f9] text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center gap-2.5 text-slate-900">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0092c7] text-base font-bold text-white">
                W
              </span>
              <div>
                <span className="text-base font-bold tracking-tight">
                  WEDU<span className="text-[#0092c7]">LAB</span>
                </span>
                <span className="block text-[11px] text-slate-500">
                  教学探究工作台 · 实验笔记与课堂记录
                </span>
              </div>
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="rounded-full bg-sky-50 px-3 py-1 font-semibold text-sky-700">
              {user.name} · {user.role}
            </span>
            {user.role === 'ADMIN' && (
              <Link
                href="/admin"
                className="rounded-lg bg-amber-50 px-3 py-1.5 font-semibold text-amber-800 hover:bg-amber-100"
              >
                进入管理后台
              </Link>
            )}
            <Link
              href="/"
              className="rounded-lg bg-[#0092c7] px-3.5 py-1.5 font-semibold text-white hover:bg-[#007ba8]"
            >
              ↗ 返回 34 个交互式实验目录
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        <WorkspaceClient
          initialNotes={initialNotes.map((n) => ({
            ...n,
            createdAt: n.createdAt.toISOString(),
            updatedAt: n.updatedAt.toISOString(),
          }))}
          labs={liveLabs}
        />
      </main>
    </div>
  );
}
