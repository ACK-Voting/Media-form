'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '../_components/Navbar';
import Footer from '../_components/Footer';
import { useMinistriesStore } from '@/stores/cms/ministriesStore';
import { buildWeek, todayIndex, DAY_NAMES } from '@/lib/ministrySchedule';
import { gradientFor } from '@/lib/ministryTheme';
import { useMinistriesPageStore } from '@/stores/cms/ministriesPageStore';
import EnquiryModal from '@/app/_components/EnquiryModal';

/** Decoration for the "How to Get Involved" steps, cycled by position. Written
 *  out in full so Tailwind generates them — see lib/ministryTheme.ts. */
const STEP_SKINS = [
  { badge: 'bg-blue-100 text-blue-800 border-blue-200', accent: 'from-blue-600 to-indigo-600' },
  { badge: 'bg-purple-100 text-purple-800 border-purple-200', accent: 'from-purple-600 to-pink-600' },
  { badge: 'bg-emerald-100 text-emerald-800 border-emerald-200', accent: 'from-emerald-600 to-teal-600' },
  { badge: 'bg-amber-100 text-amber-800 border-amber-200', accent: 'from-amber-600 to-orange-600' },
];

/** The order categories are shown in when they are present in the CMS. */
const CATEGORY_ORDER = ['Core', 'Fellowship', 'Worship', 'Service'];

