import { create } from 'zustand';
import { singletonOps } from './contentApi';

/**
 * Editable copy for the public /ministries page — everything on it that is not
 * itself a ministry.
 *
 * The ministries were already coming from the CMS, but the words around them
 * were not: the hero, the intros to each section, and the three "How to Get
 * Involved" steps. Those steps in particular were assertions about how the
 * cathedral works — that you may visit any ministry without commitment, that
 * there is an interest form, that mentorship and training follow — written into
 * a component and never checked with anyone. That belongs to the office.
 *
 * A singleton, like `history` and `prayerPage`.
 */

export type GetInvolvedStep = {
  id: string;
  /** The big numeral: "01". Not derived from position, so a step can be removed. */
  step: string;
  title: string;
  description: string;
};

export type MinistriesPage = {
  heroEyebrow: string;
  heroTitle: string;
  /** Rendered in the gradient, immediately after heroTitle. */
  heroTitleAccent: string;
  heroIntro: string;

  weekEyebrow: string;
  weekTitle: string;
  weekIntro: string;

  directoryEyebrow: string;
  directoryTitle: string;
  directoryIntro: string;

  involvedEyebrow: string;
  involvedTitle: string;
  involvedIntro: string;
  steps: GetInvolvedStep[];

  ctaTitle: string;
  ctaIntro: string;
  ctaButton: string;
};

interface MinistriesPageStore extends MinistriesPage {
  version: number;
  loaded: boolean;
  error: string | null;
  hydrate: (value: Partial<MinistriesPage> & { version?: number }) => void;
  patch: (patch: Partial<MinistriesPage>) => void;
  flush: () => Promise<void>;
}

export const uid = () => globalThis.crypto?.randomUUID?.() ?? `id-${Date.now()}-${Math.random()}`;

/**
 * The copy that was already live in the component, carried over word for word.
 *
 * Unlike the ministries themselves this is not seeded mock-up data pretending
 * to be real content — it is the page's own wording, and it is here so the page
 * renders identically before anyone opens the editor and so it survives the
 * backend being unreachable. The moment staff save, the stored copy wins.
 */
export const DEFAULT_MINISTRIES_PAGE: MinistriesPage = {
  heroEyebrow: 'ACK MOMBASA MEMORIAL CATHEDRAL',
  heroTitle: 'Discover Our',
  heroTitleAccent: 'Ministry Family',
  heroIntro:
    'Every member has a unique place and purpose. Discover where God is calling you to serve, grow, and build everlasting community.',

  weekEyebrow: 'Something on almost every day',
  weekTitle: 'The Week at the Cathedral',
  weekIntro: 'When each ministry gathers. Visitors are welcome at any of these — just come.',

  directoryEyebrow: 'ONE CATHEDRAL, MANY CALLINGS',
  directoryTitle: 'Our Ministries at a Glance',
  directoryIntro:
    'Every group that makes up the life of ACK Mombasa Memorial Cathedral. Select one to read more.',

  involvedEyebrow: 'YOUR JOURNEY STARTS HERE',
  involvedTitle: 'How to Get Involved',
  involvedIntro:
    'Joining a ministry at ACK Mombasa Memorial Cathedral is simple and welcoming. Here is how you can take the first step today.',
  steps: [
    {
      id: 'gi1',
      step: '01',
      title: 'Explore & Attend',
      description:
        'Visit any ministry meeting without commitment. Just show up on their scheduled meeting day and experience the fellowship first-hand.',
    },
    {
      id: 'gi2',
      step: '02',
      title: 'Talk to the Leader',
      description:
        'Connect directly with the ministry patron or team leader. We will gladly answer your questions and help you find your ideal role.',
    },
    {
      id: 'gi3',
      step: '03',
      title: 'Serve & Flourish',
      description:
        'Fill out a quick interest form, receive mentorship & training, and begin using your God-given talents to serve the cathedral community.',
    },
  ],

  ctaTitle: 'Ready to find your place?',
  ctaIntro: 'Send an enquiry and our ministry team will guide you straight to the leader.',
  ctaButton: 'Contact Us to Get Started',
};

export const useMinistriesPageStore = create<MinistriesPageStore>()((set, get) => {
  const ops = singletonOps<MinistriesPage>('ministriesPage', {
    get: () => {
      const { version, loaded, error, hydrate, patch, flush, ...value } = get();
      void version; void loaded; void error; void hydrate; void patch; void flush;
      return value as MinistriesPage;
    },
    getVersion: () => get().version,
    setValue: (value, version) =>
      set(version === undefined ? { ...value } : { ...value, version }),
    setError: (error) => set({ error }),
  });

  return {
    ...DEFAULT_MINISTRIES_PAGE,
    version: 0,
    loaded: false,
    error: null,

    // Merged over the defaults rather than replacing them, so a stored record
    // written before a field existed does not blank that field on the page.
    hydrate: (value) =>
      set({
        ...DEFAULT_MINISTRIES_PAGE,
        ...value,
        steps: value.steps ?? DEFAULT_MINISTRIES_PAGE.steps,
        version: value.version ?? 0,
        loaded: true,
      }),

    patch: (patch) => ops.patch(patch),
    flush: () => ops.flush(),
  };
});
