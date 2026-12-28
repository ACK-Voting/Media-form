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

/** "10355" → "10,355.00". Text that is not a number is left as typed. */
export function tidyAmount(raw: string): string {
  const s = String(raw ?? '').trim();
  return /^[\d,. ]*\d[\d,. ]*$/.test(s) ? formatAmount(parseAmount(s)) : s;
}

// ── Dates ────────────────────────────────────────────────────────────────────
// Built from the parts rather than `new Date(iso)`, which reads a bare date as
// midnight UTC and can land on the wrong day.

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];

function parseIso(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '');
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
}

export function toIso(d: Date): string {
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
}

function addDays(d: Date, days: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
}

function ordinal(n: number): string {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  return `${n}${teen ? 'TH' : ({ 1: 'ST', 2: 'ND', 3: 'RD' } as Record<number, string>)[n % 10] ?? 'TH'}`;
}

/** "9TH AUGUST, 2026" — the form used on both printed documents. */
export function printedDate(iso: string): string {
  const d = parseIso(iso);
  if (!d) return iso ?? '';
  return `${ordinal(d.getDate())} ${MONTHS[d.getMonth()].toUpperCase()}, ${d.getFullYear()}`;
}

/** The first Sunday after today that does not already have a programme. */
export function nextFreeSunday(taken: string[], today = new Date()): string {
  let d = addDays(today, 7 - today.getDay());
  while (taken.includes(toIso(d))) d = addDays(d, 7);
  return toIso(d);
}

// ── What the date decides ────────────────────────────────────────────────────

const WORDS_EN = ['', 'FIRST', 'SECOND', 'THIRD', 'FOURTH', 'FIFTH', 'SIXTH', 'SEVENTH', 'EIGHTH',
  'NINTH', 'TENTH', 'ELEVENTH', 'TWELFTH', 'THIRTEENTH', 'FOURTEENTH', 'FIFTEENTH', 'SIXTEENTH',
  'SEVENTEENTH', 'EIGHTEENTH', 'NINETEENTH', 'TWENTIETH'];
const UNITS_SW = ['', 'MOJA', 'MBILI', 'TATU', 'NNE', 'TANO', 'SITA', 'SABA', 'NANE', 'TISA'];

function wordEn(n: number): string {
  return n <= 20 ? WORDS_EN[n] : `TWENTY-${WORDS_EN[n - 20]}`;
}

function wordSw(n: number): string {
  if (n === 1) return 'KWANZA';
  if (n === 2) return 'PILI';
  if (n < 10) return UNITS_SW[n];
  const tens = n < 20 ? 'KUMI' : 'ISHIRINI';
  return n % 10 ? `${tens} NA ${UNITS_SW[n % 10]}` : tens;
}

/** Easter Day (the anonymous Gregorian algorithm). */
function easter(y: number): Date {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return new Date(y, Math.floor(n / 31) - 1, (n % 31) + 1);
}

/**
 * The Sunday's names, for the Sundays after Trinity only.
 *
 * That is the season whose wording is settled by the printed programmes, in
 * both languages. Elsewhere in the year the names vary between prayer books, so
 * they are left for the office to type rather than guessed.
 */
function trinityNames(d: Date) {
  const weeks = Math.round((d.getTime() - easter(d.getFullYear()).getTime()) / 86_400_000) / 7;
  const n = weeks - 8; // Trinity Sunday is eight weeks after Easter
  const christmas = new Date(d.getFullYear(), 11, 25);
  const advent = addDays(christmas, -(christmas.getDay() || 7) - 21);
  if (!Number.isInteger(n) || n < 1 || d >= advent) return null;
  return {
    sundayName: `${ordinal(n)} SUNDAY AFTER TRINITY`,
    sundayNameSw: `JUMAPILI YA ${wordSw(n)} BAADA YA UTATU`,
    sundayAlt: `${wordEn(n + 2)} SUNDAY OF PENTECOST`,
    sundayAltSw: `JUMAPILI YA ${n + 2} WAKATI WA PENTEKOSTE`,
    titleEn: `THE ${wordEn(n)} SUNDAY AFTER TRINITY`,
  };
}

/** Everything on the programme that follows from the date of the Sunday. */
export function fromDate(iso: string) {
  const d = parseIso(iso);
  const names = d && trinityNames(d);
  const out = {
    sundayName: names?.sundayName ?? '',
    sundayNameSw: names?.sundayNameSw ?? '',
    sundayAlt: names?.sundayAlt ?? '',
    sundayAltSw: names?.sundayAltSw ?? '',
    titleEn: names?.titleEn ?? '',
    titleSw: names?.sundayNameSw ?? '',
    thanksgivingDate: '',
    cellGroupDate: '',
    incomeTitle: '',
  };
  if (!d) return out;
  const friday = addDays(d, 5);
  const from = addDays(d, -13); // the Monday to Sunday that has just been counted
  const to = addDays(d, -7);
  const dm = (x: Date) => `${ordinal(x.getDate())} ${MONTHS[x.getMonth()].toUpperCase()}`;
  return {
    ...out,
    thanksgivingDate: `FRIDAY ${dm(friday)} ${friday.getFullYear()}`,
    cellGroupDate: printedDate(toIso(addDays(d, 4))),
    incomeTitle: `INCOME FOR THE WEEK ${dm(from)} TO ${dm(to)}’${String(to.getFullYear()).slice(2)}`,
  };
}

