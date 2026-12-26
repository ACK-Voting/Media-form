'use client';

import { useState, useMemo, useEffect } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '../../_components/Navbar';
import Footer from '../../_components/Footer';
import { useMinistriesStore } from '@/stores/cms/ministriesStore';
import { useEventsStore } from '@/stores/cms/eventsStore';
import { useGalleryStore } from '@/stores/cms/galleryStore';
import { useMinistryPostsStore } from '@/stores/cms/ministryPostsStore';
import type { MinistryPost, ChurchEvent } from '../../_data/contentTypes';
import EnquiryModal from '@/app/_components/EnquiryModal';
import { gradientFor } from '@/lib/ministryTheme';
import EventRegistrationModal from '@/app/_components/EventRegistrationModal';

type Tab = 'about' | 'updates' | 'gallery' | 'events';

const postCategoryColors: Record<MinistryPost['category'], string> = {
  Update: 'bg-blue-100 text-blue-700 border border-blue-200',
  Event: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
  Announcement: 'bg-amber-100 text-amber-700 border border-amber-200',
  Devotional: 'bg-purple-100 text-purple-700 border border-purple-200',
};

// Gallery dates in the CMS are free text — seeded records carry "April 2026"
// while the editor writes ISO. Anything Date cannot parse is shown as typed
// rather than as "Invalid Date".
function formatDate(d: string) {
  if (!d) return '';
  const parsed = new Date(d);
  if (Number.isNaN(parsed.getTime())) return d;
  return parsed.toLocaleDateString('en-KE', { day: 'numeric', month: 'long', year: 'numeric' });
}

