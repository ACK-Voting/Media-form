import { pageMetadata } from '@/lib/pageMetadata';

export const metadata = pageMetadata(
  'Our Staff',
  'Meet the staff of ACK Mombasa Memorial Cathedral.',
  '/staff'
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
