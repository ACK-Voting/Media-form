import type { Metadata } from 'next';

// Only reached from a link in an email, so it stays out of search results.
export const metadata: Metadata = {
  title: 'Unsubscribe',
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