export default function MinistryDetailPage() {
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [shareFailed, setShareFailed] = useState(false);
  const ministries = useMinistriesStore((s) => s.ministries);
  const ministriesLoaded = useMinistriesStore((s) => s.loaded);
  const events = useEventsStore((s) => s.events);
  const galleryItems = useGalleryStore((s) => s.items);
  const allPosts = useMinistryPostsStore((s) => s.posts);

  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();

  // The open tab lives in the URL, so /ministries/choir?tab=gallery is a link
  // someone can actually send. Tab state was local, which meant every share of
  // this page landed the reader back on About.
  const tabParam = searchParams.get('tab');
  const activeTab: Tab = (['about', 'updates', 'gallery', 'events'] as const).includes(tabParam as Tab)
    ? (tabParam as Tab)
    : 'about';

  function setActiveTab(tab: Tab) {
    // replace, not push: flicking through tabs should not fill the back button
    // with steps the reader has to press their way out of.
    router.replace(tab === 'about' ? `/ministries/${slug}` : `/ministries/${slug}?tab=${tab}`, { scroll: false });
  }
  const [lightboxItem, setLightboxItem] = useState<string | null>(null);
  const [registerFor, setRegisterFor] = useState<ChurchEvent | null>(null);
  const [posterImage, setPosterImage] = useState<string | null>(null);

  const ministry = ministries.find((m) => m.slug === slug);

  const ministryPostsList = useMemo(
    () => allPosts.filter((p) => p.ministrySlug === slug && p.published),
    [allPosts, slug]
  );

  const ministryGallery = useMemo(
    () => galleryItems.filter((g) => g.ministrySlug === slug),
    [galleryItems, slug]
  );

  // The tab used to be headed "Upcoming Events" over an unsorted list that
  // included events that had already happened. Split by date so nothing that
  // has passed is advertised as upcoming.
  const { upcomingEvents, pastEvents } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const mine = events
      .filter((e) => e.ministrySlug === slug)
      .sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''));
    const isPast = (d: string) => {
      const when = new Date(d);
      return !Number.isNaN(when.getTime()) && when < today;
    };
    return {
      upcomingEvents: mine.filter((e) => !isPast(e.date)),
      pastEvents: mine.filter((e) => isPast(e.date)).reverse(),
    };
  }, [events, slug]);

  const ministryEvents = useMemo(
    () => [...upcomingEvents, ...pastEvents],
    [upcomingEvents, pastEvents]
  );

  // Was `.slice(0, 3)` on the raw list, so every one of the nineteen ministry
  // pages recommended the same three. Same category first — a visitor reading
  // about Mother's Union is likelier to want AWF than the media team.
  const otherMinistries = useMemo(() => {
    const rest = ministries.filter((m) => m.slug !== slug);
    const category = ministries.find((m) => m.slug === slug)?.category;
    const sameCategory = rest.filter((m) => m.category === category);
    const elsewhere = rest.filter((m) => m.category !== category);
    return [...sameCategory, ...elsewhere].slice(0, 3);
  }, [ministries, slug]);

  const lightboxPhoto = lightboxItem ? galleryItems.find((g) => g.id === lightboxItem) : null;

  // Escape closes the lightbox, and the page behind it stops scrolling while
  // it is open — otherwise a scroll gesture over the overlay moves the article.
  useEffect(() => {
    if (!lightboxItem) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setLightboxItem(null); };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [lightboxItem]);

  // navigator.clipboard is undefined outside a secure context, and the write
  // rejects if the tab has lost focus — either way the unhandled promise used
  // to fail silently while the button still claimed "Link Copied". On a phone
  // the native share sheet is the better answer anyway.
  async function handleShare() {
    if (typeof window === 'undefined') return;
    const url = window.location.href;

    if (navigator.share) {
      try {
        await navigator.share({ title: ministry?.name ?? 'Ministry', url });
        return;
      } catch {
        // Dismissed by the user, or unavailable — fall through to copying.
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setShareFailed(true);
      setTimeout(() => setShareFailed(false), 3000);
    }
  }

  // Until the content API answers, `ministries` is empty and every slug looks
  // like a 404. Showing "Ministry Not Found" there is wrong twice over: it is
  // a lie on a cold load, and it is what a visitor sees permanently if the
  // backend is down.
  if (!ministriesLoaded) {
    return (
      <div className="min-h-screen bg-slate-50 font-sans">
        <Navbar />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-24" aria-busy="true" aria-label="Loading ministry">
          <div className="animate-pulse space-y-6">
            <div className="h-10 w-2/3 bg-slate-200 rounded-2xl" />
            <div className="h-4 w-1/3 bg-slate-200 rounded-full" />
            <div className="h-4 w-full bg-slate-100 rounded-full" />
            <div className="h-4 w-5/6 bg-slate-100 rounded-full" />
            <div className="grid lg:grid-cols-3 gap-8 pt-8">
              <div className="lg:col-span-2 h-64 bg-slate-100 rounded-3xl" />
              <div className="h-64 bg-slate-100 rounded-3xl" />
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!ministry) {
    return (
      <div className="min-h-screen bg-slate-50 font-sans">
        <Navbar />
        <div className="flex flex-col items-center justify-center min-h-[65vh] text-center px-4 py-20">
          <div className="w-16 h-16 rounded-3xl bg-red-50 text-red-600 flex items-center justify-center mb-4 shadow-sm">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h1 className="text-3xl font-black text-slate-900 mb-2">Ministry Not Found</h1>
          <p className="text-slate-500 mb-8 max-w-md">The ministry group you are searching for does not exist or may have been updated.</p>
          <Link href="/ministries" className="bg-slate-900 text-white px-6 py-3.5 rounded-2xl font-bold text-sm hover:bg-slate-800 transition-colors shadow-md">
            ← Explore All Cathedral Ministries
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  // All four tabs are always offered. An empty one still tells the reader the
  // ministry has a gallery, updates and an events diary — and each has its own
  // "nothing here yet" panel — so the section is visibly part of the site
  // rather than something that appears out of nowhere once the first photo is
  // uploaded.
  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: 'about', label: 'About & Overview', count: 0 },
    { id: 'updates', label: 'Updates & Devotionals', count: ministryPostsList.length },
    { id: 'gallery', label: 'Photo Gallery', count: ministryGallery.length },
    { id: 'events', label: 'Events & Schedule', count: ministryEvents.length },
  ];

  const currentTab = activeTab;

  // The Ministry Details card. Each row appears only where the CMS holds a
  // value: these used to fall back to 'Cathedral Clergy', 'Regular Weekly
  // Meetings', 'Cathedral Grounds' and 'Open to All Members', so every page
  // published a leader and a membership policy nobody had stated. An absent
  // fact is left absent rather than shown as an empty labelled row.
  //
  // The same three facts appear as chips in the hero, but those are `lg:hidden`
  // — on a phone the sidebar sits a long way below the article, so the chips
  // carry them above the fold there and this card carries them on desktop.
  // Neither screen shows both.
  const keyInfo = [
    ministry.leader && {
      icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
      color: 'bg-blue-50 text-blue-700 border-blue-100',
      label: 'Leader', value: ministry.leader, sub: ministry.leaderTitle,
    },
    ministry.schedule && {
      icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z',
      color: 'bg-emerald-50 text-emerald-700 border-emerald-100',
      label: 'Schedule', value: ministry.schedule, sub: undefined,
    },
    ministry.location && {
      icon: 'M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0zM15 11a3 3 0 11-6 0 3 3 0 016 0z',
      color: 'bg-amber-50 text-amber-700 border-amber-100',
      label: 'Location', value: ministry.location, sub: undefined,
    },
    ministry.members && {
      icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z',
      color: 'bg-purple-50 text-purple-700 border-purple-100',
      label: 'Membership', value: ministry.members, sub: undefined,
    },
  ].filter(Boolean) as { icon: string; color: string; label: string; value: string; sub?: string }[];

  return (
    <div className="min-h-screen bg-slate-50 font-sans selection:bg-blue-600 selection:text-white">
      <Navbar />

      {/* Branded Hero Banner.

          Every ministry carries its own gradient in `ministry.color` — pink for
          Children's, blue for KAYO, amber for the Choir — and the card grid and
          the icon medallion already use it. The hero did not: all twelve pages
          opened on the same slate-and-blue wash, so they were indistinguishable
          above the fold.

          The colour is laid over a dark base rather than used neat: these are
          500-level gradients meant for small blocks, and white text on them at
          full strength fails contrast. At this opacity each ministry reads as
          its own while the heading stays legible. */}
      <section className="relative bg-slate-950 text-white pt-28 pb-16 overflow-hidden">
        <div className={`absolute inset-0 bg-gradient-to-br ${gradientFor(ministry)} opacity-40`} />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/80 via-slate-950/70 to-slate-950/90" />
        <div className={`absolute -top-24 right-0 w-[28rem] h-[28rem] bg-gradient-to-br ${gradientFor(ministry)} opacity-25 blur-3xl rounded-full pointer-events-none`} />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 z-10">
          {/* Breadcrumb Header */}
          <div className="flex items-center justify-between flex-wrap gap-4 mb-6">
            <Link href="/ministries" className="inline-flex items-center gap-2 text-slate-300 hover:text-white text-xs font-extrabold uppercase tracking-wider group transition-colors">
              <svg className="w-4 h-4 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
              </svg>
              All Ministries
            </Link>

            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-xs font-bold uppercase tracking-widest text-white/90 border border-white/15">
                {ministry.category}
              </span>
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-start justify-between gap-8">
            <div className="flex-1">
              <div className="flex items-center gap-4 mb-4">
                {/* The uploaded logo where there is one, on white so a
                    transparent PNG drawn in dark ink is still visible against
                    the dark hero. */}
                {ministry.logo ? (
                  <div className="w-16 h-16 rounded-2xl bg-white flex items-center justify-center shadow-xl flex-shrink-0 border border-white/20 overflow-hidden p-1.5">
                    <img src={ministry.logo} alt={`${ministry.name} logo`} className="w-full h-full object-contain" />
                  </div>
                ) : (
                  <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${gradientFor(ministry)} text-white flex items-center justify-center shadow-xl flex-shrink-0 border border-white/20`}>
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={ministry.icon || 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z'} />
                    </svg>
                  </div>
                )}
                <div>
                  <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight leading-tight text-white">{ministry.name}</h1>

                </div>
              </div>

              <p className="text-slate-200 text-base sm:text-lg max-w-3xl font-normal leading-relaxed mt-2">
                {ministry.description}
              </p>

              {/* When, where and who, above the fold on a phone — where the
                  Ministry Details card sits below the whole article. Hidden from
                  `lg` up, because there the card is level with the hero and
                  showing both said everything twice. */}
              {(ministry.schedule || ministry.location || ministry.leader) && (
                <div className="flex flex-wrap gap-2.5 mt-6 lg:hidden">
                  {ministry.schedule && (
                    <span className="inline-flex items-center gap-2 px-3.5 py-2 bg-white/10 backdrop-blur-md rounded-xl text-xs font-semibold text-white border border-white/15">
                      <svg className="w-3.5 h-3.5 text-blue-200 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      {ministry.schedule}
                    </span>
                  )}
                  {ministry.location && (
                    <span className="inline-flex items-center gap-2 px-3.5 py-2 bg-white/10 backdrop-blur-md rounded-xl text-xs font-semibold text-white border border-white/15">
                      <svg className="w-3.5 h-3.5 text-amber-200 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0zM15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      {ministry.location}
                    </span>
                  )}
                  {ministry.leader && (
                    <span className="inline-flex items-center gap-2 px-3.5 py-2 bg-white/10 backdrop-blur-md rounded-xl text-xs font-semibold text-white border border-white/15">
                      <svg className="w-3.5 h-3.5 text-emerald-200 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      {ministry.leaderTitle ? `${ministry.leaderTitle}: ` : ''}{ministry.leader}
                    </span>
                  )}
                </div>
              )}

              {ministry.tags && ministry.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-4">
                  {ministry.tags.map((tag) => (
                    <span key={tag} className="px-3 py-1 bg-white/5 rounded-full text-xs font-semibold text-slate-300 border border-white/10">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Action CTA Box */}
            <div className="flex flex-col sm:flex-row md:flex-col gap-3 flex-shrink-0">
              <button
                onClick={() => setEnquiryOpen(true)}
                className="px-6 py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm rounded-2xl shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
              >
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <span>Get in Touch / Join</span>
              </button>

              <button
                onClick={handleShare}
                className="px-5 py-3.5 bg-white/10 hover:bg-white/20 backdrop-blur-md text-slate-200 font-semibold text-sm rounded-2xl border border-white/15 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 100-2.684 3 3 0 000 2.684zm0 9.316a3 3 0 100-2.684 3 3 0 000 2.684z" />
                </svg>
                <span>{copiedLink ? '✓ Link Copied' : shareFailed ? 'Copy Failed' : 'Share Ministry'}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Sticky Tab Navigation Bar */}
      <div className="bg-white/95 backdrop-blur-md border-b border-slate-200/80 sticky top-[72px] z-30 shadow-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex gap-2 overflow-x-auto scrollbar-hide py-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-5 py-3 text-xs font-bold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                  currentTab === tab.id
                    ? 'bg-slate-900 text-white shadow-md shadow-slate-900/20'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span>{tab.label}</span>
                {/* A "0" badge on every tab was noise; the empty panel behind
                    the tab says the same thing more usefully. */}
                {tab.count > 0 && (
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                    currentTab === tab.id ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tab Content Container */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">

        {/* ── ABOUT TAB ── */}
        {currentTab === 'about' && (
          <div className="grid lg:grid-cols-3 gap-10">
            {/* Left Main Column */}
            <div className="lg:col-span-2 space-y-8">
              <div className="bg-white rounded-3xl p-8 border border-slate-200/80 shadow-xs space-y-4">
                <h2 className="text-2xl font-black text-slate-900">About {ministry.name}</h2>
                {/* Several ministries were created from the office's group
                    leaders list and have no write-up yet. An empty card with a
                    heading and nothing under it looks broken, so say what is
                    actually true instead. */}
                {(ministry.longDescription || ministry.description || '').trim() ? (
                  <div className="text-slate-700 leading-relaxed text-base space-y-4 font-normal">
                    {(ministry.longDescription || ministry.description || '').split('\n').map((para, i) => (
                      para.trim() ? <p key={i}>{para}</p> : null
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-500 text-sm leading-relaxed">
                    A full description of {ministry.name} is on its way.
                    {ministry.leader ? ` In the meantime, ${ministry.leader} can tell you more — ` : ' In the meantime, '}
                    send us a message and we will put you in touch.
                  </p>
                )}
              </div>

              {/* Bottom Call to Action Card */}
              <div className="p-8 rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white shadow-xl border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-6">
                <div>
                  <h3 className="text-xl font-bold mb-1">Become Part of {ministry.name}</h3>
                  {/* Was "We welcome all members to join our regular meetings",
                      which asserts a meeting pattern the CMS may not hold. The
                      schedule, where there is one, is in Key Information. */}
                  <p className="text-slate-300 text-xs leading-relaxed">
                    Everyone is welcome. Send us a message and we will put you in touch.
                  </p>
                </div>
                <button
                  onClick={() => setEnquiryOpen(true)}
                  className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl transition-all shadow-md flex-shrink-0 cursor-pointer"
                >
                  Join Ministry Now
                </button>
              </div>
            </div>

            {/* Right Sidebar */}
            <div className="space-y-6 lg:sticky lg:top-36 lg:self-start">
              <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6">
                <h3 className="font-bold text-slate-900 text-base border-b border-slate-100 pb-3 flex items-center gap-2">
                  <span>📌</span> Ministry Details
                </h3>

                <div className="space-y-4">
                  {/* Every row renders only if the CMS holds a value for it.
                      These used to fall back to 'Cathedral Clergy',
                      'Open to All Members' and the like, publishing a leader
                      and a membership policy nobody had stated. An absent fact
                      is left absent. */}
                  {keyInfo.map(({ icon, color, label, value, sub }) => (
                    <div key={label} className="flex items-start gap-3">
                      {/* The leader's portrait takes the place of the icon when
                          one has been uploaded; every other row keeps its icon. */}
                      {label === 'Leader' && ministry.leaderPhoto ? (
                        <img
                          src={ministry.leaderPhoto}
                          alt={ministry.leader}
                          className="w-9 h-9 rounded-full object-cover flex-shrink-0 mt-0.5 ring-1 ring-slate-200"
                        />
                      ) : (
                        <div className={`w-9 h-9 rounded-xl ${color} border flex items-center justify-center flex-shrink-0 mt-0.5 shadow-2xs`}>
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={icon} />
                          </svg>
                        </div>
                      )}
                      <div>
                        <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">{label}</p>
                        <p className="text-slate-900 font-bold text-xs mt-0.5">{value}</p>
                        {sub && <p className="text-slate-500 text-[11px] font-medium">{sub}</p>}
                      </div>
                    </div>
                  ))}

                  {/* Committee names only. The numbers are held in the private
                      `ministryContacts` section and are never fetched by the
                      public site — visitors reach the leader through the
                      enquiry form below. */}
                  {(ministry.officials ?? []).filter((o) => o.name.trim()).map((o) => (
                    <div key={o.id} className="flex items-start gap-3">
                      {o.photo ? (
                        <img src={o.photo} alt={o.name}
                          className="w-9 h-9 rounded-full object-cover flex-shrink-0 mt-0.5 ring-1 ring-slate-200" />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center flex-shrink-0 mt-0.5 text-xs font-black">
                          {(o.name.trim()[0] || '?').toUpperCase()}
                        </div>
                      )}
                      <div>
                        <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">{o.role || 'Committee'}</p>
                        <p className="text-slate-900 font-bold text-xs mt-0.5">{o.name}</p>
                      </div>
                    </div>
                  ))}

                  {ministry.contact && (
                    <div className="flex items-start gap-3 pt-2 border-t border-slate-100">
                      <div className="w-9 h-9 rounded-xl bg-red-50 text-red-700 border border-red-100 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-2xs">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <div>
                        <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Contact Email</p>
                        <a href={`mailto:${ministry.contact}`} className="text-blue-600 font-bold text-xs hover:underline block truncate mt-0.5">
                          {ministry.contact}
                        </a>
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-1 border-t border-slate-100 space-y-3">
                  <p className="text-[11px] text-slate-500 leading-relaxed pt-3">
                    {ministry.leader
                      ? <>Send a message and {ministry.leaderTitle ? `the ${ministry.leaderTitle.toLowerCase()}, ` : ''}<span className="font-bold text-slate-700">{ministry.leader}</span>, will get back to you.</>
                      : <>Send a message and someone from {ministry.name} will get back to you.</>}
                  </p>
                  <button
                    onClick={() => setEnquiryOpen(true)}
                    className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-2xl transition-colors shadow-sm cursor-pointer"
                  >
                    Send Direct Enquiry
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── UPDATES TAB ── */}
        {currentTab === 'updates' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-black text-slate-900">{ministry.name} Posts & Updates</h2>
                <p className="text-slate-500 text-xs mt-1">Devotionals, announcements, and news from ministry leadership</p>
              </div>
            </div>

            {ministryPostsList.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-6">
                {ministryPostsList.map((post) => (
                  <Link key={post.id} href={`/ministries/${slug}/updates/${post.slug}`}>
                    <article className="group bg-white rounded-3xl border border-slate-200/80 overflow-hidden hover:border-blue-300 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between h-full">
                      {post.image && (
                        <div className="h-44 overflow-hidden bg-slate-100">
                          <img src={post.image} alt="" loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                        </div>
                      )}
                      <div className="p-6 pb-0">
                        <div className="flex items-center gap-2 mb-3">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${postCategoryColors[post.category] || 'bg-slate-100 text-slate-700'}`}>
                            {post.category}
                          </span>
                          <span className="text-slate-400 text-xs font-medium">{formatDate(post.date)}</span>
                        </div>
                        <h3 className="font-bold text-slate-900 text-lg mb-2 group-hover:text-blue-700 transition-colors leading-snug">
                          {post.title}
                        </h3>
                        <p className="text-slate-600 text-xs line-clamp-3 leading-relaxed mb-4">
                          {post.excerpt || post.content}
                        </p>
                      </div>

                      <div className="m-6 mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-blue-600 group-hover:text-blue-700">
                        <span>Read full article</span>
                        <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </div>
                    </article>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-24 bg-white rounded-3xl border border-slate-200 shadow-sm max-w-xl mx-auto px-6">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3 shadow-xs">
                  <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                  </svg>
                </div>
                <h3 className="font-bold text-slate-800 text-base">No Updates Yet</h3>
                <p className="text-xs text-slate-500 mt-1">Updates and devotionals for {ministry.name} will appear here soon.</p>
              </div>
            )}
          </div>
        )}

        {/* ── GALLERY TAB ── */}
        {currentTab === 'gallery' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-black text-slate-900">{ministry.name} Gallery</h2>
                <p className="text-slate-500 text-xs mt-1">Photo and video highlights from fellowship and events</p>
              </div>
            </div>

            {ministryGallery.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {ministryGallery.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setLightboxItem(item.id)}
                    className="relative rounded-2xl overflow-hidden aspect-square bg-slate-900 group shadow-xs hover:shadow-xl transition-all duration-300 cursor-pointer"
                  >
                    {item.photo ? (
                      <img src={item.photo} alt={item.caption} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-900 to-indigo-950">
                        <svg className="w-8 h-8 text-white/30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                    )}
                    {/* Overlay only where there is a real caption or date to
                        show; an uncaptioned photo used to be labelled
                        "Ministry Moment", which is a caption nobody wrote. */}
                    {(item.caption || item.date) && (
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-4 flex flex-col justify-end text-left">
                        {item.caption && <p className="text-white text-xs font-bold line-clamp-2">{item.caption}</p>}
                        {item.date && <span className="text-[10px] text-slate-300 mt-1 font-medium">{formatDate(item.date)}</span>}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-center py-24 bg-white rounded-3xl border border-slate-200 shadow-sm max-w-xl mx-auto px-6">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3 shadow-xs">
                  <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <h3 className="font-bold text-slate-800 text-base">No Photos Yet</h3>
                <p className="text-xs text-slate-500 mt-1">Photo highlights from {ministry.name} activities will be posted here.</p>
              </div>
            )}
          </div>
        )}

        {/* ── EVENTS TAB ── */}
        {currentTab === 'events' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-black text-slate-900">{ministry.name} Events</h2>
                <p className="text-slate-500 text-xs mt-1">Fellowship schedules, seminars, and special services</p>
              </div>
            </div>

            {upcomingEvents.length === 0 && pastEvents.length > 0 && (
              <p className="text-xs font-semibold text-slate-500 bg-slate-100 border border-slate-200 rounded-xl px-4 py-3">
                Nothing is scheduled at the moment. Below is what this ministry has held recently.
              </p>
            )}

            {ministryEvents.length > 0 ? (
              <div className="grid gap-4">
                {ministryEvents.map((event) => {
                  const isPast = !upcomingEvents.includes(event);
                  const when = new Date(event.date);
                  const dated = !Number.isNaN(when.getTime());
                  return (
                  <div key={event.id} className={`bg-white rounded-3xl border p-6 shadow-xs transition-shadow flex flex-col sm:flex-row sm:items-center justify-between gap-6 ${isPast ? 'border-slate-200/60 opacity-70' : 'border-slate-200/80 hover:shadow-md'}`}>
                    <div className="flex items-start gap-4">
                      {/* The poster, where one has been uploaded. Opens full
                          size, the way the gallery does. */}
                      {event.image && (
                        <button
                          onClick={() => setPosterImage(event.image ?? null)}
                          className="hidden sm:block w-24 h-28 rounded-2xl overflow-hidden flex-shrink-0 bg-slate-100 cursor-pointer group/poster"
                          aria-label={`View poster for ${event.title}`}
                        >
                          <img src={event.image} alt="" loading="lazy"
                            className="w-full h-full object-cover group-hover/poster:scale-105 transition-transform duration-500" />
                        </button>
                      )}
                      {/* Date Badge */}
                      {/* An unparseable or missing date used to render as
                          "Invalid Date" over "NaN". */}
                      <div className={`rounded-2xl p-3.5 text-center min-w-[70px] flex-shrink-0 shadow-md ${isPast ? 'bg-slate-400 text-white' : 'bg-slate-900 text-white'}`}>
                        {dated ? (
                          <>
                            <p className={`text-[10px] font-black uppercase tracking-wider ${isPast ? 'text-white/80' : 'text-blue-300'}`}>
                              {when.toLocaleDateString('en-KE', { month: 'short' })}
                            </p>
                            <p className="text-2xl font-black leading-none mt-1">{when.getDate()}</p>
                          </>
                        ) : (
                          <p className="text-[10px] font-black uppercase tracking-wider py-2">Date TBC</p>
                        )}
                      </div>

                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1.5">
                          <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
                            {event.category}
                          </span>
                          {isPast && (
                            <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200">
                              Past
                            </span>
                          )}
                          {!isPast && event.registrationRequired && (
                            <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                              Registration Required
                            </span>
                          )}
                        </div>
                        <h3 className="font-bold text-slate-900 text-base">{event.title}</h3>
                        {/* Time and venue are shown only when the CMS has them.
                            'TBA' and 'Cathedral Grounds' were being printed for
                            events whose venue nobody had set. */}
                        {(event.time || event.location) && (
                          <p className="text-xs text-slate-500 mt-1 font-medium">
                            {[event.time && `⏰ ${event.time}`, event.location && `📍 ${event.location}`]
                              .filter(Boolean).join(' · ')}
                          </p>
                        )}
                        {event.description && <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">{event.description}</p>}
                      </div>
                    </div>

                    {/* Registration only where the event asks for it. This was
                        one "Inquire / Register" button opening the general
                        enquiry form for every event — so an event needing names
                        and numbers collected neither, and one needing nothing
                        still invited a sign-up. */}
                    {!isPast && (
                      event.registrationRequired ? (
                        <button
                          onClick={() => setRegisterFor(event)}
                          disabled={event.spotsLeft === 0}
                          className={`px-5 py-2.5 text-xs font-bold rounded-xl transition-colors self-start sm:self-center shadow-xs whitespace-nowrap ${
                            event.spotsLeft === 0
                              ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                              : 'bg-blue-600 hover:bg-blue-500 text-white cursor-pointer'
                          }`}
                        >
                          {event.spotsLeft === 0 ? 'Event Full' : 'Register'}
                        </button>
                      ) : (
                        <button
                          onClick={() => setEnquiryOpen(true)}
                          className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-colors self-start sm:self-center shadow-xs cursor-pointer whitespace-nowrap"
                        >
                          Ask a Question
                        </button>
                      )
                    )}
                  </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-24 bg-white rounded-3xl border border-slate-200 shadow-sm max-w-xl mx-auto px-6">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3 shadow-xs">
                  <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <h3 className="font-bold text-slate-800 text-base">No Scheduled Events</h3>
                <p className="text-xs text-slate-500 mt-1">Upcoming meetings and events for {ministry.name} will be listed here.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Explore Other Ministries Section */}
      <section className="bg-slate-100 border-t border-slate-200/80 py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl font-black text-slate-900">Explore Other Cathedral Ministries</h2>
              <p className="text-xs text-slate-500 mt-0.5">Find other fellowship groups across ACK Mombasa Memorial Cathedral</p>
            </div>
            <Link href="/ministries" className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1">
              <span>View All</span>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {otherMinistries.map((m) => (
              <Link key={m.slug} href={`/ministries/${m.slug}`}>
                <div className="group bg-white p-6 rounded-3xl border border-slate-200/80 hover:border-blue-300 shadow-xs hover:shadow-xl transition-all duration-300 h-full flex flex-col justify-between">
                  <div>
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-slate-100 text-slate-700 mb-3">
                      {m.category}
                    </span>
                    <h3 className="font-bold text-slate-900 text-lg mb-1 group-hover:text-blue-700 transition-colors">{m.name}</h3>
                    <p className="text-slate-600 text-xs line-clamp-2 leading-relaxed">{m.description}</p>
                  </div>
                  <div className="mt-5 pt-3 border-t border-slate-100 flex items-center gap-1 text-xs font-bold text-blue-600 group-hover:gap-2 transition-all">
                    <span>Explore Ministry</span>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Lightbox Modal */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setLightboxItem(null)}
          role="dialog"
          aria-modal="true"
          aria-label={lightboxPhoto.caption || 'Ministry photo'}
        >
          {/* Had no handler of its own — it only worked because the click
              bubbled to the backdrop, which broke the moment anything inside
              stopped propagation. */}
          <button
            onClick={() => setLightboxItem(null)}
            aria-label="Close photo"
            className="absolute top-6 right-6 text-white/70 hover:text-white p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          <div className="max-w-4xl w-full" onClick={(e) => e.stopPropagation()}>
            {lightboxPhoto.photo ? (
              <img src={lightboxPhoto.photo} alt={lightboxPhoto.caption} className="w-full rounded-2xl max-h-[75vh] object-contain shadow-2xl" />
            ) : (
              <div className="w-full h-80 rounded-2xl bg-slate-900 flex items-center justify-center">
                <svg className="w-16 h-16 text-white/20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
            )}
            {(lightboxPhoto.caption || lightboxPhoto.date) && (
              <div className="mt-4 text-center">
                {lightboxPhoto.caption && <p className="text-white font-bold text-base">{lightboxPhoto.caption}</p>}
                {lightboxPhoto.date && <p className="text-slate-400 text-xs mt-1">{formatDate(lightboxPhoto.date)}</p>}
              </div>
            )}
          </div>
        </div>
      )}

      <EventRegistrationModal event={registerFor} onClose={() => setRegisterFor(null)} />

      {posterImage && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setPosterImage(null)} role="dialog" aria-modal="true" aria-label="Event poster">
          <button onClick={() => setPosterImage(null)} aria-label="Close poster"
            className="absolute top-6 right-6 text-white/70 hover:text-white p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          <img src={posterImage} alt="Event poster" onClick={(e) => e.stopPropagation()}
            className="max-w-3xl w-full rounded-2xl max-h-[85vh] object-contain shadow-2xl" />
        </div>
      )}

      <EnquiryModal
        open={enquiryOpen}
        onClose={() => setEnquiryOpen(false)}
        title={`Join ${ministry.name}`}
        intro="Tell us a little about yourself and the ministry leader will get in touch with you."
        subject={`Ministry enquiry — ${ministry.name}`}
        submitLabel="Send Enquiry"
        extraFields={[{ name: 'ministry', label: 'Ministry', fixedValue: ministry.name }]}
      />

      <Footer />
    </div>
  );
}
