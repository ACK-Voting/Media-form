import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/pageMetadata';
import { getServerContent } from '@/lib/serverContent';

// Rebuilt hourly so ministries and posts added in the CMS appear on their own.
export const revalidate = 3600;

const PAGES = [
  '', '/about', '/history', '/ministries', '/events', '/sermons', '/announcements', '/gallery',
  '/staff', '/resources', '/prayer', '/get-involved', '/give', '/contact',
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const content = await getServerContent();
  const ministries = (content?.ministries ?? []) as { slug: string }[];
  const announcements = (content?.announcements ?? []) as { slug: string; published?: boolean }[];
  const posts = (content?.ministryPosts ?? []) as { slug: string; ministrySlug: string; published?: boolean }[];

  return [
    ...PAGES,
    ...ministries.map((m) => `/ministries/${m.slug}`),
    ...announcements.filter((a) => a.published).map((a) => `/announcements/${a.slug}`),
    ...posts.filter((p) => p.published).map((p) => `/ministries/${p.ministrySlug}/updates/${p.slug}`),
  ].map((path) => ({ url: `${SITE_URL}${path}` }));
}
