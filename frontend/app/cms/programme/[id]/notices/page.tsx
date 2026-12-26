'use client';

import { useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useProgrammeStore } from '@/stores/cms/programmeStore';
import PrintStyles from '../../../_print/PrintStyles';
import { printedDate } from '@/lib/programme';

/**
 * The A4 notices sheet.
 *
 * Same notices as the leaflet panel — they are stored once on the programme, so
 * the two documents cannot disagree about what was announced.
 *
 * Space is deliberately left under "Be blessed!" for the C.O.O.'s signature and
 * the Chapter Clerk's rubber stamp, which are applied to the printed page.
 */
export default function NoticesPrintPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { programmes, loaded, loading, error, load } = useProgrammeStore();

  useEffect(() => { if (!loaded) load(); }, [loaded, load]);

  const p = useMemo(() => programmes.find((x) => x.id === id), [programmes, id]);

  if (loading || !loaded) return <p className="p-8 text-sm text-gray-500">Loading…</p>;
  if (error) return <p className="p-8 text-sm text-red-600">{error}</p>;
  if (!p) {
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
      <PrintStyles size="A4 portrait" margin="18mm 16mm" />

      <div className="no-print sticky top-0 z-10 bg-white border-b border-gray-200 px-6 py-3 flex items-center gap-3">
        <button onClick={() => router.push(`/cms/programme/${id}`)}
          className="px-4 py-2 rounded-xl text-sm font-bold bg-gray-100 text-gray-700 hover:bg-gray-200 cursor-pointer">
          ← Back to editing
        </button>
        <button onClick={() => window.print()}
          className="px-4 py-2 rounded-xl text-sm font-bold bg-blue-900 text-white hover:bg-blue-800 cursor-pointer">
          Print for signing
        </button>
        <p className="text-xs text-gray-500">A4 portrait. Space is left for the signature and stamp.</p>
      </div>

      <div className="print-root">
        <section className="sheet-page notices-sheet mx-auto bg-white text-black"
          style={{ width: '178mm', fontSize: '11pt', lineHeight: 1.45 }}>
          <div className="text-center">
            <p className="font-bold">ACK MOMBASA MEMORIAL CATHEDRAL</p>
            <p className="font-bold italic">{p.sundayName}</p>
            <p className="font-bold">DATE: {printedDate(p.date)}</p>
            <p className="font-bold underline mt-[1mm]">NOTICES</p>
          </div>

          <p className="font-bold mt-[5mm] text-justify">{p.noticesWelcome}</p>

          <ol className="mt-[4mm] space-y-[3mm]">
            {p.notices?.map((n, i) => (
              <li key={n.id} className="flex gap-[3mm] text-justify">
                <span className="shrink-0">{i + 1}.</span>
                <span className="whitespace-pre-wrap">{n.text}</span>
              </li>
            ))}
          </ol>

          {p.notices?.length === 0 && (
            <p className="mt-[4mm] italic text-gray-500 no-print">
              No notices added for this Sunday yet.
            </p>
          )}

          <p className="mt-[6mm]">Be blessed!</p>
          {/* Room for the handwritten signature and the Chapter Clerk's stamp. */}
          <div style={{ height: '22mm' }} />
          <p className="font-bold">{p.signatoryName}</p>
          <p className="font-bold underline">{p.signatoryRole}</p>
        </section>
      </div>
    </>
  );
}
