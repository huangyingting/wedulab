import { Suspense } from 'react';
import { InviteRegistrationForm } from '@/app/register/page';

export default async function InviteCodeLandingPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f4f7f9] px-4 py-12">
      <Suspense fallback={<div className="text-sm text-slate-500">加载邀请信息…</div>}>
        <InviteRegistrationForm initialCode={decodeURIComponent(code)} />
      </Suspense>
    </main>
  );
}
