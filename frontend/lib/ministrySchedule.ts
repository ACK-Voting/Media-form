import type { Ministry } from '@/app/_data/contentTypes';

/**
 * Reads the free-text `schedule` field on a ministry and works out which days
 * of the week it names.
 *
 * The field is free text on purpose — the office writes things like
 * "Sundays 9 AM & 11 AM | Holidays: VBS & Camps" and
 * "By appointment | Care Groups: 1st Saturday monthly", and forcing that into
 * a day/time picker would lose detail nobody wants to lose. So this reads it
 * rather than replacing it, and the reader is always shown the original words:
 * the parse decides which column a ministry appears in, never what it says.
 *
 * Anything with no day in it — "Monthly meetings", "By appointment" — is not
 * guessed at. It comes back with no days and is listed separately.
 */

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

const DAY_PATTERNS: { day: number; re: RegExp }[] = [
  { day: 0, re: /\bsun(?:day)?s?\b/i },
  { day: 1, re: /\bmon(?:day)?s?\b/i },
  { day: 2, re: /\btue(?:s)?(?:day)?s?\b/i },
  { day: 3, re: /\bwed(?:nesday)?s?\b/i },
  { day: 4, re: /\bthu(?:rs)?(?:day)?s?\b/i },
  { day: 5, re: /\bfri(?:day)?s?\b/i },
  { day: 6, re: /\bsat(?:urday)?s?\b/i },
];

/** "Weekday mornings 5:30 AM" means Monday to Friday. */
const WEEKDAYS_RE = /\bweek[- ]?days?\b/i;
const DAILY_RE = /\b(?:daily|every ?day)\b/i;

export type ScheduleClause = {
  /** The exact words from the CMS, shown to the reader as written. */
  text: string;
  days: number[];
};

/**
 * Splits a schedule on the separators the office actually uses and matches each
 * part independently, so "By appointment | Care Groups: 1st Saturday monthly"
 * files the Care Groups half under Saturday without claiming the whole ministry
 * meets then.
 */
export function parseSchedule(schedule: string | undefined): ScheduleClause[] {
  if (!schedule?.trim()) return [];

  return schedule
    .split(/[|;]/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((text) => {
      if (DAILY_RE.test(text)) return { text, days: [0, 1, 2, 3, 4, 5, 6] };
      if (WEEKDAYS_RE.test(text)) return { text, days: [1, 2, 3, 4, 5] };
      const days = DAY_PATTERNS.filter(({ re }) => re.test(text)).map(({ day }) => day);
      return { text, days };
    });
}

export type DayEntry = { ministry: Ministry; text: string };

export type WeekView = {
  /** Seven buckets, Sunday first, each ministry appearing under every day it names. */
  days: DayEntry[][];
  /** Ministries whose schedule names no day — "Monthly meetings", "By appointment". */
  other: DayEntry[];
  /** How many ministries appear anywhere in the week. */
  scheduled: number;
};

export function buildWeek(ministries: Ministry[]): WeekView {
  const days: DayEntry[][] = [[], [], [], [], [], [], []];
  const other: DayEntry[] = [];
  const seen = new Set<string>();

  for (const ministry of ministries) {
    const clauses = parseSchedule(ministry.schedule);
    if (clauses.length === 0) continue; // no schedule set — not a gap to fill in

    let placed = false;
    for (const clause of clauses) {
      for (const day of clause.days) {
        // A ministry meeting twice in a week is listed under both days, but
        // never twice under the same one.
        if (!days[day].some((e) => e.ministry.slug === ministry.slug && e.text === clause.text)) {
          days[day].push({ ministry, text: clause.text });
        }
        placed = true;
      }
    }

    if (!placed) other.push({ ministry, text: clauses.map((c) => c.text).join(' · ') });
    if (placed) seen.add(ministry.slug);
  }

  return { days, other, scheduled: seen.size };
}

/** Sunday-first index of today, for highlighting the current day. */
export function todayIndex(): number {
  return new Date().getDay();
}
