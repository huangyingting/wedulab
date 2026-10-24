import { PlatformDock } from '@/components/PlatformDock';
import { WeduLabHost } from '@/components/WeduLabHost';

export default function NotFoundPage() {
  return (
    <>
      <WeduLabHost routeKey="not-found" />
      <PlatformDock />
    </>
  );
}
