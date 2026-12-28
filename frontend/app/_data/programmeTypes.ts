// Types for the Sunday service leaflet and the notices sheet.
//
// These replace two Word documents the secretary rebuilt every week. The split
// between `Programme` (this Sunday) and `ProgrammeStanding` (things that rarely
// change) is the whole point: only the first is touched weekly, so the activity
// schedule, the cell-group zones and the office details stop being retyped.
//
// Nothing here is public — see the `public: false` entries in
// backend/config/contentSections.js. The leaflet carries collection figures and
// coordinators' personal mobile numbers.

/** One line of an order of service: "HYMN" · "GB. 72 (Warrington)". */
export type ServiceLine = {
  id: string;
  label: string;
  value: string;
};

/**
 * Money taken at one service last Sunday.
 *
 * Rows are free-form because they differ per service — the 11 o'clock has a
 * Fundraising row, Evensong does not. The total is never stored: it is summed
 * at render time. The Word original printed 59,835 for a column that adds to
 * 59,355, which is exactly the failure this removes.
 */
export type CollectionRow = {
  id: string;
  label: string;
  amount: string;
};

export type ServiceBlock = {
  id: string;
  /** e.g. "HOLY COMMUNION", "IBADA YA KISWAHILI SAA TATU ASUBUHI" */
  title: string;
  /** e.g. "7.00 O'CLOCK SERVICE" — printed under the title. */
  subtitle: string;
  leader: string;
  celebrant: string;
  lines: ServiceLine[];
  /** Only when this service differs; otherwise the Sunday's own theme prints. */
  theme: string;
  collection: CollectionRow[];
};

/**
 * Children's ministry, youth service, the chapel — same shape, different
 * headings. `groups` is the "~ PRE-TEENS (1)" list; blank for the youth service.
 */
export type SideBlock = {
  id: string;
  heading: string;
  groups: string[];
  leader: string;
  preacher: string;
  collection: CollectionRow[];
};

export type ThanksgivingService = {
  date: string;
  time: string;
  topic: string;
  leader: string;
  preacher: string;
  scripture: string;
};

/** The collect, printed in English and Kiswahili with its prayer-book page. */
export type Collect = {
  titleEn: string;
  titleSw: string;
  bookRefEn: string;
  bookRefSw: string;
  textEn: string;
  textSw: string;
};

/** A numbered notice. Shared by the leaflet panel and the A4 signing sheet. */
export type Notice = {
  id: string;
  text: string;
};

export type IncomeRow = {
  id: string;
  label: string;
  amount: string;
};

/** This week's host and preacher for a standing cell-group zone. */
export type CellGroupWeek = {
  zoneId: string;
  host: string;
  preacher: string;
};

export type Programme = {
  id: string;
  /** e.g. "10TH SUNDAY AFTER TRINITY" */
  sundayName: string;
  sundayNameSw: string;
  /** e.g. "TWELFTH SUNDAY OF PENTECOST" */
  sundayAlt: string;
  sundayAltSw: string;
  /** ISO date of the Sunday, used for ordering and for the printed date. */
  date: string;
  themeEn: string;
  themeSw: string;

  services: ServiceBlock[];
  sideBlocks: SideBlock[];
  thanksgiving: ThanksgivingService;
  collect: Collect;

  notices: Notice[];
  /** Opening paragraph above the numbered notices, on both documents. */
  noticesWelcome: string;
  /** Who signs the printed notices sheet. */
  signatoryName: string;
  signatoryRole: string;

  incomeTitle: string;
  income: IncomeRow[];

  cellGroupDate: string;
  cellGroupTopic: string;
  cellGroupScripture: string;
  cellGroups: CellGroupWeek[];
};

// ── Standing content ─────────────────────────────────────────────────────────

export type ScheduleItem = {
  id: string;
  activity: string;
  time: string;
  /** Printed in italics on the leaflet, like "Grace Hour Service". */
  emphasis?: boolean;
};

export type ScheduleDay = {
  id: string;
  day: string;
  items: ScheduleItem[];
};

export type CellZone = {
  id: string;
  name: string;
  area: string;
  coordinator: string;
  phone: string;
};

/**
 * An officer printed at the foot of the masthead who is not on the public
 * Leadership page (music director, verger, choir director). Kept here, in a
 * private section, so their numbers are not published on the website.
 */
export type Officer = {
  id: string;
  role: string;
  name: string;
  phone: string;
};

export type ProgrammeStanding = {
  schedule: ScheduleDay[];
  zones: CellZone[];
  officers: Officer[];
  visionTitle: string;
  vision: string;
  visionRef: string;
  missionTitle: string;
  mission: string;
  themeOfYearTitle: string;
  themeOfYear: string;
  themeOfYearRef: string;
  poBox: string;
  mobile: string;
  email: string;
  website: string;
};
