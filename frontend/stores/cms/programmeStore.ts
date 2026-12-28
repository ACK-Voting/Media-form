import { create } from 'zustand';
import { apiUrl, cmsAuthHeaders } from '@/lib/apiBase';
import { createContentItem, listOps, patchContentItem, singletonOps } from './contentApi';
import type { Programme, ProgrammeStanding } from '@/app/_data/programmeTypes';

/**
 * The Sunday service leaflet and its standing content.
 *
 * Both sections are private, so unlike every other content store these are NOT
 * hydrated by ContentBootstrap — that reads the public endpoint. They load on
 * demand, with the CMS token, when the editor or a print sheet opens.
 */

async function fetchPrivate<T>(section: string): Promise<T> {
  const res = await fetch(apiUrl(`/content/${section}`), {
    headers: cmsAuthHeaders(),
    cache: 'no-store',
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    throw new Error(json.message || `Could not load ${section} (${res.status}).`);
  }
  return json.items as T;
}

export const EMPTY_STANDING: ProgrammeStanding = {
  schedule: [],
  zones: [],
  officers: [],
  visionTitle: 'VISION',
  vision: '',
  visionRef: '',
  missionTitle: 'MISSION',
  mission: '',
  themeOfYearTitle: 'THEME OF THE YEAR',
  themeOfYear: '',
  themeOfYearRef: '',
  poBox: '',
  mobile: '',
  email: '',
  website: '',
};

export type SaveState = 'saved' | 'saving' | 'failed';

/** How long to wait after the last keystroke before saving. */
const SAVE_DELAY = 800;

const newestFirst = (list: Programme[]) =>
  [...list].sort((a, b) => (b.date || '').localeCompare(a.date || ''));

interface ProgrammeStore {
  programmes: Programme[];
  standing: ProgrammeStanding;
  version: number;
  loaded: boolean;
  loading: boolean;
  error: string | null;

  load: () => Promise<void>;
  saveState: SaveState;
  /** Saves a new Sunday and returns its id. Throws if the server refuses it. */
  create: (p: Omit<Programme, 'id'>) => Promise<string>;
  /** Applies an edit on screen at once and saves it shortly afterwards. */
  edit: (id: string, patch: Partial<Programme>) => void;
  /** Saves anything still waiting. Also the "try again" after a failure. */
  flush: () => Promise<void>;
  remove: (id: string) => Promise<void>;
  patchStanding: (patch: Partial<ProgrammeStanding>) => void;
  flushStanding: () => Promise<void>;
}

export const useProgrammeStore = create<ProgrammeStore>()((set, get) => {
  const ops = listOps<Programme>('programmes', {
    get: () => get().programmes,
    setList: (programmes) => set({ programmes }),
    setError: (error) => set({ error }),
  });

  const standingOps = singletonOps<ProgrammeStanding>('programmeStanding', {
    get: () => get().standing,
    getVersion: () => get().version,
    setValue: (standing, version) =>
      set(version === undefined ? { standing } : { standing, version }),
    setError: (error) => set({ error }),
  });

  // Edits waiting to be saved, by programme. Whole fields are sent (all four
  // services at once), so two saves in flight together could land in the wrong
  // order and undo the later typing; they are therefore sent one at a time.
  const pending = new Map<string, Partial<Programme>>();
  let timer: ReturnType<typeof setTimeout> | null = null;
  let running: Promise<void> | null = null;

  async function saveAll() {
    while (pending.size) {
      const [id, patch] = pending.entries().next().value as [string, Partial<Programme>];
      pending.delete(id);
      try {
        await patchContentItem('programmes', id, patch);
      } catch (err) {
        // Unlike listOps this does not roll back: what was typed stays on
        // screen and stays queued, so nothing is lost to a dropped connection.
        pending.set(id, { ...patch, ...pending.get(id) });
        console.error('Programme save failed:', err);
        set({ saveState: 'failed' });
        return;
      }
    }
    set({ saveState: 'saved' });
  }

  function flush(): Promise<void> {
    if (timer) { clearTimeout(timer); timer = null; }
    if (!running) {
      if (!pending.size) return Promise.resolve();
      set({ saveState: 'saving' });
      running = saveAll().finally(() => { running = null; });
    }
    return running;
  }

  return {
    saveState: 'saved',
    programmes: [],
    standing: EMPTY_STANDING,
    version: 0,
    loaded: false,
    loading: false,
    error: null,

    load: async () => {
      set({ loading: true });
      try {
        const [programmes, standing] = await Promise.all([
          fetchPrivate<Programme[]>('programmes'),
          fetchPrivate<ProgrammeStanding & { version?: number }>('programmeStanding'),
        ]);
        const { version, ...rest } = standing ?? {};
        set({
          // Newest Sunday first: the secretary is nearly always working on the
          // most recent one.
          programmes: newestFirst(programmes ?? []),
          standing: { ...EMPTY_STANDING, ...rest },
          version: version ?? 0,
          loaded: true,
          loading: false,
          error: null,
        });
      } catch (err) {
        set({
          loading: false,
          error: err instanceof Error ? err.message : 'Could not load the programme.',
        });
      }
    },

    create: async (p) => {
      const saved = await createContentItem<Programme>('programmes', p);
      set({ programmes: newestFirst([...get().programmes, saved]) });
      return saved.id;
    },

    edit: (id, patch) => {
      set({
        programmes: get().programmes.map((p) => (p.id === id ? { ...p, ...patch } : p)),
        saveState: 'saving',
      });
      pending.set(id, { ...pending.get(id), ...patch });
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => { timer = null; void flush(); }, SAVE_DELAY);
    },

    flush,
    remove: ops.remove,
    patchStanding: standingOps.patch,
    flushStanding: standingOps.flush,
  };
});
