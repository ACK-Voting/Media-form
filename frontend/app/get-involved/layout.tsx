import { pageMetadata } from '@/lib/pageMetadata';

export const metadata = pageMetadata(
  'Get Involved',
  'Become a member, join a ministry or volunteer at ACK Mombasa Memorial Cathedral.',
  '/get-involved'
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
