'use client';

import { useEffect, useState } from 'react';

interface InvitationItem {
  id: string;
  code: string;
  role: 'ADMIN' | 'INSTRUCTOR' | 'STUDENT';
  status: string;
  effectiveStatus: string;
  email: string | null;
  note: string | null;
  maxUses: number;
  usedCount: number;
  expiresAt: string;
  createdAt: string;
  acceptedByUser?: { email: string; name: string } | null;
}

export function InvitationsClient() {
  const [invitations, setInvitations] = useState<InvitationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<'STUDENT' | 'INSTRUCTOR' | 'ADMIN'>('STUDENT');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [expiresInHours, setExpiresInHours] = useState(168);
  const [creating, setCreating] = useState(false);
  const [lastCreatedCode, setLastCreatedCode] = useState('');
  const [error, setError] = useState('');

  async function loadInvitations() {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/invitations');
      const data = await res.json();
      if (res.ok) {
        setInvitations(data.invitations || []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadInvitations();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError('');
    setLastCreatedCode('');

    try {
      const res = await fetch('/api/admin/invitations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role,
          email: email.trim() || null,
          note: note.trim() || null,
          maxUses: 1,
          expiresInHours,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || '创建邀请码失败');
      } else {
        setLastCreatedCode(data.invitation.code);
        setEmail('');
        setNote('');
        await loadInvitations();
      }
    } catch {
      setError('网络请求异常');
    } finally {
      setCreating(false);
    }
  }

  async function handleRevoke(id: string) {
    const res = await fetch(`/api/admin/invitations/${id}/revoke`, {
      method: 'POST',
    });
    if (res.ok) {
      await loadInvitations();
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <section className="lg:col-span-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="text-lg font-bold text-slate-900">签发单次准入邀请码</h1>
          <p className="mt-1 text-xs text-slate-500">
            每个邀请码默认仅可使用 1 次，支持设置过期时间、授予角色及定向绑定邮箱。
          </p>

          <form onSubmit={handleCreate} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="invite-role"
                className="block text-xs font-semibold text-slate-700"
              >
                授予角色
              </label>
              <select
                id="invite-role"
                value={role}
                onChange={(e) =>
                  setRole(e.target.value as 'STUDENT' | 'INSTRUCTOR' | 'ADMIN')
                }
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0092c7] focus:outline-none"
              >
                <option value="STUDENT">STUDENT（学生）</option>
                <option value="INSTRUCTOR">INSTRUCTOR（教师）</option>
                <option value="ADMIN">ADMIN（管理员）</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="invite-email"
                className="block text-xs font-semibold text-slate-700"
              >
                限定注册邮箱（可选）
              </label>
              <input
                id="invite-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="留空则任意受邀人均可用此码一次"
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#0092c7] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="invite-expiry"
                className="block text-xs font-semibold text-slate-700"
              >
                有效期
              </label>
              <select
                id="invite-expiry"
                value={expiresInHours}
                onChange={(e) => setExpiresInHours(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0092c7] focus:outline-none"
              >
                <option value={24}>24 小时</option>
                <option value={72}>3 天 (72 小时)</option>
                <option value={168}>7 天 (168 小时)</option>
                <option value={720}>30 天 (720 小时)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="invite-note"
                className="block text-xs font-semibold text-slate-700"
              >
                备注说明（可选）
              </label>
              <input
                id="invite-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="例如：高二物理组张老师邀请码"
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#0092c7] focus:outline-none"
              />
            </div>

            {error && (
              <p className="text-xs font-medium text-rose-600" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={creating}
              data-testid="create-invite-btn"
              className="w-full rounded-xl bg-[#0092c7] py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#007ba8] disabled:opacity-50"
            >
              {creating ? '正在生成邀请码…' : '生成单次邀请码'}
            </button>
          </form>

          {lastCreatedCode && (
            <div
              data-testid="created-invite-banner"
              className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900"
            >
              <span className="font-semibold">新邀请码已签发：</span>
              <code
                data-testid="created-invite-code"
                className="mt-1 block font-mono text-base font-bold tracking-wider text-emerald-800"
              >
                {lastCreatedCode}
              </code>
              <span className="mt-1 block text-[11px] text-emerald-700">
                注册链接：/invite/{lastCreatedCode}
              </span>
            </div>
          )}
        </div>
      </section>

      <section className="lg:col-span-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                邀请码列表 ({invitations.length})
              </h2>
              <p className="text-xs text-slate-500">
                支持随时撤销未使用的邀请码，已被兑换或撤销的邀请码不可再次使用。
              </p>
            </div>
          </div>

          {loading ? (
            <p className="mt-6 text-sm text-slate-500">正在加载邀请码…</p>
          ) : invitations.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500">暂无邀请码记录。</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-4">邀请码</th>
                    <th className="py-2.5 pr-4">角色</th>
                    <th className="py-2.5 pr-4">状态</th>
                    <th className="py-2.5 pr-4">使用次数</th>
                    <th className="py-2.5 pr-4">限定邮箱 / 兑换人</th>
                    <th className="py-2.5 pr-4">过期时间</th>
                    <th className="py-2.5">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invitations.map((inv) => (
                    <tr key={inv.id} data-testid={`invite-row-${inv.code}`}>
                      <td className="py-3 pr-4 font-mono font-bold text-slate-900">
                        {inv.code}
                        {inv.note && (
                          <span className="block font-sans text-[11px] font-normal text-slate-400">
                            {inv.note}
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-4 font-mono font-semibold text-sky-700">
                        {inv.role}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          data-testid={`invite-status-${inv.code}`}
                          className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold ${
                            inv.effectiveStatus === 'PENDING'
                              ? 'bg-emerald-50 text-emerald-700'
                              : inv.effectiveStatus === 'USED'
                                ? 'bg-sky-50 text-sky-700'
                                : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {inv.effectiveStatus}
                        </span>
                      </td>
                      <td className="py-3 pr-4 font-mono">
                        {inv.usedCount} / {inv.maxUses}
                      </td>
                      <td className="py-3 pr-4 text-slate-600">
                        {inv.acceptedByUser
                          ? `已由 ${inv.acceptedByUser.email} 兑换`
                          : inv.email || '不限邮箱'}
                      </td>
                      <td className="py-3 pr-4 font-mono text-slate-500">
                        {new Date(inv.expiresAt).toISOString().slice(0, 10)}
                      </td>
                      <td className="py-3">
                        {inv.effectiveStatus === 'PENDING' ? (
                          <button
                            type="button"
                            data-testid={`revoke-invite-${inv.code}`}
                            onClick={() => handleRevoke(inv.id)}
                            className="rounded-lg bg-rose-50 px-2.5 py-1 font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            撤销
                          </button>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