/**
 * Moves a programme to another Sunday, updating what follows from the date.
 * Anything typed by hand is left alone.
 */
export function changeDate(p: Programme, iso: string): Partial<Programme> {
  const was = fromDate(p.date);
  const now = fromDate(iso);
  const next = (current: string, key: keyof typeof was) =>
    !current?.trim() || current === was[key] ? now[key] : current;
  return {
    date: iso,
    sundayName: next(p.sundayName, 'sundayName'),
    sundayNameSw: next(p.sundayNameSw, 'sundayNameSw'),
    sundayAlt: next(p.sundayAlt, 'sundayAlt'),
    sundayAltSw: next(p.sundayAltSw, 'sundayAltSw'),
    incomeTitle: next(p.incomeTitle, 'incomeTitle'),
    cellGroupDate: next(p.cellGroupDate, 'cellGroupDate'),
    thanksgiving: { ...p.thanksgiving, date: next(p.thanksgiving.date, 'thanksgivingDate') },
    collect: {
      ...p.collect,
      titleEn: next(p.collect.titleEn, 'titleEn'),
      titleSw: next(p.collect.titleSw, 'titleSw'),
    },
  };
}

// ── Reading the order of service ─────────────────────────────────────────────

export const isSwahili = (s: ServiceBlock) =>
  /ibada|kiswahili|swahili/i.test(`${s.title} ${s.subtitle}`);

/**
 * Which panel each service prints in. Decided by what the service is, not its
 * position, so leaving one out for a week does not move the others.
 */
export function panelServices(p: Programme) {
  const swahili = p.services.filter(isSwahili);
  const [first, ...rest] = p.services.filter((s) => !isSwahili(s));
  return { communion: first ? [first] : [], swahili, english: rest };
}

/** Psalms print as "PSALM 24", with no colon. */
export const isPsalm = (label: string) => /^\s*(psalm|zaburi)/i.test(label);
export const isSermon = (label: string) => /sermon|mahubiri/i.test(label);

/** Lines that need something typed. The rest ("CHOIR") print as they are. */
export const needsValue = (label: string) =>
  /hymn|wimbo|reading|epistle|gospel|injili|somo/i.test(label) || isPsalm(label) || isSermon(label);

/** What prints as the theme: the service's own, or else the Sunday's. */
export const themeOf = (p: Programme, s: ServiceBlock) =>
  s.theme?.trim() || (isSwahili(s) ? p.themeSw : p.themeEn) || '';

export type SideKind = 'children' | 'youth' | 'chapel';
export function sideKind(b: SideBlock): SideKind {
  if (/child|watoto/i.test(b.heading)) return 'children';
  return /chapel/i.test(b.heading) ? 'chapel' : 'youth';
}

/** Rows to print: ones with a figure, or every row while none has been filled. */
export function printedRows<T extends { amount: string }>(rows: T[] = []): T[] {
  const filled = rows.filter((r) => r.amount?.trim());
  return filled.length ? filled : rows;
}

// ── The standard programme ───────────────────────────────────────────────────

const row = (label: string): CollectionRow => ({ id: uid(), label, amount: '' });
const line = (entry: string) => {
  const [label, value = ''] = entry.split('|');
  return { id: uid(), label, value };
};

export const blankService = (
  title = '', subtitle = '', lines: string[] = [], money = ['Offertory', 'Tithe', 'Thanksgiving', 'Fundraising'],
): ServiceBlock => ({
  id: uid(), title, subtitle, leader: '', celebrant: '', theme: '',
  lines: lines.map(line),
  collection: money.map(row),
});

export const blankSideBlock = (heading = '', groups: string[] = [], money = ['Offertory']): SideBlock => ({
  id: uid(), heading, groups, leader: '', preacher: '', collection: money.map(row),
});

