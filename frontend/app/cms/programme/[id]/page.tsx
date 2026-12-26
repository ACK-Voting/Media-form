'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useProgrammeStore } from '@/stores/cms/programmeStore';
import type { Programme, ServiceBlock, SideBlock } from '@/app/_data/programmeTypes';
import { totalOf, uid, blankService, blankSideBlock } from '@/lib/programme';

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

function Trash({ onClick, title = 'Remove' }: { onClick: () => void; title?: string }) {
  return (
    <button onClick={onClick} title={title}
      className="text-gray-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 transition-colors flex-shrink-0 cursor-pointer">
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M1 7h22" />
      </svg>
    </button>
  );
}

/** Money rows with a live total, so the printed figure is never hand-added. */
function MoneyRows({
  rows, onChange,
}: {
  rows: { id: string; label: string; amount: string }[];
  onChange: (rows: { id: string; label: string; amount: string }[]) => void;
}) {
  return (
    <div className="space-y-2">
      {rows.map((r, i) => (
        <div key={r.id} className="flex items-center gap-2">
          <input className={`${input} flex-1`} value={r.label} placeholder="Offertory"
            onChange={(e) => onChange(rows.map((x, n) => n === i ? { ...x, label: e.target.value } : x))} />
          <input className={`${input} w-40 text-right`} value={r.amount} placeholder="0.00" inputMode="decimal"
            onChange={(e) => onChange(rows.map((x, n) => n === i ? { ...x, amount: e.target.value } : x))} />
          <Trash onClick={() => onChange(rows.filter((_, n) => n !== i))} />
        </div>
      ))}
      <div className="flex items-center justify-between pt-2 border-t border-gray-100">
        <button onClick={() => onChange([...rows, { id: uid(), label: '', amount: '' }])}
          className="text-xs font-bold text-blue-700 hover:text-blue-900 cursor-pointer">
          + Add row
        </button>
        <p className="text-sm">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide mr-2">Total</span>
          <span className="font-black text-gray-900">{totalOf(rows)}</span>
        </p>
      </div>
    </div>
  );
}

