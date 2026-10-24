'use client';

import { useEffect, useState } from 'react';

interface AuditLogItem {
  id: string;
  action: string;
  summary: string;
  metadataJson: string | null;
  ipAddress: string | null;
  createdAt: string;
  actorUser?: { email: string; name: string; role: string } | null;
  targetUser?: { email: string; name: string; role: string } | null;
  invitationCode?: { code: string; role: string; status: string } | null;
}

export function AuditLogsClient() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [filterAction, setFilterAction] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const url = filterAction
      ? `/api/admin/audit-logs?action=${encodeURIComponent(filterAction)}`
      : '/api/admin/audit-logs';
    fetch(url)
      .then((r) => r.json())
      .then((d) => {
        if (active) setLogs(d.logs || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filterAction]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-900">
            安全审计日志 ({logs.length})
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            不可篡改的权限与准入审计追踪，覆盖 CLI 初始化管理员、邀请码生命周期、注册、登录及权限吊销。
          </p>
        </div>

        <div>
          <select
            aria-label="按事件类型筛选"
            value={filterAction}
            onChange={(e) => setFilterAction(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="">全部审计事件</option>
            <option value="BOOTSTRAP_ADMIN">BOOTSTRAP_ADMIN</option>
            <option value="INVITE_CREATED">INVITE_CREATED</option>
            <option value="INVITE_ACCEPTED">INVITE_ACCEPTED</option>
            <option value="INVITE_REVOKED">INVITE_REVOKED</option>
            <option value="AUTH_LOGIN_SUCCESS">AUTH_LOGIN_SUCCESS</option>
            <option value="AUTH_LOGIN_FAILED">AUTH_LOGIN_FAILED</option>
            <option value="USER_ROLE_UPDATED">USER_ROLE_UPDATED</option>
            <option value="USER_REVOKED">USER_REVOKED</option>
            <option value="USER_RESTORED">USER_RESTORED</option>
          </select>
        </div>
      </div>

      {loading ? (
        <p className="mt-6 text-sm text-slate-500">正在加载审计日志…</p>
      ) : logs.length === 0 ? (
        <p className="mt-6 text-sm text-slate-500">暂无匹配的审计记录。</p>
      ) : (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 pr-4">时间 (UTC)</th>
                <th className="py-2.5 pr-4">审计动作</th>
                <th className="py-2.5 pr-4">操作主体</th>
                <th className="py-2.5 pr-4">目标对象 / 邀请码</th>
                <th className="py-2.5">详情说明</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => (
                <tr key={log.id} data-testid={`audit-row-${log.action}`}>
                  <td className="py-3 pr-4 font-mono text-slate-500">
                    {new Date(log.createdAt)
                      .toISOString()
                      .replace('T', ' ')
                      .slice(0, 19)}
                  </td>
                  <td className="py-3 pr-4">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono font-semibold text-slate-800">
                      {log.action}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-slate-700">
                    {log.actorUser ? `${log.actorUser.name} (${log.actorUser.email})` : 'CLI / SYSTEM'}
                  </td>
                  <td className="py-3 pr-4 text-slate-700">
                    {log.targetUser?.email ||
                      (log.invitationCode ? `邀请码 ${log.invitationCode.code}` : '—')}
                  </td>
                  <td className="py-3 text-slate-600">{log.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
