import { pageMetadata } from '@/lib/pageMetadata';

export const metadata = pageMetadata(
  'Give',
  'Give your offering or tithe to ACK Mombasa Memorial Cathedral.',
  '/give'
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
