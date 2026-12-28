import type { Metadata } from 'next';
import Link from 'next/link';
import Navbar from './_components/Navbar';
import Footer from './_components/Footer';

export const metadata: Metadata = { title: 'Page Not Found' };

const SUGGESTIONS = [
  { label: 'Service times & directions', href: '/contact' },
  { label: 'Events', href: '/events' },
  { label: 'Ministries', href: '/ministries' },
  { label: 'Sermons', href: '/sermons' },
];

export default function NotFound() {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 pt-32 pb-20">
        <div className="max-w-lg text-center">
          <p className="text-sm font-semibold tracking-widest uppercase text-blue-800 mb-3">Page not found</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">We can&apos;t find that page</h1>
          <p className="text-gray-600 mb-8">
            The address may have been typed wrongly, or the page may have moved. One of these may help:
          </p>
          <div className="flex flex-wrap justify-center gap-3 mb-8">
            {SUGGESTIONS.map((s) => (
              <Link key={s.href} href={s.href}
                className="px-4 py-2.5 rounded-xl border border-gray-300 text-sm font-semibold text-gray-800 hover:border-blue-800 hover:text-blue-900 transition-colors">
                {s.label}
              </Link>
            ))}
          </div>
          <Link href="/" className="inline-block bg-blue-900 text-white px-7 py-3 rounded-xl font-semibold hover:bg-blue-800 transition-colors">
            Go to the home page
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