export default function MinistriesPage() {
  const ministries = useMinistriesStore((s) => s.ministries);
  const loaded = useMinistriesStore((s) => s.loaded);
  // The words around the ministries — hero, section intros, the joining steps.
  const copy = useMinistriesPageStore();
  const [activeFilter, setActiveFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [enquiryOpen, setEnquiryOpen] = useState(false);

  // Built from the ministries that actually exist rather than a fixed list, so
  // a filter never offers an empty bucket and — more importantly — a ministry
  // saved under a category nobody thought of still gets a tab instead of being
  // reachable only through search.
  const categories = useMemo(() => {
    const present = new Set(ministries.map((m) => m.category).filter(Boolean));
    const known = CATEGORY_ORDER.filter((c) => present.has(c as never));
    const extra = [...present].filter((c) => !CATEGORY_ORDER.includes(c)).sort();
    return ['All', ...known, ...extra];
  }, [ministries]);

  // A category that disappears (renamed in the CMS, or the list reloaded)
  // would otherwise leave the page stuck on an empty result set with no
  // visible filter to clear.
  const effectiveFilter = categories.includes(activeFilter) ? activeFilter : 'All';

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return ministries.filter((m) => {
      if (effectiveFilter !== 'All' && m.category !== effectiveFilter) return false;
      if (!q) return true;
      // Every field here is optional in the CMS — a half-filled ministry must
      // not take the whole page down with it.
      const haystack = [m.name, m.description, m.leader, m.location, ...(m.tags ?? [])];
      return haystack.some((v) => (v ?? '').toLowerCase().includes(q));
    });
  }, [ministries, effectiveFilter, searchQuery]);

  const isFiltering = searchQuery.trim() !== '' || effectiveFilter !== 'All';

  // Read out of the schedule text the office already writes. Nothing new is
  // stored for this and nothing is inferred — a ministry with no schedule
  // simply does not appear.
  const week = useMemo(() => buildWeek(ministries), [ministries]);

  // Rendered as null on the server and filled in on the client: the highlight
  // depends on the reader's own day, and a server-rendered "today" would be
  // whatever day the machine thought it was when the page was built.
  const [today, setToday] = useState<number | null>(null);
  useEffect(() => setToday(todayIndex()), []);

  // Which ministries gather today, so a card can say so. Empty until the
  // client mounts, which keeps the server and client markup identical.
  const meetingToday = useMemo(
    () => new Set(today === null ? [] : week.days[today].map((e) => e.ministry.slug)),
    [week, today]
  );

  return (
    <div className="min-h-screen bg-slate-50 font-sans selection:bg-blue-600 selection:text-white">
      <Navbar />

      {/* Hero Section */}
      <section className="pt-24 pb-20 relative bg-slate-900 text-white overflow-hidden">
        {/* Background Image with Dark Overlay + Gradient Glow */}
        <div
          className="absolute inset-0 bg-cover bg-center opacity-30 mix-blend-overlay"
          style={{ backgroundImage: "url('/Background.jpeg')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/80 via-slate-900/90 to-slate-950" />

        {/* Ambient Gradient Lighting Orbs */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-blue-600/20 blur-[120px] rounded-full pointer-events-none" />
        <div className="absolute bottom-0 right-10 w-[400px] h-[250px] bg-amber-500/15 blur-[100px] rounded-full pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 text-center z-10">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/20 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest text-blue-200 mb-6 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            {copy.heroEyebrow}
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight mb-4 leading-tight">
            {copy.heroTitle}{' '}
            <span className="bg-gradient-to-r from-blue-400 via-sky-300 to-amber-300 bg-clip-text text-transparent">{copy.heroTitleAccent}</span>
          </h1>
          <p className="text-lg sm:text-xl text-slate-300 max-w-2xl mx-auto font-normal leading-relaxed">
            {copy.heroIntro}
          </p>

          {/* Search Box inside Hero — hidden while there is nothing to search. */}
          <div className={`max-w-2xl mx-auto mt-8 ${ministries.length > 0 ? '' : 'hidden'}`}>
            <div className="relative flex items-center bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-2 shadow-2xl focus-within:border-blue-400/60 focus-within:ring-4 focus-within:ring-blue-500/20 transition-all">
              <svg className="w-6 h-6 text-slate-300 ml-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by ministry name, leader, or keyword..." aria-label="Search by ministry name, leader, or keyword"
                className="w-full px-4 py-3 bg-transparent text-white placeholder-slate-400 text-sm font-medium focus:outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="p-2 text-slate-400 hover:text-white mr-1 transition-colors"
                  title="Clear search"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          </div>

          {/* Counted from the CMS at render time. Nothing here is a stored
              figure: "1,500+ Volunteers" used to sit in this row and nobody
              had that number. A card is only drawn when there is something
              real to put in it — an empty CMS shows no stats rather than
              zeroes or a stand-in. */}
          {ministries.length > 0 && (
            <div className={`grid gap-4 mx-auto mt-10 ${categories.length > 2 ? 'grid-cols-2 max-w-sm' : 'grid-cols-1 max-w-[13rem]'}`}>
              <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-4 text-center">
                <p className="text-3xl font-black text-amber-400">{ministries.length}</p>
                <p className="text-xs font-semibold text-slate-300 mt-1 uppercase tracking-wider">
                  {ministries.length === 1 ? 'Active Ministry' : 'Active Ministries'}
                </p>
              </div>
              {categories.length > 2 && (
                <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-4 text-center">
                  <p className="text-3xl font-black text-sky-400">{categories.length - 1}</p>
                  <p className="text-xs font-semibold text-slate-300 mt-1 uppercase tracking-wider">Categories</p>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Sticky filter bar. Only drawn once there is something to filter —
          otherwise it is a row of zeroes pinned under the navbar. */}
      {ministries.length > 0 && (
        <section className="bg-white/90 backdrop-blur-md border-b border-slate-200/80 sticky top-[72px] z-30 shadow-xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto scrollbar-hide py-1">
              <span className="text-xs font-bold text-slate-600 uppercase tracking-wider mr-1 flex-shrink-0">Category:</span>
              {categories.map((f) => {
                const count = f === 'All' ? ministries.length : ministries.filter((m) => m.category === f).length;
                const isActive = effectiveFilter === f;

                return (
                  <button
                    key={f}
                    onClick={() => setActiveFilter(f)}
                    aria-pressed={isActive}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-slate-900 text-white shadow-md shadow-slate-900/20'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
                    }`}
                  >
                    <span>{f}</span>
                    <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
                    }`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="text-xs font-semibold text-slate-600 flex-shrink-0" aria-live="polite">
              Showing <span className="text-slate-900 font-bold">{filtered.length}</span> of {ministries.length}
            </div>
          </div>
        </section>
      )}

      {/* Ministries Grid */}
      <section className="py-16 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {!loaded ? (
            /* The content API has not answered yet. Without this the page
               claimed "No Ministries Found" for a moment on every cold load,
               and permanently whenever the backend was unreachable. */
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8" aria-busy="true" aria-label="Loading ministries">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden animate-pulse">
                  <div className="h-28 bg-slate-200" />
                  <div className="p-7 space-y-3">
                    <div className="h-5 w-2/3 bg-slate-200 rounded-full" />
                    <div className="h-3 w-1/3 bg-slate-100 rounded-full" />
                    <div className="h-3 w-full bg-slate-100 rounded-full" />
                    <div className="h-3 w-5/6 bg-slate-100 rounded-full" />
                    <div className="h-3 w-1/2 bg-slate-100 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : ministries.length === 0 ? (
            /* Loaded, and there is genuinely nothing published. Says so
               plainly rather than blaming a search the visitor never ran. */
            <div className="text-center py-24 bg-white rounded-3xl border border-slate-200 shadow-sm max-w-2xl mx-auto px-6">
              <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">Ministry Groups Are Being Prepared</h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">
                Our ministry listings are not published yet. Please get in touch and we will point you to the right group.
              </p>
              <button
                onClick={() => setEnquiryOpen(true)}
                className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-colors shadow-sm cursor-pointer"
              >
                Contact the Cathedral Office
              </button>
            </div>
          ) : filtered.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filtered.map((ministry) => (
                <Link
                  key={ministry.id}
                  href={`/ministries/${ministry.slug}`}
                  id={ministry.slug}
                  className="group bg-white rounded-3xl border border-slate-200/80 hover:border-blue-300 shadow-sm hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between overflow-hidden"
                >
                  <div>
                    {/* Top Decorative Banner Header */}
                    <div className={`h-28 bg-gradient-to-br ${gradientFor(ministry)} relative p-5 flex justify-between items-start`}>
                      <div className="absolute inset-0 bg-slate-950/20 mix-blend-overlay" />
                      
                      {/* Logo Medallion — the uploaded logo, or the ministry's
                          icon where none has been set yet. */}
                      {ministry.logo ? (
                        <div className="relative w-14 h-14 rounded-2xl bg-white border border-white/40 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300 overflow-hidden p-1.5">
                          <img src={ministry.logo} alt={`${ministry.name} logo`} className="w-full h-full object-contain" />
                        </div>
                      ) : (
                        <div className="relative w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform duration-300">
                          <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={ministry.icon || 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z'} />
                          </svg>
                        </div>
                      )}

                      {/* Category Badge, and a live "meets today" flag read
                          from the same schedule text the week grid below uses. */}
                      <div className="relative z-10 flex flex-col items-end gap-1.5">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider bg-white/20 backdrop-blur-md text-white border border-white/30 px-3 py-1 rounded-full shadow-xs">
                          {ministry.category}
                        </span>
                        {meetingToday.has(ministry.slug) && (
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider bg-amber-400 text-slate-900 px-2.5 py-1 rounded-full shadow-md">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-900 animate-pulse" />
                            Meets today
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="p-7">
                      <h3 className="text-xl font-bold text-slate-900 group-hover:text-blue-700 transition-colors mb-1">
                        {ministry.name}
                      </h3>
                      {ministry.leader && (
                        <p className="text-xs font-semibold text-blue-600 mb-3 flex items-center gap-1.5">
                          <span>👤</span> {ministry.leader} {ministry.leaderTitle ? `— ${ministry.leaderTitle}` : ''}
                        </p>
                      )}
                      {/* Ministries added from the office's group leaders list
                          have no description yet; an empty paragraph just left
                          a gap in the card. */}
                      {ministry.description?.trim() ? (
                        <p className="text-sm text-slate-600 mb-6 line-clamp-3 leading-relaxed">
                          {ministry.description}
                        </p>
                      ) : (
                        <p className="text-sm text-slate-600 italic mb-6 leading-relaxed">
                          Details coming soon.
                        </p>
                      )}

                      {/* Info Chips */}
                      <div className="space-y-2.5 text-xs text-slate-600 pt-4 border-t border-slate-100">
                        {ministry.schedule && (
                          <div className="flex items-center gap-2.5">
                            <div className="w-6 h-6 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center flex-shrink-0">
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                            </div>
                            <span className="font-medium text-slate-700 line-clamp-1">{ministry.schedule}</span>
                          </div>
                        )}
                        {ministry.location && (
                          <div className="flex items-center gap-2.5">
                            <div className="w-6 h-6 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center flex-shrink-0">
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0zM15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                              </svg>
                            </div>
                            <span className="font-medium text-slate-700 line-clamp-1">{ministry.location}</span>
                          </div>
                        )}
                        {ministry.members && (
                          <div className="flex items-center gap-2.5">
                            <div className="w-6 h-6 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center flex-shrink-0">
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                              </svg>
                            </div>
                            <span className="font-medium text-slate-700">{ministry.members}</span>
                          </div>
                        )}
                      </div>

                      {/* Tags */}
                      {ministry.tags && ministry.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-5">
                          {ministry.tags.map((tag) => (
                            <span key={tag} className="text-[11px] font-semibold bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full">
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Footer Button */}
                  <div className="px-7 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-800 group-hover:text-blue-700 group-hover:bg-blue-50/50 transition-colors">
                    <span>Explore Ministry & Join</span>
                    <div className="w-7 h-7 rounded-xl bg-white border border-slate-200 flex items-center justify-center group-hover:translate-x-1 group-hover:border-blue-300 transition-all shadow-2xs">
                      <svg className="w-3.5 h-3.5 text-slate-700 group-hover:text-blue-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-24 bg-white rounded-3xl border border-slate-200 shadow-sm max-w-2xl mx-auto px-6">
              <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-4 shadow-sm">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">No Ministries Found</h3>
              {/* Only names the search term when there actually was one —
                  otherwise this read: matching "" under all categories. */}
              <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">
                {searchQuery.trim() ? (
                  <>
                    Nothing matches &quot;<span className="text-slate-900 font-semibold">{searchQuery.trim()}</span>&quot;
                    {effectiveFilter !== 'All' && <> in <span className="text-slate-900 font-semibold">{effectiveFilter}</span></>}.
                  </>
                ) : (
                  <>
                    There are no ministries in the <span className="text-slate-900 font-semibold">{effectiveFilter}</span> category.
                  </>
                )}
              </p>
              {isFiltering && (
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setActiveFilter('All');
                  }}
                  className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-colors shadow-sm cursor-pointer"
                >
                  Show All Ministries
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* The week at the cathedral.

          Built entirely from the `schedule` text each ministry already carries
          — "Thursdays 2:00 PM – 4:00 PM", "Weekday mornings 5:30 AM" — read for
          the days it names. The ministry's own words are always printed under
          its name, so the parse only ever decides which column something lands
          in, never what it says. A ministry with no schedule set is absent
          rather than guessed at, and anything naming no day at all
          ("Monthly meetings") is listed underneath instead of being forced
          into a weekday. */}
      {week.scheduled > 0 && (
        <section className="relative py-20 bg-slate-950 text-white overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950" />
          <div className="absolute top-0 left-1/4 w-[32rem] h-[20rem] bg-blue-600/15 blur-[120px] rounded-full pointer-events-none" />
          <div className="absolute bottom-0 right-1/4 w-[26rem] h-[18rem] bg-amber-500/10 blur-[110px] rounded-full pointer-events-none" />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-blue-200 bg-white/10 border border-white/15 px-3 py-1 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                {copy.weekEyebrow}
              </span>
              <h2 className="text-3xl sm:text-4xl font-black mt-4 mb-3">{copy.weekTitle}</h2>
              <p className="text-slate-300 text-sm leading-relaxed">
                {copy.weekIntro}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              {DAY_NAMES.map((name, i) => {
                const entries = week.days[i];
                const isToday = today === i;

                return (
                  <div
                    key={name}
                    className={`rounded-2xl border p-4 min-h-[9rem] transition-colors ${
                      isToday
                        ? 'bg-blue-600/20 border-blue-400/50 ring-1 ring-blue-400/30'
                        : 'bg-white/5 border-white/10'
                    }`}
                  >
                    <div className="flex items-baseline justify-between mb-3 pb-2 border-b border-white/10">
                      <p className={`text-xs font-black uppercase tracking-wider ${isToday ? 'text-blue-200' : 'text-slate-300'}`}>
                        <span className="lg:hidden">{name}</span>
                        <span className="hidden lg:inline">{name.slice(0, 3)}</span>
                      </p>
                      {isToday && (
                        <span className="text-[9px] font-black uppercase tracking-wider text-amber-300">Today</span>
                      )}
                    </div>

                    {entries.length > 0 ? (
                      <ul className="space-y-2.5">
                        {entries.map((e, n) => (
                          <li key={`${e.ministry.slug}-${n}`}>
                            <Link href={`/ministries/${e.ministry.slug}`} className="group block">
                              <p className="text-[11px] font-bold text-white leading-snug group-hover:text-blue-300 transition-colors">
                                {e.ministry.name}
                              </p>
                              <p className="text-[10px] text-slate-400 leading-snug mt-0.5">{e.text}</p>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[10px] text-slate-400 italic">No regular meetings</p>
                    )}
                  </div>
                );
              })}
            </div>

            {week.other.length > 0 && (
              <p className="text-xs text-slate-400 mt-6 text-center leading-relaxed">
                <span className="font-bold text-slate-300">Also meeting:</span>{' '}
                {week.other.map((e, i) => (
                  <span key={e.ministry.slug}>
                    {i > 0 && ' · '}
                    <Link href={`/ministries/${e.ministry.slug}`} className="hover:text-white underline decoration-slate-600 underline-offset-2">
                      {e.ministry.name}
                    </Link>
                    <span className="text-slate-400"> ({e.text.toLowerCase()})</span>
                  </span>
                ))}
              </p>
            )}
          </div>
        </section>
      )}

      {/* Ministry directory — the logo wall.

          Every ministry, one badge each, independent of the search and the
          category filter above: this is the "all of them at a glance" view, so
          filtering it would defeat the point. A ministry without an uploaded
          logo shows its coloured icon, which is decorative rather than a claim
          about the ministry, so nothing here is invented. Logos are uploaded
          per ministry under CMS → Ministries → (ministry) → Ministry Logo. */}
      {ministries.length > 0 && (
        <section className="py-16 bg-white border-t border-slate-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="text-xs font-extrabold uppercase tracking-widest text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-100">
                {copy.directoryEyebrow}
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-slate-900 mt-4 mb-3">{copy.directoryTitle}</h2>
              <p className="text-slate-600 text-sm leading-relaxed">
                {copy.directoryIntro}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-6">
              {ministries.map((m) => (
                <Link
                  key={m.slug}
                  href={`/ministries/${m.slug}`}
                  className="group flex flex-col items-center text-center gap-3 p-4 rounded-2xl border border-transparent hover:border-slate-200 hover:bg-slate-50 hover:shadow-sm transition-all duration-300"
                >
                  {m.logo ? (
                    <div className="w-20 h-20 rounded-2xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden p-2.5 shadow-xs group-hover:scale-105 group-hover:shadow-md transition-all duration-300">
                      <img src={m.logo} alt={`${m.name} logo`} className="w-full h-full object-contain" loading="lazy" />
                    </div>
                  ) : (
                    <div className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${gradientFor(m)} text-white flex items-center justify-center shadow-xs group-hover:scale-105 group-hover:shadow-md transition-all duration-300`}>
                      <svg className="w-9 h-9" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d={m.icon || 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z'} />
                      </svg>
                    </div>
                  )}
                  <div>
                    <p className="text-xs font-bold text-slate-800 leading-snug group-hover:text-blue-700 transition-colors">
                      {m.name}
                    </p>
                    <p className="text-[10px] font-semibold text-slate-600 uppercase tracking-wider mt-0.5">
                      {m.category}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* How to Get Involved */}
      <section className="py-24 bg-slate-50 border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-xs font-extrabold uppercase tracking-widest text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-100">
              {copy.involvedEyebrow}
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 mt-4 mb-4">{copy.involvedTitle}</h2>
            <p className="text-slate-600 text-base leading-relaxed">
              {copy.involvedIntro}
            </p>
          </div>

          {/* The step colours stay in code — they are decoration, and cycling
              a fixed palette means a fourth step added in the CMS is styled
              without anyone having to pick a gradient. The words are the
              office's. */}
          <div className="grid md:grid-cols-3 gap-8 relative">
            {copy.steps.map((item, i) => {
              const skin = STEP_SKINS[i % STEP_SKINS.length];
              return (
                <div
                  key={item.id}
                  className="bg-white rounded-3xl p-8 border border-slate-200/80 shadow-xs hover:shadow-xl transition-all duration-300 relative group flex flex-col justify-between"
                >
                  <div>
                    <div className={`w-14 h-14 rounded-2xl ${skin.badge} border flex items-center justify-center font-black text-xl mb-6 shadow-xs group-hover:scale-110 transition-transform`}>
                      {item.step}
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-3">{item.title}</h3>
                    <p className="text-slate-600 text-sm leading-relaxed">{item.description}</p>
                  </div>
                  <div className={`h-1.5 w-12 rounded-full bg-gradient-to-r ${skin.accent} mt-8 group-hover:w-full transition-all duration-500`} />
                </div>
              );
            })}
          </div>

          {/* Contact Action */}
          <div className="mt-16 text-center">
            <div className="inline-flex flex-col sm:flex-row items-center gap-4 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 p-6 sm:p-8 rounded-3xl text-white shadow-xl border border-slate-800 max-w-4xl mx-auto w-full justify-between">
              <div className="text-left">
                <h4 className="text-xl font-bold mb-1">{copy.ctaTitle}</h4>
                <p className="text-slate-300 text-sm">{copy.ctaIntro}</p>
              </div>
              <button
                onClick={() => setEnquiryOpen(true)}
                className="px-6 py-3.5 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-bold text-sm transition-all shadow-lg hover:shadow-blue-500/25 flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <span>{copy.ctaButton}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <EnquiryModal
        open={enquiryOpen}
        onClose={() => setEnquiryOpen(false)}
        title="Get Started with a Ministry"
        intro="Let us know which ministry interests you and we will connect you with its leader."
        subject="Ministry enquiry"
        submitLabel="Send Enquiry"
        /* A required <select> with no options is a dead end, so the field is
           only offered once the ministry list has actually loaded. */
        extraFields={
          ministries.length > 0
            ? [{
                name: 'ministry',
                label: 'Which ministry?',
                type: 'select' as const,
                required: true,
                options: ministries.map((m) => m.name),
              }]
            : []
        }
      />

      <Footer />
    </div>
  );
}

