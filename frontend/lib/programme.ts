import type {
  Programme,
  CollectionRow,
  IncomeRow,
  ServiceBlock,
  SideBlock,
} from '@/app/_data/programmeTypes';

/**
 * Shared logic for the Sunday leaflet.
 *
 * The totals live here rather than in the editor because the printed sheet and
 * the editor must agree, and because the Word original they replace got one of
 * them wrong: the 7 o'clock column adds to 59,355 but printed 59,835.
 */

const uid = () =>
  globalThis.crypto?.randomUUID?.() ?? `id-${Date.now()}-${Math.random().toString(36).slice(2)}`;

/**
 * Reads an amount typed by a human.
 *
 * Accepts "10,355.00", "10355", " 1,000 ". Anything that is not a number —
 * including the "=======" the secretary uses for a nil line — counts as zero
 * rather than poisoning the total with NaN.
 */
export function parseAmount(raw: string): number {
  const n = Number(String(raw ?? '').replace(/[^0-9.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

/** Kenyan convention: thousands separated, always two decimals. */
export function formatAmount(n: number): string {
  return n.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function sumRows(rows: Array<{ amount: string }> = []): number {
  return rows.reduce((t, r) => t + parseAmount(r.amount), 0);
}

/** The total as it should be printed. Never stored — always derived. */
export function totalOf(rows: Array<{ amount: string }> = []): string {
  return formatAmount(sumRows(rows));
}

// ── Blank scaffolding ────────────────────────────────────────────────────────

export const blankCollection = (): CollectionRow[] => [
  { id: uid(), label: 'Offertory', amount: '' },
  { id: uid(), label: 'Tithe', amount: '' },
  { id: uid(), label: 'Thanksgiving', amount: '' },
];

export const blankService = (title = '', subtitle = ''): ServiceBlock => ({
  id: uid(),
  title,
  subtitle,
  leader: '',
  celebrant: '',
  lines: [],
  theme: '',
  collection: blankCollection(),
});

export const blankSideBlock = (heading = ''): SideBlock => ({
  id: uid(),
  heading,
  groups: [],
  leader: '',
  preacher: '',
  collection: [{ id: uid(), label: 'Offertory', amount: '' }],
});

export function blankProgramme(date = ''): Omit<Programme, 'id'> {
  return {
    sundayName: '',
    sundayNameSw: '',
    sundayAlt: '',
    sundayAltSw: '',
    date,
    themeEn: '',
    themeSw: '',
    services: [
      blankService('HOLY COMMUNION', "7.00 O'CLOCK SERVICE"),
      blankService('IBADA YA KISWAHILI SAA TATU ASUBUHI', ''),
      blankService("11.00 O'CLOCK ENGLISH SERVICE", ''),
      blankService('EVENSONG - 6.00 P.M.', ''),
    ],
    sideBlocks: [
      blankSideBlock('9.00 A.M: CHILDREN MINISTRY'),
      blankSideBlock('11:00 AM: CHILDREN MINISTRY'),
      blankSideBlock('YOUTH SERVICE'),
      blankSideBlock('ACK CHRIST THE KING CHAPEL'),
    ],
    thanksgiving: { date: '', time: '', topic: '', leader: '', preacher: '', scripture: '' },
    collect: {
      titleEn: '', titleSw: '', bookRefEn: '', bookRefSw: '', textEn: '', textSw: '',
    },
    notices: [],
    noticesWelcome:
      'You are warmly welcome to this Service and most especially any visitor in our midst. ' +
      'You have made the right choice to come and worship with us. We thank God for giving you such an opportunity.',
    signatoryName: '',
    signatoryRole: '',
    incomeTitle: '',
    income: [],
    cellGroupDate: '',
    cellGroupTopic: '',
    cellGroupScripture: '',
    cellGroups: [],
  };
}

/**
 * A new Sunday, started from the previous one.
 *
 * Carries over the shape of the week — service orders, hymn slots, the people,
 * the income row labels — because those change little. Clears everything that
 * is specific to the week just gone: all money, the notices, and the dated
 * fields. Retyping the unchanged parts is what made the Word version slow, and
 * carrying last week's figures forward would be worse than slow.
 */
export function cloneProgramme(prev: Programme, nextDate: string): Omit<Programme, 'id'> {
  const clearRows = <T extends CollectionRow | IncomeRow>(rows: T[]): T[] =>
    (rows ?? []).map((r) => ({ ...r, id: uid(), amount: '' }));

  return {
    ...blankProgramme(nextDate),
    // Kept: the liturgical shape of the week.
    services: (prev.services ?? []).map((s) => ({
      ...s,
      id: uid(),
      lines: (s.lines ?? []).map((l) => ({ ...l, id: uid() })),
      collection: clearRows(s.collection ?? []),
    })),
    sideBlocks: (prev.sideBlocks ?? []).map((b) => ({
      ...b,
      id: uid(),
      collection: clearRows(b.collection ?? []),
    })),
    income: clearRows(prev.income ?? []),
    cellGroups: (prev.cellGroups ?? []).map((c) => ({ ...c, host: '', preacher: '' })),
    noticesWelcome: prev.noticesWelcome,
    signatoryName: prev.signatoryName,
    signatoryRole: prev.signatoryRole,
    collect: { ...prev.collect, textEn: '', textSw: '', titleEn: '', titleSw: '' },
    // Cleared: everything that belonged to last Sunday.
    notices: [],
    themeEn: '',
    themeSw: '',
  };
}

/** "9TH AUGUST, 2026" — the form used on both printed documents. */
export function printedDate(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const day = d.getDate();
  const suffix =
    day % 10 === 1 && day !== 11 ? 'ST' :
    day % 10 === 2 && day !== 12 ? 'ND' :
    day % 10 === 3 && day !== 13 ? 'RD' : 'TH';
  const month = d.toLocaleString('en-KE', { month: 'long' }).toUpperCase();
  return `${day}${suffix} ${month}, ${d.getFullYear()}`;
}

export { uid };
