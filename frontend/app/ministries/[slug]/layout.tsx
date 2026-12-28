import type { Metadata } from 'next';
import { pageMetadata, toDescription } from '@/lib/pageMetadata';
import { getServerContent } from '@/lib/serverContent';

type Params = { slug: string };

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const content = await getServerContent();
  const list = (content?.ministries ?? []) as { slug: string; name: string; description?: string }[];
  const ministry = list.find((m) => m.slug === params.slug);
  if (!ministry) return { title: 'Ministries' };

  return pageMetadata(
    ministry.name,
    toDescription(ministry.description, `${ministry.name} at ACK Mombasa Memorial Cathedral.`),
    `/ministries/${ministry.slug}`
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
