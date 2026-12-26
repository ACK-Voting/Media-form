'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMinistriesStore } from '@/stores/cms/ministriesStore';
import { MINISTRY_CATEGORIES, type Ministry } from '@/app/_data/contentTypes';
import { MINISTRY_THEMES, themeFor } from '@/lib/ministryTheme';
import { Select } from '@/components/ui/Select';

const inputCls =
  'w-full px-3.5 py-2.5 bg-white border border-gray-300 rounded-xl text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500';
const labelCls = 'block text-sm font-semibold text-gray-700 mb-1';

/** "Boys' Brigade" -> "boys-brigade". Apostrophes vanish rather than splitting the word. */
export function ministrySlug(name: string) {
  return name
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[\u0300-\u036f'’‘`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Creates a ministry, then opens its editor for the logo, leader and the rest.
 *
 * Only the name, category and summary are required. Anything left blank stays
 * blank on the public page rather than being filled with a guess.
 */
export default function AddMinistryModal({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const ministries = useMinistriesStore((s) => s.ministries);
  const add = useMinistriesStore((s) => s.add);

  const [form, setForm] = useState({
    name: '', category: 'Fellowship' as Ministry['category'],
    description: '', schedule: '', location: '', leader: '', color: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => { nameRef.current?.focus(); }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !saving) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, saving]);

  const slug = ministrySlug(form.name);
  const set = (patch: Partial<typeof form>) => { setForm((f) => ({ ...f, ...patch })); setError(''); };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!slug) { setError('Enter a name that contains letters or numbers.'); return; }
    const clash = ministries.find((m) => m.slug === slug);
    if (clash) { setError(`“${clash.name}” already uses the address /ministries/${slug}. Choose a different name.`); return; }

    setSaving(true);
    const theme = themeFor({ color: form.color, slug });
    const failed = await add({
      slug,
      name: form.name.trim(),
      category: form.category,
      description: form.description.trim(),
      longDescription: '',
      schedule: form.schedule.trim(),
      location: form.location.trim(),
      leader: form.leader.trim(),
      leaderTitle: '',
      members: '',
      contact: '',
      color: theme.gradient,
      bgColor: theme.soft,
      tags: [],
      featured: false,
    });
    if (failed) { setError(failed); setSaving(false); return; }
    router.push(`/cms/ministries/${slug}`);
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="add-ministry-title"
        className="bg-white rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl">
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <h2 id="add-ministry-title" className="text-lg font-bold text-gray-900">Add a ministry</h2>
            <p className="text-sm text-gray-600 mt-0.5">It appears on the public website as soon as you add it. You can add the logo and photos next.</p>
          </div>

          <div>
            <label htmlFor="am-name" className={labelCls}>Name</label>
            <input id="am-name" ref={nameRef} required maxLength={100} className={inputCls} value={form.name} onChange={(e) => set({ name: e.target.value })} />
            {slug && <p className="text-xs text-gray-500 mt-1">Web address: /ministries/{slug} (this can’t be changed later)</p>}
          </div>

          <div>
            <label htmlFor="am-category" className={labelCls}>Category</label>
            <Select id="am-category" className={inputCls} value={form.category} onChange={(e) => set({ category: e.target.value as Ministry['category'] })}>
              {MINISTRY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          </div>

          <div>
            <label htmlFor="am-description" className={labelCls}>Short summary</label>
            <textarea id="am-description" required rows={3} maxLength={300} className={inputCls} value={form.description} onChange={(e) => set({ description: e.target.value })} />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="am-schedule" className={labelCls}>Meeting times <span className="font-normal text-gray-500">(optional)</span></label>
              <input id="am-schedule" className={inputCls} value={form.schedule} onChange={(e) => set({ schedule: e.target.value })} placeholder="e.g. Saturdays 2 PM" />
            </div>
            <div>
              <label htmlFor="am-location" className={labelCls}>Venue <span className="font-normal text-gray-500">(optional)</span></label>
              <input id="am-location" className={inputCls} value={form.location} onChange={(e) => set({ location: e.target.value })} />
            </div>
          </div>

          <div>
            <label htmlFor="am-leader" className={labelCls}>Leader <span className="font-normal text-gray-500">(optional)</span></label>
            <input id="am-leader" className={inputCls} value={form.leader} onChange={(e) => set({ leader: e.target.value })} />
          </div>

          <fieldset>
            <legend className={labelCls}>Colour <span className="font-normal text-gray-500">(optional)</span></legend>
            <div className="flex flex-wrap gap-2">
              {MINISTRY_THEMES.map((t) => (
                <button key={t.gradient} type="button" title={t.label} aria-label={t.label} aria-pressed={form.color === t.gradient}
                  onClick={() => set({ color: form.color === t.gradient ? '' : t.gradient })}
                  className={`w-8 h-8 rounded-full bg-gradient-to-br ${t.gradient} cursor-pointer ${form.color === t.gradient ? 'ring-2 ring-offset-2 ring-gray-900' : ''}`} />
              ))}
            </div>
          </fieldset>

          {error && <p role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} disabled={saving} className="px-4 py-2.5 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-100 cursor-pointer">Cancel</button>
            <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-xl text-sm font-bold bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white cursor-pointer">
              {saving ? 'Adding…' : 'Add ministry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
