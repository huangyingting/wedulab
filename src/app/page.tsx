import { PlatformDock } from '@/components/PlatformDock';
import { WeduLabHost } from '@/components/WeduLabHost';

export default function HomePage() {
  return (
    <>
      <WeduLabHost routeKey="home" />
      <PlatformDock />
    </>
  );
}
