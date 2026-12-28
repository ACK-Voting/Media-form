import type { Metadata } from 'next';
import { pageMetadata, toDescription } from '@/lib/pageMetadata';
import { getServerContent } from '@/lib/serverContent';

type Params = { slug: string; postSlug: string };

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const content = await getServerContent();
  const list = (content?.ministryPosts ?? []) as {
    slug: string; title: string; ministrySlug: string; excerpt?: string; image?: string; published?: boolean;
  }[];
  const post = list.find(
    (p) => p.slug === params.postSlug && p.ministrySlug === params.slug && p.published
  );
  if (!post) return { title: 'Ministry Updates' };

  return pageMetadata(
    post.title,
    toDescription(post.excerpt, 'A ministry update from ACK Mombasa Memorial Cathedral.'),
    `/ministries/${post.ministrySlug}/updates/${post.slug}`,
    post.image || undefined
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
