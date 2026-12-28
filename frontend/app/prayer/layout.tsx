import { pageMetadata } from '@/lib/pageMetadata';

export const metadata = pageMetadata(
  'Prayer',
  'Send a confidential prayer request to the ACK Mombasa Memorial Cathedral prayer team and see when we meet to pray.',
  '/prayer'
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
