import { pageMetadata } from '@/lib/pageMetadata';

export const metadata = pageMetadata(
  'About',
  'Who we are at ACK Mombasa Memorial Cathedral: our vision and mission, and the clergy and lay leaders who serve the congregation.',
  '/about'
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
