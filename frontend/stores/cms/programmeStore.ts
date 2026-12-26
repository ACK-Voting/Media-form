import { create } from 'zustand';
import { apiUrl, cmsAuthHeaders } from '@/lib/apiBase';
import { listOps, singletonOps } from './contentApi';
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

interface ProgrammeStore {
  programmes: Programme[];
  standing: ProgrammeStanding;
  version: number;
  loaded: boolean;
  loading: boolean;
  error: string | null;

  load: () => Promise<void>;
  add: (p: Omit<Programme, 'id'>) => Promise<void>;
  update: (id: string, patch: Partial<Programme>) => Promise<void>;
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

  return {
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
          programmes: [...(programmes ?? [])].sort((a, b) => (b.date || '').localeCompare(a.date || '')),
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

    add: ops.add,
    update: ops.update,
    remove: ops.remove,
    patchStanding: standingOps.patch,
    flushStanding: standingOps.flush,
  };
});
