import { pageMetadata } from '@/lib/pageMetadata';

export const metadata = pageMetadata(
  'Sermons & Services',
  'Watch recent services and sermons from ACK Mombasa Memorial Cathedral.',
  '/sermons'
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
