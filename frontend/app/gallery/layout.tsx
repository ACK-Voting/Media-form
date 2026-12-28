import { pageMetadata } from '@/lib/pageMetadata';

export const metadata = pageMetadata(
  'Photo Gallery',
  'Photos from worship, fellowship and special events at ACK Mombasa Memorial Cathedral.',
  '/gallery'
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
