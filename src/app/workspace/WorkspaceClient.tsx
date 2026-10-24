'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { LabCatalogItem } from '@/lib/labs-catalog';

interface SerializedNote {
  id: string;
  labSlug: string;
  title: string;
  content: string;
  scenarioJson: string;
  isBookmarked: boolean;
  createdAt: string;
  updatedAt: string;
}

export function WorkspaceClient({
  initialNotes,
  labs,
}: {
  initialNotes: SerializedNote[];
  labs: LabCatalogItem[];
}) {
  const [notes, setNotes] = useState<SerializedNote[]>(initialNotes);
  const [selectedLab, setSelectedLab] = useState(labs[0]?.slug || 'volt');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleCreateNote(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/labs/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          labSlug: selectedLab,
          title,
          content,
          scenarioJson: JSON.stringify({ createdFrom: 'workspace' }),
          isBookmarked: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || '创建实验记录失败');
      } else {
        setNotes((prev) => [data.note, ...prev]);
        setTitle('');
        setContent('');
      }
    } catch {
      setError('网络请求异常');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/labs/notes/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setNotes((prev) => prev.filter((n) => n.id !== id));
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <section className="lg:col-span-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">新建实验探究记录</h2>
          <p className="mt-1 text-xs text-slate-500">
            选择任一 3D/2D 教学实验，保存实验现象、课堂教案或参数快照。
          </p>

          <form onSubmit={handleCreateNote} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="ws-lab-select"
                className="block text-xs font-semibold text-slate-700"
              >
                关联教学实验（共 34 个）
              </label>
              <select
                id="ws-lab-select"
                value={selectedLab}
                onChange={(e) => setSelectedLab(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0092c7] focus:outline-none"
              >
                {labs.map((lab) => (
                  <option key={lab.id} value={lab.slug}>
                    [{lab.subjectLabelZh}] {lab.titleZh} ({lab.badge})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ws-note-title"
                className="block text-xs font-semibold text-slate-700"
              >
                记录标题
              </label>
              <input
                id="ws-note-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="例如：欧姆定律与小灯泡伏安特性探究"
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#0092c7] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="ws-note-content"
                className="block text-xs font-semibold text-slate-700"
              >
                实验现象与课堂结论
              </label>
              <textarea
                id="ws-note-content"
                rows={4}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="记录实验参数、观察现象或课堂提问要点…"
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
              disabled={saving}
              data-testid="workspace-save-note"
              className="w-full rounded-xl bg-[#0092c7] py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#007ba8] disabled:opacity-50"
            >
              {saving ? '保存中…' : '保存实验记录'}
            </button>
          </form>
        </div>
      </section>

      <section className="space-y-6 lg:col-span-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                我的实验探究笔记 ({notes.length})
              </h2>
              <p className="text-xs text-slate-500">
                随时点击对应实验进入三维仿真实验室继续探究。
              </p>
            </div>
          </div>

          {notes.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
              暂未保存实验笔记。可在左侧新建，或在任意实验页面左下角点击“+ 实验笔记”。
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {notes.map((note) => {
                const lab = labs.find((l) => l.slug === note.labSlug);
                return (
                  <article
                    key={note.id}
                    data-testid="workspace-note-card"
                    className="rounded-xl border border-slate-200 p-4 transition hover:border-sky-200"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-sky-50 px-2 py-0.5 text-xs font-semibold text-sky-700">
                          {lab ? `${lab.subjectLabelZh} · ${lab.titleZh}` : note.labSlug}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900">
                          {note.title}
                        </h3>
                      </div>
                      <div className="flex items-center gap-3 text-xs">
                        <Link
                          href={`/labs/${note.labSlug}`}
                          className="font-semibold text-[#0092c7] hover:underline"
                        >
                          进入实验 ↗
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(note.id)}
                          className="text-slate-400 hover:text-rose-600"
                        >
                          删除
                        </button>
                      </div>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-slate-600">
                      {note.content}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">
            快速直达 34 个交互式三维/二维教学实验
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
            {labs.map((lab) => (
              <Link
                key={lab.id}
                href={lab.route}
                className="flex flex-col justify-between rounded-xl border border-slate-200 p-3 text-xs transition hover:border-[#0092c7] hover:bg-sky-50/40"
              >
                <span className="font-mono text-[10px] text-slate-400">
                  {lab.subjectLabelZh} · {lab.badge}
                </span>
                <span className="mt-1 font-bold text-slate-800">{lab.titleZh}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
