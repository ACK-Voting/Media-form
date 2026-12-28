import { pageMetadata } from '@/lib/pageMetadata';

export const metadata = pageMetadata(
  'Ministries',
  'Ministries and fellowships at ACK Mombasa Memorial Cathedral: who they serve, when they meet and how to join.',
  '/ministries'
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
