import { pageMetadata } from '@/lib/pageMetadata';

export const metadata = pageMetadata(
  'News & Announcements',
  'The latest news, notices and devotionals from ACK Mombasa Memorial Cathedral.',
  '/announcements'
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
