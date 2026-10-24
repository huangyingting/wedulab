import { redirect } from 'next/navigation';
import { AdminNav } from '@/components/AdminNav';
import { requireAdminUser } from '@/lib/auth';
import { InvitationsClient } from './InvitationsClient';

export const dynamic = 'force-dynamic';

export default async function AdminInvitationsPage() {
  const admin = await requireAdminUser();
  if (!admin) {
    redirect('/login?callbackUrl=/admin/invitations');
  }

  return (
    <div className="min-h-screen bg-[#f4f7f9] text-slate-900">
      <AdminNav userEmail={admin.email} userName={admin.name} />
      <main className="mx-auto max-w-7xl px-6 py-8">
        <InvitationsClient />
      </main>
    </div>
  );
}