export default function ProgrammeEditor() {
  const { id } = useParams<{ id: string }>();
  const { programmes, loaded, loading, error, load, update } = useProgrammeStore();
  const [saved, setSaved] = useState(false);

  useEffect(() => { if (!loaded) load(); }, [loaded, load]);

  const p = useMemo(() => programmes.find((x) => x.id === id), [programmes, id]);

  // Saves go through listOps, which applies locally then writes through and
  // rolls back on failure — same contract as every other CMS list.
  function set(patch: Partial<Programme>) {
    if (!p) return;
    update(p.id, patch);
    setSaved(true);
    setTimeout(() => setSaved(false), 1200);
  }

  const setService = (i: number, patch: Partial<ServiceBlock>) =>
    set({ services: p!.services.map((s, n) => (n === i ? { ...s, ...patch } : s)) });

  const setSide = (i: number, patch: Partial<SideBlock>) =>
    set({ sideBlocks: p!.sideBlocks.map((b, n) => (n === i ? { ...b, ...patch } : b)) });

  if (loading || !loaded) return <p className="p-8 text-sm text-gray-500">Loading…</p>;
  if (error) return <p className="p-8 text-sm text-red-600">{error}</p>;
  if (!p) {
    return (
      <div className="p-8">
        <p className="text-sm text-gray-500">That Sunday could not be found.</p>
        <Link href="/cms/programme" className="text-sm font-bold text-blue-700">Back to programmes</Link>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-8 space-y-6 max-w-5xl mx-auto pb-24">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/cms/programme" className="text-xs font-bold text-gray-500 hover:text-gray-800">
            ← All Sundays
          </Link>
          <h1 className="text-2xl font-black tracking-tight text-gray-900 mt-1">
            {p.sundayName || 'Untitled Sunday'}
          </h1>
          <p className="text-xs text-gray-400 mt-0.5">
            Changes save automatically{saved && ' · saved'}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href={`/cms/programme/${p.id}/notices`}
            className="px-4 py-2.5 rounded-xl text-sm font-bold bg-gray-100 text-gray-700 hover:bg-gray-200">
            Print notices
          </Link>
          <Link href={`/cms/programme/${p.id}/print`}
            className="px-4 py-2.5 rounded-xl text-sm font-bold bg-blue-900 text-white hover:bg-blue-800">
            Print leaflet
          </Link>
        </div>
      </div>

      <Card title="The Sunday" hint="Printed on the masthead of both documents.">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className={label}>Sunday name</label>
            <input className={input} value={p.sundayName} placeholder="10TH SUNDAY AFTER TRINITY"
              onChange={(e) => set({ sundayName: e.target.value })} />
          </div>
          <div>
            <label className={label}>Date</label>
            <input type="date" className={input} value={p.date}
              onChange={(e) => set({ date: e.target.value })} />
          </div>
          <div>
            <label className={label}>Also known as</label>
            <input className={input} value={p.sundayAlt} placeholder="TWELFTH SUNDAY OF PENTECOST"
              onChange={(e) => set({ sundayAlt: e.target.value })} />
          </div>
          <div>
            <label className={label}>Sunday name (Kiswahili)</label>
            <input className={input} value={p.sundayNameSw} placeholder="JUMAPILI YA KUMI BAADA YA UTATU"
              onChange={(e) => set({ sundayNameSw: e.target.value })} />
          </div>
        </div>
      </Card>

      <Card title="Services" hint="Each panel of the leaflet. Lines print as “LABEL : value”.">
        {p.services.map((s, i) => (
          <div key={s.id} className="border border-gray-100 rounded-xl p-4 space-y-3">
            <div className="flex items-start gap-2">
              <input className={`${input} font-bold`} value={s.title} placeholder="HOLY COMMUNION"
                onChange={(e) => setService(i, { title: e.target.value })} />
              <Trash onClick={() => set({ services: p.services.filter((_, n) => n !== i) })}
                title="Remove this service" />
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <input className={input} value={s.subtitle} placeholder="7.00 O'CLOCK SERVICE"
                onChange={(e) => setService(i, { subtitle: e.target.value })} />
              <input className={input} value={s.leader} placeholder="Leader"
                onChange={(e) => setService(i, { leader: e.target.value })} />
              <input className={input} value={s.celebrant} placeholder="Celebrant (if any)"
                onChange={(e) => setService(i, { celebrant: e.target.value })} />
            </div>

            <div>
              <label className={label}>Order of service</label>
              <div className="space-y-2">
                {s.lines.map((l, li) => (
                  <div key={l.id} className="flex items-center gap-2">
                    <input className={`${input} w-56 font-semibold`} value={l.label} placeholder="HYMN"
                      onChange={(e) => setService(i, {
                        lines: s.lines.map((x, n) => n === li ? { ...x, label: e.target.value } : x),
                      })} />
                    <input className={`${input} flex-1`} value={l.value} placeholder="GB. 72 (Warrington)"
                      onChange={(e) => setService(i, {
                        lines: s.lines.map((x, n) => n === li ? { ...x, value: e.target.value } : x),
                      })} />
                    <Trash onClick={() => setService(i, { lines: s.lines.filter((_, n) => n !== li) })} />
                  </div>
                ))}
                <button onClick={() => setService(i, { lines: [...s.lines, { id: uid(), label: '', value: '' }] })}
                  className="text-xs font-bold text-blue-700 hover:text-blue-900 cursor-pointer">
                  + Add line
                </button>
              </div>
            </div>

            <div>
              <label className={label}>Theme (printed in italics)</label>
              <textarea rows={2} className={`${input} resize-none`} value={s.theme}
                onChange={(e) => setService(i, { theme: e.target.value })} />
            </div>

            <div>
              <label className={label}>Last Sunday’s collection</label>
              <MoneyRows rows={s.collection} onChange={(collection) => setService(i, { collection })} />
            </div>
          </div>
        ))}
        <button onClick={() => set({ services: [...p.services, blankService()] })}
          className="text-sm font-bold text-blue-700 hover:text-blue-900 cursor-pointer">
          + Add a service
        </button>
      </Card>

      <Card title="Children, youth and chapel" hint="The smaller blocks down the side of the leaflet.">
        {p.sideBlocks.map((b, i) => (
          <div key={b.id} className="border border-gray-100 rounded-xl p-4 space-y-3">
            <div className="flex items-start gap-2">
              <input className={`${input} font-bold`} value={b.heading} placeholder="9.00 A.M: CHILDREN MINISTRY"
                onChange={(e) => setSide(i, { heading: e.target.value })} />
              <Trash onClick={() => set({ sideBlocks: p.sideBlocks.filter((_, n) => n !== i) })} />
            </div>
            <div>
              <label className={label}>Groups (one per line)</label>
              <textarea rows={3} className={`${input} resize-none`} value={b.groups.join('\n')}
                placeholder={'PRE-TEENS (1)\nPRE-SCHOLARS 1 & 2\nTEENS'}
                onChange={(e) => setSide(i, { groups: e.target.value.split('\n') })} />
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <input className={input} value={b.leader} placeholder="Leader"
                onChange={(e) => setSide(i, { leader: e.target.value })} />
              <input className={input} value={b.preacher} placeholder="Preacher"
                onChange={(e) => setSide(i, { preacher: e.target.value })} />
            </div>
            <MoneyRows rows={b.collection} onChange={(collection) => setSide(i, { collection })} />
          </div>
        ))}
        <button onClick={() => set({ sideBlocks: [...p.sideBlocks, blankSideBlock()] })}
          className="text-sm font-bold text-blue-700 hover:text-blue-900 cursor-pointer">
          + Add a block
        </button>
      </Card>

      <Card title="Thanksgiving service">
        <div className="grid sm:grid-cols-2 gap-4">
          {([
            ['date', 'Date', 'FRIDAY 14TH 2026'],
            ['time', 'Time', '5.30P.M.'],
            ['topic', 'Topic', 'STEWARDSHIP'],
            ['leader', 'Leader', ''],
            ['preacher', 'Preacher', ''],
            ['scripture', 'Scripture', 'MATTHEW 25:14 - 30'],
          ] as const).map(([k, lbl, ph]) => (
            <div key={k}>
              <label className={label}>{lbl}</label>
              <input className={input} value={p.thanksgiving[k]} placeholder={ph}
                onChange={(e) => set({ thanksgiving: { ...p.thanksgiving, [k]: e.target.value } })} />
            </div>
          ))}
        </div>
      </Card>

      <Card title="Collect for the day" hint="Printed in English and Kiswahili.">
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-3">
            <input className={input} value={p.collect.titleEn} placeholder="THE TENTH SUNDAY AFTER TRINITY"
              onChange={(e) => set({ collect: { ...p.collect, titleEn: e.target.value } })} />
            <input className={input} value={p.collect.bookRefEn} placeholder="Our Modern Services Prayer Book pg. 263"
              onChange={(e) => set({ collect: { ...p.collect, bookRefEn: e.target.value } })} />
            <textarea rows={6} className={`${input} resize-none`} value={p.collect.textEn} placeholder="Almighty God…"
              onChange={(e) => set({ collect: { ...p.collect, textEn: e.target.value } })} />
          </div>
          <div className="space-y-3">
            <input className={input} value={p.collect.titleSw} placeholder="JUMAPILI YA KUMI BAADA YA UTATU"
              onChange={(e) => set({ collect: { ...p.collect, titleSw: e.target.value } })} />
            <input className={input} value={p.collect.bookRefSw} placeholder="Kitabu Kipya Cha Sala Ukr. Wa 592-593"
              onChange={(e) => set({ collect: { ...p.collect, bookRefSw: e.target.value } })} />
            <textarea rows={6} className={`${input} resize-none`} value={p.collect.textSw} placeholder="Mwenyezi Mungu…"
              onChange={(e) => set({ collect: { ...p.collect, textSw: e.target.value } })} />
          </div>
        </div>
      </Card>

      <Card title="Notices" hint="These appear on the leaflet and on the A4 sheet you print for signing.">
        <div>
          <label className={label}>Welcome paragraph</label>
          <textarea rows={3} className={`${input} resize-none`} value={p.noticesWelcome}
            onChange={(e) => set({ noticesWelcome: e.target.value })} />
        </div>
        <div className="space-y-2">
          {p.notices.map((n, i) => (
            <div key={n.id} className="flex items-start gap-2">
              <span className="pt-2.5 text-sm font-bold text-gray-400 w-5 text-right">{i + 1}.</span>
              <textarea rows={3} className={`${input} resize-none flex-1`} value={n.text}
                onChange={(e) => set({ notices: p.notices.map((x, m) => m === i ? { ...x, text: e.target.value } : x) })} />
              <Trash onClick={() => set({ notices: p.notices.filter((_, m) => m !== i) })} />
            </div>
          ))}
          <button onClick={() => set({ notices: [...p.notices, { id: uid(), text: '' }] })}
            className="text-sm font-bold text-blue-700 hover:text-blue-900 cursor-pointer">
            + Add notice
          </button>
        </div>
        <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-gray-100">
          <div>
            <label className={label}>Signed by</label>
            <input className={input} value={p.signatoryName} placeholder="Rev. Joseph Salim"
              onChange={(e) => set({ signatoryName: e.target.value })} />
          </div>
          <div>
            <label className={label}>Title</label>
            <input className={input} value={p.signatoryRole} placeholder="C.O.O & CHAPTER CLERK, MMC"
              onChange={(e) => set({ signatoryRole: e.target.value })} />
          </div>
        </div>
      </Card>

      <Card title="Income for the week">
        <input className={input} value={p.incomeTitle} placeholder="INCOME FOR THE WEEK 27TH JULY TO 2ND AUGUST’26"
          onChange={(e) => set({ incomeTitle: e.target.value })} />
        <MoneyRows rows={p.income} onChange={(income) => set({ income })} />
      </Card>

      <Card title="Cell groups this week"
        hint="Zones and coordinators are set once in Standing content — only the host and preacher change weekly.">
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className={label}>Date</label>
            <input className={input} value={p.cellGroupDate} placeholder="13TH AUGUST, 2026"
              onChange={(e) => set({ cellGroupDate: e.target.value })} />
          </div>
          <div>
            <label className={label}>Topic</label>
            <input className={input} value={p.cellGroupTopic} placeholder="STEWARDSHIP"
              onChange={(e) => set({ cellGroupTopic: e.target.value })} />
          </div>
          <div>
            <label className={label}>Scripture</label>
            <input className={input} value={p.cellGroupScripture} placeholder="MATTHEW 25:14 - 30"
              onChange={(e) => set({ cellGroupScripture: e.target.value })} />
          </div>
        </div>
        <CellGroupRows programme={p} onChange={(cellGroups) => set({ cellGroups })} />
      </Card>
    </div>
  );
}

/** Host and preacher per standing zone. Zones themselves live in Standing content. */
function CellGroupRows({
  programme, onChange,
}: {
  programme: Programme;
  onChange: (rows: Programme['cellGroups']) => void;
}) {
  const zones = useProgrammeStore((s) => s.standing.zones);

  if (!zones.length) {
    return (
      <p className="text-sm text-gray-500">
        No zones yet — add them in{' '}
        <Link href="/cms/programme/standing" className="font-bold text-blue-700">Standing content</Link>.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {zones.map((z) => {
        const row = programme.cellGroups?.find((c) => c.zoneId === z.id);
        const put = (patch: Partial<{ host: string; preacher: string }>) => {
          const rest = (programme.cellGroups ?? []).filter((c) => c.zoneId !== z.id);
          onChange([...rest, { zoneId: z.id, host: row?.host ?? '', preacher: row?.preacher ?? '', ...patch }]);
        };
        return (
          <div key={z.id} className="flex flex-wrap items-center gap-2">
            <span className="w-44 text-sm font-semibold text-gray-700 truncate">
              {z.name} <span className="font-normal text-gray-400">({z.area})</span>
            </span>
            <input className={`${input} flex-1 min-w-[8rem]`} value={row?.host ?? ''} placeholder="Host"
              onChange={(e) => put({ host: e.target.value })} />
            <input className={`${input} flex-1 min-w-[8rem]`} value={row?.preacher ?? ''} placeholder="Preacher"
              onChange={(e) => put({ preacher: e.target.value })} />
          </div>
        );
      })}
    </div>
  );
}
