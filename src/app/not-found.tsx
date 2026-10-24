import Link from 'next/link';
import { PlatformDock } from '@/components/PlatformDock';

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f4f7f9] px-6 text-center text-[#16242f]">
      <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <span className="inline-block rounded-full bg-sky-50 px-3 py-1 font-mono text-xs font-semibold text-sky-700">
          404 / NOT FOUND
        </span>
        <h1 className="mt-4 text-2xl font-bold text-slate-900">页面不存在</h1>
        <p className="mt-2 text-sm text-slate-600">
          你访问的实验或页面路径未找到，请返回教学工具首页重新选择实验。
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link
            href="/"
            className="rounded-xl bg-[#0092c7] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#007ba8]"
          >
            返回首页
          </Link>
        </div>
      </div>
      <PlatformDock />
    </main>
  );
}
