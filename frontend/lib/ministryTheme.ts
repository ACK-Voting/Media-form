/**
 * Every gradient a ministry may be given, written out in full.
 *
 * This file exists because Tailwind only generates the classes it can find in
 * source files. A ministry's colour comes from the database, so
 * `bg-gradient-to-br ${ministry.color}` gave the scanner nothing to find —
 * fourteen of the nineteen ministry cards rendered with a blank white header,
 * and the five that worked did so only because some other component happened to
 * mention the same class. Writing the strings out here puts them in front of
 * the scanner, and the same list doubles as the palette the CMS colour picker
 * offers.
 *
 * The entries are the colours already stored against the ministries, so nothing
 * changes appearance — they simply start working.
 *
 * Never assemble one of these strings at runtime. `from-${hue}-500` is
 * invisible to the scanner for precisely the same reason, and the blank headers
 * come straight back.
 */

export type MinistryTheme = {
  /** The stored value, and the Tailwind classes themselves. */
  gradient: string;
  /** The pale version, for the tinted cards on the home page. */
  soft: string;
  /** Shown in the CMS colour picker. */
  label: string;
};

export const MINISTRY_THEMES: MinistryTheme[] = [
  { gradient: 'from-blue-500 to-indigo-500',    soft: 'from-blue-50 to-indigo-50',    label: 'Blue' },
  { gradient: 'from-indigo-500 to-blue-700',    soft: 'from-indigo-50 to-blue-100',   label: 'Deep blue' },
  { gradient: 'from-sky-500 to-cyan-500',       soft: 'from-sky-50 to-cyan-50',       label: 'Sky' },
  { gradient: 'from-cyan-500 to-teal-500',      soft: 'from-cyan-50 to-teal-50',      label: 'Cyan' },
  { gradient: 'from-teal-500 to-green-600',     soft: 'from-teal-50 to-green-50',     label: 'Teal' },
  { gradient: 'from-green-500 to-emerald-500',  soft: 'from-green-50 to-emerald-50',  label: 'Green' },
  { gradient: 'from-lime-500 to-emerald-600',   soft: 'from-lime-50 to-emerald-50',   label: 'Lime' },
  { gradient: 'from-yellow-500 to-amber-500',   soft: 'from-yellow-50 to-amber-50',   label: 'Yellow' },
  { gradient: 'from-amber-500 to-orange-500',   soft: 'from-amber-50 to-orange-50',   label: 'Amber' },
  { gradient: 'from-orange-400 to-amber-500',   soft: 'from-orange-50 to-amber-50',   label: 'Orange' },
  { gradient: 'from-red-500 to-rose-500',       soft: 'from-red-50 to-rose-50',       label: 'Red' },
  { gradient: 'from-rose-400 to-red-500',       soft: 'from-rose-50 to-red-50',       label: 'Coral' },
  { gradient: 'from-rose-500 to-pink-500',      soft: 'from-rose-50 to-pink-50',      label: 'Rose' },
  { gradient: 'from-pink-500 to-rose-500',      soft: 'from-pink-50 to-rose-50',      label: 'Pink' },
  { gradient: 'from-pink-400 to-fuchsia-500',   soft: 'from-pink-50 to-fuchsia-50',   label: 'Blossom' },
  { gradient: 'from-fuchsia-500 to-purple-500', soft: 'from-fuchsia-50 to-purple-50', label: 'Fuchsia' },
  { gradient: 'from-purple-500 to-pink-500',    soft: 'from-purple-50 to-pink-50',    label: 'Purple' },
  { gradient: 'from-violet-500 to-purple-500',  soft: 'from-violet-50 to-purple-50',  label: 'Violet' },
  { gradient: 'from-stone-500 to-amber-700',    soft: 'from-stone-50 to-amber-50',    label: 'Earth' },
  { gradient: 'from-slate-500 to-gray-500',     soft: 'from-slate-50 to-gray-50',     label: 'Slate' },
];

/** Used when a ministry has neither a colour nor a slug to derive one from. */
export const DEFAULT_MINISTRY_THEME: MinistryTheme = {
  gradient: 'from-blue-900 to-indigo-900',
  soft: 'from-blue-50 to-indigo-50',
  label: 'Cathedral blue',
};

/**
 * The placeholder gradients stored on gallery items, listed here for the same
 * reason: they come from the database, so nothing else puts them in front of
 * the scanner. They only show on an item with no photograph, which is why the
 * one broken class went unnoticed.
 */
export const GALLERY_PLACEHOLDER_GRADIENTS = [
  'from-blue-700 to-indigo-700',
  'from-blue-800 to-indigo-800',
  'from-blue-900 to-indigo-900',
  'from-indigo-800 to-blue-900',
  'from-purple-800 to-blue-800',
];

const BY_GRADIENT = new Map(MINISTRY_THEMES.map((t) => [t.gradient, t]));

/**
 * The theme to render for a ministry, guaranteed to use classes Tailwind has
 * actually generated.
 *
 * A ministry with no colour set — the eight created from the office's group
 * leaders list — gets one derived from its slug rather than all falling back to
 * the same default, so a new ministry looks distinct the moment it is created
 * and keeps that colour for good.
 */
export function themeFor(ministry: { color?: string; slug?: string } | undefined): MinistryTheme {
  if (!ministry) return DEFAULT_MINISTRY_THEME;

  const stored = ministry.color?.trim();
  if (stored) {
    const known = BY_GRADIENT.get(stored);
    if (known) return known;
  }

  const slug = ministry.slug?.trim();
  if (!slug) return DEFAULT_MINISTRY_THEME;

  let hash = 0;
  for (let i = 0; i < slug.length; i += 1) {
    hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
  }
  return MINISTRY_THEMES[hash % MINISTRY_THEMES.length];
}

/** Shorthand for the common case. */
export function gradientFor(ministry: { color?: string; slug?: string } | undefined): string {
  return themeFor(ministry).gradient;
}

/** The pale variant, for tinted cards. Ignores any stored `bgColor`, which was
 *  a second field that could drift out of step with `color`. */
export function softGradientFor(ministry: { color?: string; slug?: string } | undefined): string {
  return themeFor(ministry).soft;
}

/** Guards a gallery item's stored placeholder gradient. */
export function galleryGradient(bgColor?: string): string {
  const stored = bgColor?.trim();
  return stored && GALLERY_PLACEHOLDER_GRADIENTS.includes(stored)
    ? stored
    : GALLERY_PLACEHOLDER_GRADIENTS[2];
}
