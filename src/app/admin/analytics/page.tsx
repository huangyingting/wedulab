import { PlatformDock } from '@/components/PlatformDock';
import { WeduLabHost } from '@/components/WeduLabHost';

export default function AdminAnalyticsPage() {
  return (
    <>
      <WeduLabHost routeKey="admin-analytics" />
      <PlatformDock />
    </>
  );
}
