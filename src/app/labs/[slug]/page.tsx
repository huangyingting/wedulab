import { notFound } from 'next/navigation';
import { PlatformDock } from '@/components/PlatformDock';
import { WeduLabHost } from '@/components/WeduLabHost';
import { getLabBySlug, LIVE_WEDULAB_SLUGS } from '@/lib/labs-catalog';

export default async function LabPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!LIVE_WEDULAB_SLUGS.has(slug)) {
    notFound();
  }

  const lab = getLabBySlug(slug);

  return (
    <>
      <WeduLabHost routeKey={`lab-${slug}`} />
      <PlatformDock labSlug={slug} labName={lab?.titleZh || slug} />
    </>
  );
}
