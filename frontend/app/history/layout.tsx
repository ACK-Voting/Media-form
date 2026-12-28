import { pageMetadata } from '@/lib/pageMetadata';

export const metadata = pageMetadata(
  'Our History',
  'The story of ACK Mombasa Memorial Cathedral: its building, its bishops and its milestones.',
  '/history'
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
