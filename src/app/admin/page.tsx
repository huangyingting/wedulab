import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AdminNav } from '@/components/AdminNav';
import { requireAdminUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const admin = await requireAdminUser();
  if (!admin) {
    redirect('/login?callbackUrl=/admin');
  }

  const [
    userCount,
    activeUserCount,
    revokedUserCount,
    inviteCount,
    pendingInviteCount,
    auditCount,
    feedbackCount,
    recentLogs,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { status: 'ACTIVE' } }),
    prisma.user.count({ where: { status: 'REVOKED' } }),
    prisma.invitationCode.count(),
    prisma.invitationCode.count({ where: { status: 'PENDING' } }),
    prisma.auditLog.count(),
    prisma.feedbackItem.count(),
    prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 8,
      include: {
        actorUser: { select: { email: true, name: true } },
        targetUser: { select: { email: true, name: true } },
      },
    }),
  ]);

  const cards = [
    {
      label: '平台注册用户',
      value: userCount,
      sub: `正常 ${activeUserCount} · 已吊销 ${revokedUserCount}`,
      href: '/admin/users',
    },
    {
      label: '单次准入邀请码',
      value: inviteCount,
      sub: `待使用 ${pendingInviteCount} 个`,
      href: '/admin/invitations',
    },
    {
      label: '安全审计记录',
      value: auditCount,
      sub: '完整记录邀请、注册、角色与吊销操作',
      href: '/admin/audit-logs',
    },
    {
      label: '课堂问题反馈',
      value: feedbackCount,
      sub: '点击前往访问统计与反馈收件箱',
      href: '/admin/analytics',
    },
  ];

  return (
    <div className="min-h-screen bg-[#f4f7f9] text-slate-900">
      <AdminNav userEmail={admin.email} userName={admin.name} />

      <main className="mx-auto max-w-7xl px-6 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-sky-700">
              WEDULAB / RBAC & SECURITY CENTER
            </span>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              权限、准入邀请码与安全审计概览
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/admin/invitations"
              className="rounded-xl bg-[#0092c7] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#007ba8]"
            >
              + 签发新邀请码
            </Link>
            <Link
              href="/admin/analytics"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              打开访问统计面板 →
            </Link>
          </div>
        </div>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((c) => (
            <Link
              key={c.label}
              href={c.href}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-sky-300"
            >
              <span className="text-xs font-semibold text-slate-500">
                {c.label}
              </span>
              <strong className="mt-2 block text-3xl font-bold text-slate-900">
                {c.value}
              </strong>
              <span className="mt-1 block text-xs text-slate-500">{c.sub}</span>
            </Link>
          ))}
        </section>

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                最近安全与权限审计事件
              </h2>
              <p className="text-xs text-slate-500">
                实时记录管理员初始化、邀请码签发/兑换/撤销、角色变更与账号吊销。
              </p>
            </div>
            <Link
              href="/admin/audit-logs"
              className="text-xs font-semibold text-[#0092c7] hover:underline"
            >
              查看全部审计日志 →
            </Link>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-4">时间</th>
                  <th className="py-2.5 pr-4">事件动作</th>
                  <th className="py-2.5 pr-4">操作人</th>
                  <th className="py-2.5 pr-4">目标用户</th>
                  <th className="py-2.5">摘要说明</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 pr-4 font-mono text-slate-500">
                      {log.createdAt.toISOString().replace('T', ' ').slice(0, 19)}
                    </td>
                    <td className="py-2.5 pr-4">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono font-semibold text-slate-800">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 text-slate-700">
                      {log.actorUser?.email || 'SYSTEM / CLI'}
                    </td>
                    <td className="py-2.5 pr-4 text-slate-700">
                      {log.targetUser?.email || '—'}
                    </td>
                    <td className="py-2.5 text-slate-600">{log.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
