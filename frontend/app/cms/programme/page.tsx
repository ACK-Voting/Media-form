'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useProgrammeStore } from '@/stores/cms/programmeStore';
import { blankProgramme, cloneProgramme, nextFreeSunday, printedDate, toIso } from '@/lib/programme';

export default function ProgrammeListPage() {
  const { programmes, loaded, loading, error, load, create, remove } = useProgrammeStore();
  const router = useRouter();
  const [busy, setBusy] = useState<'copy' | 'blank' | null>(null);
  // A ref as well as state: two quick clicks both land before React re-renders.
  const starting = useRef(false);
  const [failed, setFailed] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  useEffect(() => { if (!loaded) load(); }, [loaded, load]);

  const today = toIso(new Date());
  const latest = programmes[0];
  // The one being worked on: the nearest Sunday that has not passed.
  const current = [...programmes].reverse().find((p) => p.date >= today);
  const newDate = nextFreeSunday(programmes.map((p) => p.date));

  async function start(how: 'copy' | 'blank') {
    if (starting.current) return;
    starting.current = true;
    setBusy(how);
    setFailed('');
    try {
      const id = await create(how === 'copy' && latest ? cloneProgramme(latest, newDate) : blankProgramme(newDate));
      // Stays busy until the form replaces this page, so it can't be pressed twice.
      router.push(`/cms/programme/${id}`);
    } catch (err) {
      setFailed(err instanceof Error ? err.message : 'Please try again.');
      setBusy(null);
      starting.current = false;
    }
  }

  const name = (p: { sundayName: string; date: string }) => p.sundayName || printedDate(p.date) || 'Sunday with no name yet';

  return (
    <div className="p-4 sm:p-8 space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-gray-900">Sunday Programme</h1>
        <p className="text-base text-gray-600 mt-1">Prepare the programme and the notices, then print them.</p>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{error}</p>
      )}
      {failed && (
        <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          The new Sunday was not created. {failed}
        </p>
      )}

      {!loaded ? (
        <p className="text-center text-base text-gray-500 py-16">{loading ? 'Loading…' : ''}</p>
      ) : (
        <>
          {current && (
            <div className="bg-white rounded-2xl border-2 border-blue-900 p-6 flex flex-wrap items-center gap-4">
              <div className="flex-1 min-w-[14rem]">
                <p className="text-sm font-bold text-blue-900">Already started</p>
                <p className="text-xl font-black text-gray-900">{name(current)}</p>
                <p className="text-base text-gray-600">{printedDate(current.date)}</p>
              </div>
              <Link href={`/cms/programme/${current.id}`}
                className="px-6 py-3.5 rounded-xl text-base font-bold bg-blue-900 text-white hover:bg-blue-800">
                Continue this programme
              </Link>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="text-lg font-black text-gray-900">Prepare a new Sunday</h2>
            <p className="text-base text-gray-600 mt-0.5">
              It will be for <strong>{printedDate(newDate)}</strong>. You can change the date afterwards.
            </p>
            <div className="grid sm:grid-cols-2 gap-3 mt-4">
              {latest && (
                <button onClick={() => start('copy')} disabled={!!busy}
                  className={`text-left p-5 rounded-xl disabled:opacity-60 cursor-pointer ${
                    current ? 'bg-gray-100 text-gray-900 hover:bg-gray-200' : 'bg-blue-900 text-white hover:bg-blue-800'}`}>
                  <span className="block text-base font-bold">
                    {busy === 'copy' ? 'Opening…' : 'Start from last Sunday'}
                  </span>
                  <span className="block text-sm mt-1 opacity-90">
                    Same services in the same order. Hymns, names and money are empty for you to fill in.
                  </span>
                </button>
              )}
              <button onClick={() => start('blank')} disabled={!!busy}
                className="text-left p-5 rounded-xl bg-gray-100 text-gray-900 hover:bg-gray-200 disabled:opacity-60 cursor-pointer">
                <span className="block text-base font-bold">{busy === 'blank' ? 'Opening…' : 'Blank Sunday'}</span>
                <span className="block text-sm mt-1 text-gray-600">
                  The Cathedral’s usual services, with nothing copied from before.
                </span>
              </button>
            </div>
          </div>

          {programmes.length > 0 && (
            <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
              <h2 className="text-lg font-black text-gray-900 px-6 pt-5 pb-3">All programmes</h2>
              <div className="divide-y divide-gray-100 border-t border-gray-100">
                {programmes.map((p) => (
                  <div key={p.id} className="flex flex-wrap items-center gap-2 px-6 py-4">
                    <div className="min-w-[12rem] flex-1">
                      <p className="font-bold text-gray-900">{name(p)}</p>
                      <p className="text-sm text-gray-600">{printedDate(p.date) || 'No date yet'}</p>
                    </div>
                    <Link href={`/cms/programme/${p.id}`}
                      className="px-4 py-2.5 rounded-lg text-sm font-bold bg-blue-50 text-blue-800 hover:bg-blue-100">
                      Open
                    </Link>
                    <Link href={`/cms/programme/${p.id}/print`}
                      className="px-4 py-2.5 rounded-lg text-sm font-bold bg-gray-100 text-gray-800 hover:bg-gray-200">
                      Print programme
                    </Link>
                    <Link href={`/cms/programme/${p.id}/notices`}
                      className="px-4 py-2.5 rounded-lg text-sm font-bold bg-gray-100 text-gray-800 hover:bg-gray-200">
                      Print notices
                    </Link>
                    <button onClick={() => setConfirmDelete(p.id)}
                      className="px-3 py-2.5 text-sm font-bold text-gray-500 hover:text-red-600 cursor-pointer">
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <p className="text-sm text-gray-600">
            Has a cell group coordinator, a phone number or the weekly activities changed?{' '}
            <Link href="/cms/programme/standing" className="font-bold text-blue-800 underline">
              Change the details that stay the same every week
            </Link>
          </p>
        </>
      )}

      {confirmDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div role="dialog" aria-modal="true" aria-label="Delete this Sunday?" className="bg-white rounded-2xl w-full max-w-md p-6">
            <h3 className="font-bold text-lg text-gray-900 mb-2">
              Delete {name(programmes.find((p) => p.id === confirmDelete) ?? { sundayName: 'this Sunday', date: '' })}?
            </h3>
            <p className="text-base text-gray-600 mb-6">Everything typed for it will be lost. This cannot be undone.</p>
            <div className="flex gap-2">
              <button onClick={() => setConfirmDelete(null)}
                className="flex-1 py-3 rounded-xl text-base font-bold bg-gray-100 text-gray-800 hover:bg-gray-200 cursor-pointer">
                Keep it
              </button>
              <button onClick={async () => { await remove(confirmDelete); setConfirmDelete(null); }}
                className="flex-1 py-3 rounded-xl text-base font-bold bg-red-600 text-white hover:bg-red-700 cursor-pointer">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
