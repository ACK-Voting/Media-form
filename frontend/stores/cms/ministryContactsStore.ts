import { create } from 'zustand';
import { apiUrl, cmsAuthHeaders } from '@/lib/apiBase';
import { listOps } from './contentApi';
import type { MinistryContacts } from '@/app/_data/contentTypes';

/**
 * Ministry leaders' and committee members' phone numbers.
 *
 * `ministryContacts` is a private section, so — like the Sunday programme and
 * unlike every other content store — this is NOT hydrated by ContentBootstrap,
 * which reads the public endpoint. It loads on demand with the CMS token when
 * a ministry editor opens.
 *
 * The public site never imports this store. That is the point: the numbers are
 * volunteers' personal mobiles, and they were kept out of the `ministries`
 * record precisely so they could not reach a visitor's browser.
 */

interface MinistryContactsStore {
  contacts: MinistryContacts[];
  loaded: boolean;
  loading: boolean;
  error: string | null;

  load: () => Promise<void>;
  /** Creates the record on first use — one per ministry, id = ministry slug. */
  setFor: (slug: string, patch: Partial<Omit<MinistryContacts, 'id'>>) => Promise<void>;
  remove: (slug: string) => Promise<void>;
}

export const useMinistryContactsStore = create<MinistryContactsStore>()((set, get) => {
  const ops = listOps<MinistryContacts>('ministryContacts', {
    get: () => get().contacts,
    setList: (contacts) => set({ contacts }),
    setError: (error) => set({ error }),
  });

  return {
    contacts: [],
    loaded: false,
    loading: false,
    error: null,

    load: async () => {
      if (get().loading) return;
      set({ loading: true, error: null });
      try {
        const res = await fetch(apiUrl('/content/ministryContacts'), {
          headers: cmsAuthHeaders(),
          cache: 'no-store',
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || json.success === false) {
          throw new Error(json.message || `Could not load contacts (${res.status}).`);
        }
        set({ contacts: (json.items ?? []) as MinistryContacts[], loaded: true });
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Could not load contacts.' });
      } finally {
        set({ loading: false });
      }
    },

    setFor: async (slug, patch) => {
      const existing = get().contacts.find((c) => c.id === slug);
      if (existing) {
        await ops.update(slug, patch);
      } else {
        // ministrySlug is passed so a ministry_admin's scope check passes on
        // create, the same way ministry posts and gallery items do it.
        await ops.add({ id: slug, ...patch } as MinistryContacts, { ministrySlug: slug });
      }
    },

    remove: async (slug) => {
      if (!get().contacts.some((c) => c.id === slug)) return;
      await ops.remove(slug);
    },
  };
});
