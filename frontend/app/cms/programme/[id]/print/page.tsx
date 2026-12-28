'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useProgrammeStore } from '@/stores/cms/programmeStore';
import { useLeadershipStore } from '@/stores/cms/leadershipStore';
import { useGivingStore } from '@/stores/cms/givingStore';
import PrintStyles from '../../../_print/PrintStyles';
import PrintSheet, { SMALLEST } from './PrintSheet';

/**
 * The printable leaflet.
 *
 * Clergy and the paybill are read from the sections that already hold them
 * (`leadership`, `giving`) rather than being re-entered on the programme — the
 * masthead then cannot drift from the rest of the site.
 */
export default function ProgrammePrintPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const { programmes, standing, loaded, loading, error, load } = useProgrammeStore();
  const leaders = useLeadershipStore((s) => s.leaders);
  const paybill = useGivingStore((s) => s.givingInfo.mpesa.paybill);

  useEffect(() => { if (!loaded) load(); }, [loaded, load]);

  // How far each panel's text had to shrink to stay inside its box.
  const [scales, setScales] = useState<Record<string, number>>({});
  const onFit = useCallback((panel: string, scale: number) => {
    setScales((was) => (was[panel] === scale ? was : { ...was, [panel]: scale }));
  }, []);
  const crowded = Object.keys(scales).filter((k) => scales[k] < SMALLEST);

  const programme = useMemo(
    () => programmes.find((p) => p.id === id),
    [programmes, id]
  );

  // The leaflet lists working clergy and officers; the Diocesan Bishop heads
  // the diocese rather than the Cathedral staff and is not on the printed
  // masthead.
  const clergy = useMemo(
    () => leaders.filter((l) => !/bishop of the diocese/i.test(l.role || '')),
    [leaders]
  );

  if (loading || !loaded) {
    return <p className="p-8 text-sm text-gray-500">Loading the programme…</p>;
  }
  if (error) {
    return <p className="p-8 text-sm text-red-600">{error}</p>;
  }
  if (!programme) {
    return (
      <div className="p-8">
        <p className="text-sm text-gray-500">That Sunday could not be found.</p>
        <button onClick={() => router.push('/cms/programme')}
          className="mt-3 px-4 py-2 rounded-xl text-sm font-bold bg-gray-100 hover:bg-gray-200">
          Back to programmes
        </button>
      </div>
    );
  }

  return (
    <>
      <PrintStyles size="11in 8.5in" margin="0" />

      <div className="no-print sticky top-16 z-10 bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={() => router.push(`/cms/programme/${id}`)}
            className="px-5 py-3 rounded-xl text-base font-bold bg-gray-100 text-gray-800 hover:bg-gray-200 cursor-pointer">
            ← Go back and change something
          </button>
          <button onClick={() => window.print()}
            className="px-6 py-3 rounded-xl text-base font-bold bg-blue-900 text-white hover:bg-blue-800 cursor-pointer">
            Print this programme
          </button>
          <p className="text-sm text-gray-600">
            In the print window choose <strong>Letter</strong> paper, <strong>Landscape</strong> and{' '}
            <strong>both sides, flip on short edge</strong>.
          </p>
        </div>
        {crowded.length > 0 && (
          <p role="status" className="mt-3 text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
            There is a lot of writing in this part: <strong>{crowded.join(', ')}</strong>. It was made smaller to fit
            its box and may be hard to read. Shortening it will make the letters bigger again.
          </p>
        )}
      </div>

      <div className="print-root">
        <PrintSheet
          programme={programme}
          standing={standing}
          clergy={clergy}
          paybill={paybill}
          onFit={onFit}
        />
      </div>
    </>
  );
}
