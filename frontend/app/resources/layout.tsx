import { pageMetadata } from '@/lib/pageMetadata';

export const metadata = pageMetadata(
  'Resources',
  'Documents and downloads from ACK Mombasa Memorial Cathedral.',
  '/resources'
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
