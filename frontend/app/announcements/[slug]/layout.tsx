import type { Metadata } from 'next';
import { pageMetadata, toDescription } from '@/lib/pageMetadata';
import { getServerContent } from '@/lib/serverContent';

type Params = { slug: string };

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const content = await getServerContent();
  const list = (content?.announcements ?? []) as {
    slug: string; title: string; excerpt?: string; published?: boolean;
  }[];
  const post = list.find((p) => p.slug === params.slug && p.published);
  if (!post) return { title: 'News & Announcements' };

  return pageMetadata(
    post.title,
    toDescription(post.excerpt, 'News from ACK Mombasa Memorial Cathedral.'),
    `/announcements/${post.slug}`
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