/** An empty Sunday with the Cathedral's usual services already laid out. */
export function blankProgramme(date = ''): Omit<Programme, 'id'> {
  const auto = fromDate(date);
  return {
    sundayName: auto.sundayName,
    sundayNameSw: auto.sundayNameSw,
    sundayAlt: auto.sundayAlt,
    sundayAltSw: auto.sundayAltSw,
    date,
    themeEn: '',
    themeSw: '',
    services: [
      blankService('HOLY COMMUNION', "7.00 O'CLOCK SERVICE", [
        'HYMN', 'COLLECT FOR THE DAY|To be said by all', 'PSALM', 'INSTEAD OF EPISTLE', 'CHOIR', 'GOSPEL',
        'CHURCH NOTICES', 'HYMN', 'SERMON', 'NICENE CREED & INTERCESSIONS', 'OFFERT. HYMN', 'BENEDICTION',
        'RECESS. HYMN',
      ]),
      blankService('IBADA YA KISWAHILI SAA TATU ASUBUHI', '', [
        'WIMBO', 'KUSIFU NA KUABUDU', 'KUOMBEA WATOTO', 'ZABURI', 'SOMO LA KWANZA', 'LADIES CHOIR',
        'SOMO LA PILI', 'KWAYA', 'MATANGAZO', 'WIMBO', 'MAHUBIRI', 'IMANI YA MITUME, SALA YA SIKU NA MAOMBI',
        'WIMBO WA SADAKA', 'BARAKA', 'WIMBO WA KUTOKA',
      ]),
      blankService("11.00 O'CLOCK ENGLISH SERVICE", '', [
        'HYMN', 'PRAISE & WORSHIP', 'PRAYER FOR CHILDREN', 'PSALM', 'FIRST READING', 'LADIES CHOIR',
        'SECOND READING', 'CHOIR', 'CHURCH NOTICES', 'HYMN', 'SERMON', 'APOSTLES CREED, COLLECT & INTERCESSIONS',
        'OFFERT. HYMN', 'BENEDICTION', 'RECESS. HYMN',
      ]),
      blankService('EVENSONG - 6.00 P.M.', '', [
        'HYMN', 'PSALM', 'FIRST READING', 'CHOIR', 'SECOND READING', 'HYMN', 'SERMON',
        'APOSTLES CREED, COLLECT & INTERCESSIONS', 'OFFERT. HYMN', 'CHURCH NOTICES', 'BENEDICTION',
        'RECESSIONAL HYMN',
      ]),
    ],
    sideBlocks: [
      blankSideBlock('9.00 A.M: CHILDREN MINISTRY',
        ['PRE-TEENS (1)', 'PRE-TEENS (2)', 'PRE-SCHOLARS 1 & 2', 'TEENS'], ['Children', 'Teens']),
      blankSideBlock('11:00 AM: CHILDREN MINISTRY',
        ['PRE-SCHOLARS 1 & 2', 'PRE-TEENS (1) – GROUND FLR', 'PRE-TEENS (2) – MPC BUILDING', 'TEENS'],
        ['Children', 'Teens']),
      blankSideBlock('YOUTH SERVICE', [], ['Offering', 'Tithe']),
      blankSideBlock('ACK CHRIST THE KING CHAPEL', [], ['Offertory', 'Tithe']),
    ],
    thanksgiving: {
      date: auto.thanksgivingDate, time: '5.30P.M.', topic: '', leader: '', preacher: '', scripture: '',
    },
    collect: {
      titleEn: auto.titleEn, titleSw: auto.titleSw, bookRefEn: '', bookRefSw: '', textEn: '', textSw: '',
    },
    notices: [],
    noticesWelcome:
      'You are warmly welcome to this service and most especially any visitor in our midst. ' +
      'You have made the right choice to come and worship with us. We thank God for giving you such an opportunity.',
    signatoryName: '',
    signatoryRole: '',
    incomeTitle: auto.incomeTitle,
    income: ['Offertory', 'Tithe', 'Thanksgiving', 'FWO', 'Parking', 'Hall/Hire of Chairs', 'Funeral',
      'Fundraising [Congregants]', 'Other Income (Electricity)', 'Music School'].map(row),
    cellGroupDate: auto.cellGroupDate,
    cellGroupTopic: '',
    cellGroupScripture: '',
    cellGroups: [],
  };
}

/**
 * A new Sunday laid out like the previous one, with this week's boxes empty.
 *
 * Keeps the shape: which services there are, the order of each, the money
 * lines, the welcome and who signs. Empties the hymns, readings, preachers,
 * leaders and every figure. An empty box is something the editor can point out;
 * last week's preacher left in place looks finished and gets printed.
 */
export function cloneProgramme(prev: Programme, nextDate: string): Omit<Programme, 'id'> {
  const clearRows = <T extends CollectionRow | IncomeRow>(rows: T[]): T[] =>
    (rows ?? []).map((r) => ({ ...r, id: uid(), amount: '' }));
  const blank = blankProgramme(nextDate);

  return {
    ...blank,
    services: (prev.services ?? []).map((s) => ({
      ...s,
      id: uid(),
      leader: '',
      celebrant: '',
      theme: '',
      lines: (s.lines ?? []).map((l) => ({
        id: uid(),
        // Older sheets carried the number in the label: "PSALM 24".
        label: isPsalm(l.label) ? l.label.replace(/\s*\d[\d:,\s–-]*$/, '') : l.label,
        value: needsValue(l.label) ? '' : l.value,
      })),
      collection: clearRows(s.collection),
    })),
    sideBlocks: (prev.sideBlocks ?? []).map((b) => ({
      ...b, id: uid(), leader: '', preacher: '', collection: clearRows(b.collection),
    })),
    income: prev.income?.length ? clearRows(prev.income) : blank.income,
    thanksgiving: { ...blank.thanksgiving, time: prev.thanksgiving?.time || blank.thanksgiving.time },
    noticesWelcome: prev.noticesWelcome || blank.noticesWelcome,
    signatoryName: prev.signatoryName,
    signatoryRole: prev.signatoryRole,
  };
}

export { uid };
