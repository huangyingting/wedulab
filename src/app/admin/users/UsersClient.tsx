'use client';

import { useEffect, useState } from 'react';

interface UserItem {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'INSTRUCTOR' | 'STUDENT';
  status: 'ACTIVE' | 'REVOKED';
  sessionVersion: number;
  revokedAt: string | null;
  revokedReason: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  _count: {
    labNotes: number;
    createdInviteCodes: number;
  };
}

export function UsersClient({ currentAdminId }: { currentAdminId: string }) {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadUsers() {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/users');
      const data = await res.json();
      if (res.ok) {
        setUsers(data.users || []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  async function handleRoleChange(
    userId: string,
    role: 'ADMIN' | 'INSTRUCTOR' | 'STUDENT'
  ) {
    setError('');
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || '修改角色失败');
      return;
    }
    await loadUsers();
  }

  async function handleToggleStatus(user: UserItem) {
    setError('');
    const nextStatus = user.status === 'ACTIVE' ? 'REVOKED' : 'ACTIVE';
    const res = await fetch(`/api/admin/users/${user.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: nextStatus,
        revokedReason:
          nextStatus === 'REVOKED' ? '由管理员在安全中心吊销访问权限' : undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || '更新账号状态失败');
      return;
    }
    await loadUsers();
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-900">
            平台用户与角色权限吊销 ({users.length})
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            支持实时调整用户角色（ADMIN / INSTRUCTOR / STUDENT），或立即吊销用户访问权限并使其当前会话即刻失效。
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <p className="mt-6 text-sm text-slate-500">正在读取用户列表…</p>
      ) : (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 pr-4">用户姓名 / 邮箱</th>
                <th className="py-2.5 pr-4">角色 (RBAC)</th>
                <th className="py-2.5 pr-4">状态</th>
                <th className="py-2.5 pr-4">会话代数</th>
                <th className="py-2.5 pr-4">实验笔记</th>
                <th className="py-2.5 pr-4">注册时间</th>
                <th className="py-2.5">权限操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const isSelf = u.id === currentAdminId;
                return (
                  <tr key={u.id} data-testid={`user-row-${u.email}`}>
                    <td className="py-3 pr-4">
                      <strong className="font-semibold text-slate-900">
                        {u.name}
                      </strong>
                      {isSelf && (
                        <span className="ml-1.5 rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700">
                          当前管理员
                        </span>
                      )}
                      <span className="block font-mono text-slate-500">
                        {u.email}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <select
                        aria-label={`修改 ${u.email} 的角色`}
                        data-testid={`role-select-${u.email}`}
                        disabled={isSelf}
                        value={u.role}
                        onChange={(e) =>
                          handleRoleChange(
                            u.id,
                            e.target.value as 'ADMIN' | 'INSTRUCTOR' | 'STUDENT'
                          )
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs font-semibold text-slate-800 disabled:opacity-60"
                      >
                        <option value="STUDENT">STUDENT</option>
                        <option value="INSTRUCTOR">INSTRUCTOR</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        data-testid={`user-status-${u.email}`}
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                          u.status === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-mono text-slate-500">
                      v{u.sessionVersion}
                    </td>
                    <td className="py-3 pr-4 font-mono text-slate-600">
                      {u._count.labNotes}
                    </td>
                    <td className="py-3 pr-4 font-mono text-slate-500">
                      {new Date(u.createdAt).toISOString().slice(0, 10)}
                    </td>
                    <td className="py-3">
                      {isSelf ? (
                        <span className="text-slate-300">—</span>
                      ) : (
                        <button
                          type="button"
                          data-testid={`toggle-status-${u.email}`}
                          onClick={() => handleToggleStatus(u)}
                          className={`rounded-lg px-3 py-1 font-semibold ${
                            u.status === 'ACTIVE'
                              ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                              : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          {u.status === 'ACTIVE' ? '吊销访问权限' : '恢复访问权限'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
