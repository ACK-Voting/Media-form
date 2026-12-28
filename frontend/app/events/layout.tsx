import { pageMetadata } from '@/lib/pageMetadata';

export const metadata = pageMetadata(
  'Events',
  'Upcoming services, fellowships and special events at ACK Mombasa Memorial Cathedral.',
  '/events'
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
