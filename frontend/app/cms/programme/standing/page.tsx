'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useProgrammeStore } from '@/stores/cms/programmeStore';
import { uid } from '@/lib/programme';

/**
 * The parts of the leaflet that rarely change.
 *
 * Separated from the weekly sheet so the activity schedule, the cell-group
 * zones and the office details are entered once instead of being copied forward
 * every Sunday — which is where the Word version accumulated its errors.
 *
 * Clergy are NOT here: they come from /cms/leadership, which already holds the
 * names, roles and phone numbers printed on the masthead.
 */

const input =
  'w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500';
const label = 'block text-xs font-semibold text-gray-600 mb-1';

function Card({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
      <div className="px-5 py-4 border-b border-gray-100">
        <h2 className="font-bold text-gray-900">{title}</h2>
        {hint && <p className="text-xs text-gray-400 mt-0.5">{hint}</p>}
      </div>
      <div className="p-5 space-y-4">{children}</div>
    </div>
  );
}

export default function StandingContentPage() {
  const { standing, loaded, loading, error, load, patchStanding, flushStanding } = useProgrammeStore();

  useEffect(() => { if (!loaded) load(); }, [loaded, load]);
  // Saves are debounced; flush on unmount so navigating away never loses the
  // last keystrokes.
  useEffect(() => () => { void flushStanding(); }, [flushStanding]);

  if (loading || !loaded) return <p className="p-8 text-sm text-gray-500">Loading…</p>;

  const s = standing;

  return (
    <div className="p-4 sm:p-8 space-y-6 max-w-5xl mx-auto pb-24">
      <div>
        <Link href="/cms/programme" className="text-xs font-bold text-gray-500 hover:text-gray-800">
          ← All programmes
        </Link>
        <h1 className="text-2xl font-black tracking-tight text-gray-900 mt-1">Details that stay the same every week</h1>
        <p className="text-sm text-gray-500 mt-1">
          Printed on every Sunday’s programme. Change them only when something is different. They save by themselves.
        </p>
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{error}</p>
      )}

      <Card title="Week’s schedule of cathedral activities">
        {s.schedule.map((d, di) => (
          <div key={d.id} className="border border-gray-100 rounded-xl p-4 space-y-2">
            <div className="flex items-center gap-2">
              <input className={`${input} w-40 font-bold`} value={d.day} placeholder="Mon"
                onChange={(e) => patchStanding({
                  schedule: s.schedule.map((x, n) => n === di ? { ...x, day: e.target.value } : x),
                })} />
              <button onClick={() => patchStanding({ schedule: s.schedule.filter((_, n) => n !== di) })}
                className="text-xs font-bold text-gray-400 hover:text-red-600 ml-auto cursor-pointer">
                Remove day
              </button>
            </div>
            {d.items.map((it, ii) => (
              <div key={it.id} className="flex items-center gap-2">
                <input className={`${input} flex-1`} value={it.activity} placeholder="Grace Hour Service"
                  onChange={(e) => patchStanding({
                    schedule: s.schedule.map((x, n) => n === di
                      ? { ...x, items: x.items.map((y, m) => m === ii ? { ...y, activity: e.target.value } : y) } : x),
                  })} />
                <input className={`${input} w-44`} value={it.time} placeholder="12:45 – 1:45pm"
                  onChange={(e) => patchStanding({
                    schedule: s.schedule.map((x, n) => n === di
                      ? { ...x, items: x.items.map((y, m) => m === ii ? { ...y, time: e.target.value } : y) } : x),
                  })} />
                <label className="flex items-center gap-1 text-xs text-gray-500 whitespace-nowrap">
                  <input type="checkbox" checked={!!it.emphasis} className="accent-blue-600"
                    onChange={(e) => patchStanding({
                      schedule: s.schedule.map((x, n) => n === di
                        ? { ...x, items: x.items.map((y, m) => m === ii ? { ...y, emphasis: e.target.checked } : y) } : x),
                    })} />
                  bold
                </label>
                <button onClick={() => patchStanding({
                  schedule: s.schedule.map((x, n) => n === di
                    ? { ...x, items: x.items.filter((_, m) => m !== ii) } : x),
                })} className="text-xs font-bold text-gray-400 hover:text-red-600 cursor-pointer">✕</button>
              </div>
            ))}
            <button onClick={() => patchStanding({
              schedule: s.schedule.map((x, n) => n === di
                ? { ...x, items: [...x.items, { id: uid(), activity: '', time: '' }] } : x),
            })} className="text-xs font-bold text-blue-700 hover:text-blue-900 cursor-pointer">
              + Add activity
            </button>
          </div>
        ))}
        <button onClick={() => patchStanding({
          schedule: [...s.schedule, { id: uid(), day: '', items: [] }],
        })} className="text-sm font-bold text-blue-700 hover:text-blue-900 cursor-pointer">
          + Add day
        </button>
      </Card>

      <Card title="Cell group zones"
        hint="The host and preacher for each zone are set weekly on the Sunday itself.">
        {s.zones.map((z, i) => (
          <div key={z.id} className="flex flex-wrap items-center gap-2">
            <input className={`${input} w-40`} value={z.name} placeholder="Jerusalem"
              onChange={(e) => patchStanding({ zones: s.zones.map((x, n) => n === i ? { ...x, name: e.target.value } : x) })} />
            <input className={`${input} w-40`} value={z.area} placeholder="Kizingo"
              onChange={(e) => patchStanding({ zones: s.zones.map((x, n) => n === i ? { ...x, area: e.target.value } : x) })} />
            <input className={`${input} flex-1 min-w-[8rem]`} value={z.coordinator} placeholder="Coordinator"
              onChange={(e) => patchStanding({ zones: s.zones.map((x, n) => n === i ? { ...x, coordinator: e.target.value } : x) })} />
            <input className={`${input} w-40`} value={z.phone} placeholder="0711 578 098"
              onChange={(e) => patchStanding({ zones: s.zones.map((x, n) => n === i ? { ...x, phone: e.target.value } : x) })} />
            <button onClick={() => patchStanding({ zones: s.zones.filter((_, n) => n !== i) })}
              className="text-xs font-bold text-gray-400 hover:text-red-600 cursor-pointer">✕</button>
          </div>
        ))}
        <button onClick={() => patchStanding({
          zones: [...s.zones, { id: uid(), name: '', area: '', coordinator: '', phone: '' }],
        })} className="text-sm font-bold text-blue-700 hover:text-blue-900 cursor-pointer">
          + Add zone
        </button>
      </Card>

      <Card title="Other officers"
        hint="Music director, verger and choir director, printed at the bottom of the front cover. These numbers are not shown on the website.">
        {(s.officers ?? []).map((o, i) => {
          const put = (patch: Partial<typeof o>) =>
            patchStanding({ officers: s.officers.map((x, n) => (n === i ? { ...x, ...patch } : x)) });
          return (
            <div key={o.id} className="flex flex-wrap items-center gap-2">
              <input className={`${input} flex-1 min-w-[10rem]`} value={o.role} placeholder="Verger" aria-label="Position"
                onChange={(e) => put({ role: e.target.value })} />
              <input className={`${input} flex-1 min-w-[10rem]`} value={o.name} placeholder="Name" aria-label="Name"
                onChange={(e) => put({ name: e.target.value })} />
              <input className={`${input} !w-40`} value={o.phone} placeholder="0711 578 098" aria-label="Phone"
                onChange={(e) => put({ phone: e.target.value })} />
              <button onClick={() => patchStanding({ officers: s.officers.filter((_, n) => n !== i) })}
                aria-label={`Remove ${o.role || 'officer'}`}
                className="text-xs font-bold text-gray-400 hover:text-red-600 cursor-pointer">✕</button>
            </div>
          );
        })}
        <button onClick={() => patchStanding({
          officers: [...(s.officers ?? []), { id: uid(), role: '', name: '', phone: '' }],
        })} className="text-sm font-bold text-blue-700 hover:text-blue-900 cursor-pointer">
          + Add officer
        </button>
      </Card>

      <Card title="Vision, mission and theme">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className={label}>Vision</label>
            <textarea rows={2} className={`${input} resize-none`} value={s.vision}
              onChange={(e) => patchStanding({ vision: e.target.value })} />
            <input className={`${input} mt-2`} value={s.visionRef} placeholder="1 Thessalonians 3:12"
              onChange={(e) => patchStanding({ visionRef: e.target.value })} />
          </div>
          <div>
            <label className={label}>Mission</label>
            <textarea rows={2} className={`${input} resize-none`} value={s.mission}
              onChange={(e) => patchStanding({ mission: e.target.value })} />
          </div>
          <div>
            <label className={label}>Theme of the year</label>
            <textarea rows={2} className={`${input} resize-none`} value={s.themeOfYear}
              onChange={(e) => patchStanding({ themeOfYear: e.target.value })} />
          </div>
          <div>
            <label className={label}>Theme reference</label>
            <input className={input} value={s.themeOfYearRef} placeholder="Colossians 1:17 – 18"
              onChange={(e) => patchStanding({ themeOfYearRef: e.target.value })} />
          </div>
        </div>
      </Card>

      <Card title="Cathedral details"
        hint="The M-Pesa paybill and the clergy list are not here — they come from Giving Info and Leadership.">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className={label}>P.O. Box</label>
            <input className={input} value={s.poBox} placeholder="P. O. BOX 81962-80100 MOMBASA"
              onChange={(e) => patchStanding({ poBox: e.target.value })} />
          </div>
          <div>
            <label className={label}>Mobile</label>
            <input className={input} value={s.mobile} placeholder="+ 254 101 230 289"
              onChange={(e) => patchStanding({ mobile: e.target.value })} />
          </div>
          <div>
            <label className={label}>Email</label>
            <input className={input} value={s.email}
              onChange={(e) => patchStanding({ email: e.target.value })} />
          </div>
          <div>
            <label className={label}>Website</label>
            <input className={input} value={s.website} placeholder="www.ackmmc.com"
              onChange={(e) => patchStanding({ website: e.target.value })} />
          </div>
        </div>
      </Card>
    </div>
  );
}
