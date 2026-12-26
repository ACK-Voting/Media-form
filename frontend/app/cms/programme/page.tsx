'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useProgrammeStore } from '@/stores/cms/programmeStore';
import { blankProgramme, cloneProgramme, printedDate } from '@/lib/programme';

/** Next Sunday, as an ISO date — the default for a new sheet. */
function nextSunday(): string {
  const d = new Date();
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7 || 7));
  return d.toISOString().split('T')[0];
}

export default function ProgrammeListPage() {
  const { programmes, loaded, loading, error, load, add, remove } = useProgrammeStore();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  useEffect(() => { if (!loaded) load(); }, [loaded, load]);

  const latest = programmes[0];

  async function create(fromLast: boolean) {
    setBusy(true);
    try {
      const date = nextSunday();
      await add(fromLast && latest ? cloneProgramme(latest, date) : blankProgramme(date));
      await load();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="p-4 sm:p-8 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-gray-900">Sunday Programme</h1>
          <p className="text-sm text-gray-500 mt-1">
            {programmes.length} {programmes.length === 1 ? 'Sunday' : 'Sundays'} · the service leaflet and the notices sheet
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/cms/programme/standing"
            className="px-4 py-2.5 rounded-xl text-sm font-bold bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors">
            Standing content
          </Link>
          <button onClick={() => create(false)} disabled={busy}
            className="px-4 py-2.5 rounded-xl text-sm font-bold bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors disabled:opacity-60 cursor-pointer">
            Blank Sunday
          </button>
          {/* The primary action: almost nothing changes week to week, so
              starting from the last one is what makes this quicker than Word. */}
          <button onClick={() => create(true)} disabled={busy || !latest}
            className="px-4 py-2.5 rounded-xl text-sm font-bold bg-blue-900 text-white hover:bg-blue-800 transition-colors disabled:opacity-60 cursor-pointer">
            {busy ? 'Creating…' : 'Start from last Sunday'}
          </button>
        </div>
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{error}</p>
      )}

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {!loaded && loading ? (
          <p className="text-center text-sm text-gray-400 py-16">Loading…</p>
        ) : programmes.length === 0 ? (
          <div className="text-center py-16 px-6">
            <p className="text-sm text-gray-500">No Sundays yet.</p>
            <p className="text-xs text-gray-400 mt-1">
              Create a blank Sunday to begin. After the first one, use “Start from last Sunday”.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {programmes.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-gray-900 truncate">
                    {p.sundayName || 'Untitled Sunday'}
                  </p>
                  <p className="text-xs text-gray-400">
                    {printedDate(p.date) || 'No date set'}
                    {p.notices?.length ? ` · ${p.notices.length} notice${p.notices.length === 1 ? '' : 's'}` : ' · no notices'}
                  </p>
                </div>
                <Link href={`/cms/programme/${p.id}`}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors">
                  Edit
                </Link>
                <Link href={`/cms/programme/${p.id}/print`}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors">
                  Print leaflet
                </Link>
                <Link href={`/cms/programme/${p.id}/notices`}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors">
                  Print notices
                </Link>
                <button onClick={() => setConfirmDelete(p.id)}
                  className="px-2 py-1.5 text-xs font-bold text-gray-400 hover:text-red-600 cursor-pointer">
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {confirmDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-md p-6">
            <h3 className="font-bold text-gray-900 mb-2">Delete this Sunday?</h3>
            <p className="text-sm text-gray-500 mb-6">
              The service order, figures and notices for it are removed. This cannot be undone.
            </p>
            <div className="flex gap-2">
              <button onClick={() => setConfirmDelete(null)}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-gray-100 text-gray-700 hover:bg-gray-200 cursor-pointer">
                Keep it
              </button>
              <button onClick={async () => { await remove(confirmDelete); setConfirmDelete(null); }}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-red-600 text-white hover:bg-red-700 cursor-pointer">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <button onClick={() => router.refresh()} className="hidden" aria-hidden />
    </div>
  );
}
