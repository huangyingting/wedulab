import { cookies } from 'next/headers';
import { requireAdminUser } from '@/lib/auth';

export const ANALYTICS_AUTH_COOKIE = 'wedulab_analytics_auth';

export function getShanghaiToday(): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date());
}

export async function isAnalyticsAuthenticated(): Promise<boolean> {
  const admin = await requireAdminUser();
  if (admin) {
    return true;
  }

  const cookieStore = await cookies();
  const cookie = cookieStore.get(ANALYTICS_AUTH_COOKIE)?.value;
  return cookie === 'authenticated';
}
