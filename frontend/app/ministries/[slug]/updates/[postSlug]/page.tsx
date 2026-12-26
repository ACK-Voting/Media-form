'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import Navbar from '../../../../_components/Navbar';
import Footer from '../../../../_components/Footer';
import { useMinistriesStore } from '@/stores/cms/ministriesStore';
import { useMinistryPostsStore } from '@/stores/cms/ministryPostsStore';
import type { MinistryPost } from '../../../../_data/contentTypes';
import { gradientFor } from '@/lib/ministryTheme';

const categoryColors: Record<MinistryPost['category'], string> = {
  Update: 'bg-blue-50 text-blue-700 border border-blue-200',
  Event: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  Announcement: 'bg-amber-50 text-amber-700 border border-amber-200',
  Devotional: 'bg-purple-50 text-purple-700 border border-purple-200',
};

function formatDate(d: string) {
  if (!d) return '';
  const parsed = new Date(d);
  if (Number.isNaN(parsed.getTime())) return d;
  return parsed.toLocaleDateString('en-KE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

export default function MinistryPostDetailPage() {
  const ministries = useMinistriesStore((s) => s.ministries);
  const ministriesLoaded = useMinistriesStore((s) => s.loaded);
  const posts = useMinistryPostsStore((s) => s.posts);
  const postsLoaded = useMinistryPostsStore((s) => s.loaded);

  const { slug, postSlug } = useParams<{ slug: string; postSlug: string }>();

  const post = posts.find((p) => p.slug === postSlug && p.ministrySlug === slug);
  const ministry = ministries.find((m) => m.slug === slug);

  // Both stores start empty, so before the content API answers every URL looks
  // like a missing post — including a link someone shared that is perfectly
  // valid.
  if (!ministriesLoaded || !postsLoaded) {
    return (
      <div className="min-h-screen bg-slate-50 font-sans">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-24" aria-busy="true" aria-label="Loading update">
          <div className="animate-pulse space-y-5">
            <div className="h-4 w-32 bg-slate-200 rounded-full" />
            <div className="h-10 w-4/5 bg-slate-200 rounded-2xl" />
            <div className="h-4 w-48 bg-slate-100 rounded-full" />
            <div className="h-64 w-full bg-slate-100 rounded-3xl mt-8" />
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!post || !ministry) {
    return (
      <div className="min-h-screen bg-slate-50 font-sans">
        <Navbar />
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4 py-20">
          <div className="w-16 h-16 rounded-3xl bg-red-50 text-red-600 flex items-center justify-center mb-4 shadow-xs">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h1 className="text-3xl font-black text-slate-900 mb-2">Post Not Found</h1>
          <p className="text-slate-500 mb-6 text-sm">The update post you are looking for is no longer available.</p>
          <Link href={slug ? `/ministries/${slug}` : '/ministries'} className="bg-slate-900 text-white px-6 py-3 rounded-2xl font-bold text-xs hover:bg-slate-800 transition-colors shadow-md">
            Back to Ministry
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const related = posts
    .filter((p) => p.ministrySlug === slug && p.id !== post.id && p.published)
    .slice(0, 3);

  return (
    <div className="min-h-screen bg-slate-50 font-sans selection:bg-blue-600 selection:text-white">
      <Navbar />

      {/* Hero */}
      <div className={`relative bg-gradient-to-br ${gradientFor(ministry)} pt-28 pb-32 px-4 text-white overflow-hidden`}>
        <div className="absolute inset-0 bg-slate-950/30 mix-blend-overlay" />

        <div className="relative max-w-4xl mx-auto">
          {/* Breadcrumbs */}
          <div className="flex items-center gap-2 mb-6 text-xs font-bold uppercase tracking-wider text-white/80">
            <Link href={`/ministries/${slug}`} className="hover:text-white flex items-center gap-1.5 group transition-colors">
              <svg className="w-4 h-4 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
              </svg>
              <span>{ministry.name}</span>
            </Link>
            <span className="text-white/40">/</span>
            <span className="text-white/70">Updates</span>
          </div>

          <span className={`inline-block px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider mb-4 ${categoryColors[post.category] || 'bg-white/20 text-white'}`}>
            {post.category}
          </span>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black mb-6 leading-tight tracking-tight">{post.title}</h1>

          <div className="flex items-center gap-4 text-xs font-semibold text-white/90 flex-wrap pt-4 border-t border-white/15">
            {/* An unsigned post used to be credited to the ministry leader,
                then to "Ministry Team" — putting a real person's name against
                words they may not have written. No author, no byline. */}
            {post.author && (
              <>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center font-bold text-white">
                    👤
                  </div>
                  <span>{post.author}</span>
                </div>
                <span>·</span>
              </>
            )}
            {post.date && <span>📅 {formatDate(post.date)}</span>}
          </div>
        </div>
      </div>

      {/* Main Post Body */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {/* Pulled up over the hero so the image bridges the two, rather than
            sitting as a separate block below it. */}
        {post.image && (
          <img
            src={post.image}
            alt=""
            className="w-full max-h-[26rem] object-cover rounded-3xl shadow-lg -mt-28 mb-8 border border-white/10"
          />
        )}
        <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200/80 shadow-xs">
          <div
            className="rich-text text-base sm:text-lg"
            dangerouslySetInnerHTML={{ __html: post.content }}
          />

          {/* Author Box — falls back to the ministry itself, which is a fact,
              rather than to a named person, which would not be. */}
          <div className="mt-12 p-6 rounded-2xl bg-slate-50 border border-slate-100 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${gradientFor(ministry)} text-white flex items-center justify-center font-bold text-lg shadow-sm flex-shrink-0`}>
                👤
              </div>
              <div>
                <p className="font-bold text-slate-900 text-sm">{post.author || ministry.name}</p>
                <p className="text-xs text-slate-500 font-medium">
                  {post.author ? `${ministry.name} · ` : ''}ACK Mombasa Memorial Cathedral
                </p>
              </div>
            </div>

            <Link href={`/ministries/${slug}`} className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors shadow-2xs whitespace-nowrap">
              More from Ministry →
            </Link>
          </div>
        </div>

        {/* Related Updates */}
        {related.length > 0 && (
          <div className="mt-16">
            <h2 className="text-xl font-bold text-slate-900 mb-6">More Updates from {ministry.name}</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {related.map((rel) => (
                <Link key={rel.id} href={`/ministries/${slug}/updates/${rel.slug}`}>
                  <div className="group bg-white p-5 rounded-2xl border border-slate-200/80 hover:border-blue-300 shadow-xs hover:shadow-md transition-all h-full flex flex-col justify-between">
                    <div>
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase mb-2 ${categoryColors[rel.category]}`}>
                        {rel.category}
                      </span>
                      <h3 className="font-bold text-slate-900 text-sm group-hover:text-blue-700 transition-colors line-clamp-2">{rel.title}</h3>
                    </div>
                    <div className="mt-4 pt-2 border-t border-slate-100 text-xs font-bold text-blue-600 flex items-center justify-between">
                      <span>Read update</span>
                      <svg className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}

