import { pageMetadata } from '@/lib/pageMetadata';

export const metadata = pageMetadata(
  'Contact & Visit',
  'Find ACK Mombasa Memorial Cathedral on Nkrumah Road, Mombasa: service times, office hours, directions, facility bookings and how to reach us.',
  '/contact'
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
