'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useProgrammeStore } from '@/stores/cms/programmeStore';
import { useLeadershipStore } from '@/stores/cms/leadershipStore';
import { useGivingStore } from '@/stores/cms/givingStore';
import type { CollectionRow, Programme, ServiceBlock, SideBlock } from '@/app/_data/programmeTypes';
import {
  blankService, blankSideBlock, changeDate, isPsalm, isSermon, isSwahili, needsValue, panelServices, printedDate,
  sideKind, tidyAmount, totalOf, uid,
} from '@/lib/programme';
import { LeafletPanel, type PanelName } from './print/PrintSheet';

/**
 * The Sunday programme, one part of the leaflet at a time.
 *
 * Written for someone who is not comfortable with computers: one short page
 * per step, a sentence saying what it is for, and an empty box for each thing
 * to type. Adding, removing and renaming lines is tucked behind a button,
 * since most weeks nobody needs it.
 */

const input =
  'w-full px-4 py-3 border border-gray-300 rounded-xl text-base bg-white text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-600';
const link = 'text-sm font-bold text-blue-800 underline hover:text-blue-950 cursor-pointer';

type Edit = (patch: Partial<Programme>) => void;
type StepProps = { p: Programme; set: Edit };

// ── Small pieces ─────────────────────────────────────────────────────────────

function Field({ label, value, onChange, eg, long, type, onBlur }: {
  label: string; value: string; onChange: (v: string) => void;
  eg?: string; long?: number; type?: string; onBlur?: () => void;
}) {
  return (
    <label className="block">
      <span className="block text-base font-semibold text-gray-800 mb-1">{label}</span>
      {long ? (
        <textarea rows={long} className={input} value={value ?? ''} placeholder={eg && `For example: ${eg}`}
          onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input type={type} className={input} value={value ?? ''} placeholder={eg && `For example: ${eg}`}
          onChange={(e) => onChange(e.target.value)} onBlur={onBlur} />
      )}
    </label>
  );
}

function Group({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 border-t border-gray-200 pt-6 first:border-0 first:pt-0">
      <div>
        <h3 className="text-lg font-bold text-gray-900">{title}</h3>
        {note && <p className="text-sm text-gray-600 mt-0.5">{note}</p>}
      </div>
      {children}
    </section>
  );
}

function Remove({ onClick, what }: { onClick: () => void; what: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={`Remove ${what || 'this line'}`}
      className="px-3 py-3 rounded-xl text-sm font-bold text-red-700 hover:bg-red-50 cursor-pointer flex-shrink-0">
      Remove
    </button>
  );
}

function swap<T>(list: T[], a: number, b: number): T[] {
  const next = [...list];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}

/** Amounts with a running total, so nobody has to add them up. */
function Money({ rows, onChange, names }: {
  rows: CollectionRow[]; onChange: (rows: CollectionRow[]) => void; names?: string[];
}) {
  const [changing, setChanging] = useState(false);
  const put = (i: number, patch: Partial<CollectionRow>) =>
    onChange(rows.map((r, n) => (n === i ? { ...r, ...patch } : r)));
  return (
    <div className="space-y-2">
      {rows.map((r, i) => (
        <div key={r.id} className="flex items-center gap-3">
          {changing || !r.label ? (
            <input className={`${input} flex-1 min-w-0`} value={r.label} aria-label="What the money was for"
              placeholder="What was it for?" onChange={(e) => put(i, { label: e.target.value })} />
          ) : (
            <span className="flex-1 text-base text-gray-800">{names?.[i] ?? r.label}</span>
          )}
          <input className={`${input} !w-44 text-right`} value={r.amount} inputMode="decimal" placeholder="0.00"
            aria-label={`${names?.[i] ?? (r.label || 'New line')} amount`}
            onChange={(e) => put(i, { amount: e.target.value })}
            onBlur={() => { const t = tidyAmount(r.amount); if (t !== r.amount) put(i, { amount: t }); }} />
          {changing && <Remove what={r.label} onClick={() => onChange(rows.filter((_, n) => n !== i))} />}
        </div>
      ))}
      <div className="flex items-center justify-between border-t border-gray-300 pt-3">
        <span className="text-base font-bold text-gray-900">Total (added up for you)</span>
        <span className="text-lg font-black text-gray-900 pr-4">{totalOf(rows)}</span>
      </div>
      <div className="flex gap-5 pt-1">
        <button type="button" className={link} onClick={() => onChange([...rows, { id: uid(), label: '', amount: '' }])}>
          Add another amount
        </button>
        <button type="button" className={link} onClick={() => setChanging(!changing)}>
          {changing ? 'Finished changing the list' : 'Rename or remove'}
        </button>
      </div>
    </div>
  );
}

// ── Steps ────────────────────────────────────────────────────────────────────

function SundayStep({ p, set }: StepProps) {
  return (
    <>
      <Group title="Which Sunday is it?" note="Choosing the date also fills in the other dates on the programme.">
        <Field label="Date" type="date" value={p.date}
          onChange={(v) => { if (v) set(changeDate(p, v)); }} />
        <Field label="Name of the Sunday" value={p.sundayName} eg="10TH SUNDAY AFTER TRINITY"
          onChange={(sundayName) => set({ sundayName })} />
        <Field label="Second name, printed in brackets" value={p.sundayAlt} eg="TWELFTH SUNDAY OF PENTECOST"
          onChange={(sundayAlt) => set({ sundayAlt })} />
        <Field label="Name in Kiswahili" value={p.sundayNameSw} eg="JUMAPILI YA KUMI BAADA YA UTATU"
          onChange={(sundayNameSw) => set({ sundayNameSw })} />
        <Field label="Second name in Kiswahili" value={p.sundayAltSw} eg="JUMAPILI YA 12 WAKATI WA PENTEKOSTE"
          onChange={(sundayAltSw) => set({ sundayAltSw })} />
      </Group>
      <Group title="Theme" note="Type it once. It is printed under every service.">
        <Field label="Theme in English" long={3} value={p.themeEn} onChange={(themeEn) => set({ themeEn })} />
        <Field label="Theme in Kiswahili" long={3} value={p.themeSw} onChange={(themeSw) => set({ themeSw })} />
      </Group>
    </>
  );
}

function hintFor(label: string): string | undefined {
  if (isPsalm(label)) return '24';
  if (isSermon(label)) return 'name of the preacher';
  if (/wimbo/i.test(label)) return 'NS. 420 (Warrington)';
  if (/hymn/i.test(label)) return 'GB. 72 (Warrington)';
  if (/somo/i.test(label)) return 'Mwanzo 1:27 - 31';
  return needsValue(label) ? 'Genesis 1:27 - 31' : undefined;
}

function ServiceStep({ p, set, index }: StepProps & { index: number }) {
  const [changing, setChanging] = useState(false);
  const s = p.services[index];
  const put = (patch: Partial<ServiceBlock>) =>
    set({ services: p.services.map((x, n) => (n === index ? { ...x, ...patch } : x)) });
  const putLine = (i: number, patch: Partial<ServiceBlock['lines'][number]>) =>
    put({ lines: s.lines.map((x, n) => (n === i ? { ...x, ...patch } : x)) });

  return (
    <>
      <Group title="Who is leading?">
        <Field label="Leader" value={s.leader} onChange={(leader) => put({ leader })} />
        {(changing || s.celebrant || /communion/i.test(s.title)) && (
          <Field label="Celebrant" value={s.celebrant} onChange={(celebrant) => put({ celebrant })} />
        )}
      </Group>

      <Group title="Order of service"
        note="Fill in the empty boxes from top to bottom. Lines without a box are printed as they are.">
        <div className="space-y-2">
          {s.lines.map((l, i) => changing ? (
            <div key={l.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-gray-50 p-2">
              <input className={`${input} flex-1 min-w-[9rem]`} value={l.label} aria-label="Name of the line"
                placeholder="HYMN" onChange={(e) => putLine(i, { label: e.target.value })} />
              <input className={`${input} flex-1 min-w-[9rem]`} value={l.value} aria-label={`${l.label} details`}
                placeholder="Details, if any" onChange={(e) => putLine(i, { value: e.target.value })} />
              <button type="button" disabled={i === 0} onClick={() => put({ lines: swap(s.lines, i, i - 1) })}
                className="px-3 py-3 rounded-xl text-sm font-bold text-gray-700 hover:bg-gray-200 disabled:opacity-30 cursor-pointer">
                Move up
              </button>
              <Remove what={l.label} onClick={() => put({ lines: s.lines.filter((_, n) => n !== i) })} />
            </div>
          ) : needsValue(l.label) || l.value ? (
            <label key={l.id} className="grid sm:grid-cols-[13rem_1fr] sm:items-center gap-1 sm:gap-3">
              <span className="text-base font-semibold text-gray-800">{l.label}</span>
              <input className={input} value={l.value} placeholder={hintFor(l.label) && `For example: ${hintFor(l.label)}`}
                onChange={(e) => putLine(i, { value: e.target.value })} />
            </label>
          ) : (
            <p key={l.id} className="text-base text-gray-500 py-1.5">{l.label}</p>
          ))}
        </div>
        <div className="flex flex-wrap gap-5">
          {changing && (
            <button type="button" className={link}
              onClick={() => put({ lines: [...s.lines, { id: uid(), label: '', value: '' }] })}>
              Add a line
            </button>
          )}
          <button type="button" className={link} onClick={() => setChanging(!changing)}>
            {changing ? 'Finished changing the order' : 'Add, move or remove lines'}
          </button>
        </div>
      </Group>

      <Group title="Last Sunday’s collection" note="Leave a box empty if there was none. It will not be printed.">
        <Money rows={s.collection} onChange={(collection) => put({ collection })} />
      </Group>

      {changing && (
        <Group title="About this service">
          <Field label="Name of the service" value={s.title} onChange={(title) => put({ title })} />
          <Field label="Second line of the name" value={s.subtitle} onChange={(subtitle) => put({ subtitle })} />
          <Field label="A different theme, only for this service" long={2} value={s.theme}
            onChange={(theme) => put({ theme })} />
        </Group>
      )}
    </>
  );
}

function SideStep({ p, set }: StepProps) {
  const [changing, setChanging] = useState(false);
  return (
    <>
      {p.sideBlocks.map((b, i) => {
        const put = (patch: Partial<SideBlock>) =>
          set({ sideBlocks: p.sideBlocks.map((x, n) => (n === i ? { ...x, ...patch } : x)) });
        const children = sideKind(b) === 'children';
        // Children's blocks print two figures, so always offer both boxes.
        const rows = children && b.collection.length < 2
          ? [...b.collection, ...['Children', 'Teens'].slice(b.collection.length).map((l) => ({ id: `${b.id}-${l}`, label: l, amount: '' }))]
          : b.collection;
        return (
          <Group key={b.id} title={b.heading || 'New part'}>
            {changing && (
              <>
                <Field label="Heading" value={b.heading} onChange={(heading) => put({ heading })} />
                <Field label="Groups, one on each line" long={4} value={b.groups.join('\n')}
                  onChange={(v) => put({ groups: v.split('\n') })} />
                <Remove what={b.heading} onClick={() => set({ sideBlocks: p.sideBlocks.filter((_, n) => n !== i) })} />
              </>
            )}
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Leader" value={b.leader} onChange={(leader) => put({ leader })} />
              <Field label="Preacher" value={b.preacher} onChange={(preacher) => put({ preacher })} />
            </div>
            <p className="text-base font-semibold text-gray-800">Last Sunday’s collection</p>
            <Money rows={rows} names={children ? ['Children', 'Teens'] : undefined}
              onChange={(collection) => put({ collection })} />
          </Group>
        );
      })}
      <div className="flex flex-wrap gap-5 border-t border-gray-200 pt-5">
        {changing && (
          <button type="button" className={link} onClick={() => set({ sideBlocks: [...p.sideBlocks, blankSideBlock()] })}>
            Add a part
          </button>
        )}
        <button type="button" className={link} onClick={() => setChanging(!changing)}>
          {changing ? 'Finished changing the groups' : 'Change the headings and groups'}
        </button>
      </div>
    </>
  );
}

function CollectStep({ p, set }: StepProps) {
  const t = p.thanksgiving;
  const c = p.collect;
  const putT = (patch: Partial<typeof t>) => set({ thanksgiving: { ...t, ...patch } });
  const putC = (patch: Partial<typeof c>) => set({ collect: { ...c, ...patch } });
  return (
    <>
      <Group title="Thanksgiving service" note="If there is none this week, leave topic, leader, preacher and scripture empty.">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Date" value={t.date} eg="FRIDAY 14TH AUGUST 2026" onChange={(date) => putT({ date })} />
          <Field label="Time" value={t.time} eg="5.30P.M." onChange={(time) => putT({ time })} />
        </div>
        <Field label="Topic" value={t.topic} eg="STEWARDSHIP" onChange={(topic) => putT({ topic })} />
        <Field label="Leader" value={t.leader} onChange={(leader) => putT({ leader })} />
        <Field label="Preacher" value={t.preacher} onChange={(preacher) => putT({ preacher })} />
        <Field label="Scripture" value={t.scripture} eg="MATTHEW 25:14 - 30" onChange={(scripture) => putT({ scripture })} />
      </Group>
      <Group title="Collect for the day" note="Copy the prayer from the prayer book.">
        <Field label="Heading" value={c.titleEn} eg="THE TENTH SUNDAY AFTER TRINITY" onChange={(titleEn) => putC({ titleEn })} />
        <Field label="Book and page" value={c.bookRefEn} eg="Our Modern Services Prayer Book pg. 263"
          onChange={(bookRefEn) => putC({ bookRefEn })} />
        <Field label="Prayer in English" long={6} value={c.textEn} onChange={(textEn) => putC({ textEn })} />
      </Group>
      <Group title="Sala ya siku">
        <Field label="Heading in Kiswahili" value={c.titleSw} eg="JUMAPILI YA KUMI BAADA YA UTATU"
          onChange={(titleSw) => putC({ titleSw })} />
        <Field label="Book and page in Kiswahili" value={c.bookRefSw} eg="Kitabu Kipya Cha Sala Ukr. Wa 592-593"
          onChange={(bookRefSw) => putC({ bookRefSw })} />
        <Field label="Prayer in Kiswahili" long={6} value={c.textSw} onChange={(textSw) => putC({ textSw })} />
      </Group>
    </>
  );
}

function NoticesStep({ p, set }: StepProps) {
  const [changing, setChanging] = useState(false);
  return (
    <>
      <Group title="This week’s notices" note="One notice in each box. The numbers are added for you.">
        {p.notices.map((n, i) => (
          <div key={n.id} className="flex items-start gap-2">
            <span className="pt-3 w-7 text-base font-bold text-gray-700">{i + 1}.</span>
            <textarea rows={4} className={input} value={n.text} aria-label={`Notice ${i + 1}`}
              onChange={(e) => set({ notices: p.notices.map((x, m) => (m === i ? { ...x, text: e.target.value } : x)) })} />
            <div className="flex flex-col">
              {i > 0 && (
                <button type="button" onClick={() => set({ notices: swap(p.notices, i, i - 1) })}
                  className="px-3 py-3 rounded-xl text-sm font-bold text-gray-700 hover:bg-gray-100 cursor-pointer whitespace-nowrap">
                  Move up
                </button>
              )}
              <Remove what={`notice ${i + 1}`} onClick={() => set({ notices: p.notices.filter((_, m) => m !== i) })} />
            </div>
          </div>
        ))}
        <button type="button" onClick={() => set({ notices: [...p.notices, { id: uid(), text: '' }] })}
          className="w-full py-4 rounded-xl border-2 border-dashed border-gray-300 text-base font-bold text-blue-800 hover:bg-blue-50 cursor-pointer">
          Add a notice
        </button>
      </Group>
      <Group title="Who signs the notices?" note="Printed at the bottom of the separate notices sheet.">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Name" value={p.signatoryName} onChange={(signatoryName) => set({ signatoryName })} />
          <Field label="Position" value={p.signatoryRole} eg="C.O.O & CHAPTER CLERK, MMC"
            onChange={(signatoryRole) => set({ signatoryRole })} />
        </div>
        {changing && (
          <Field label="Welcome printed above the notices" long={4} value={p.noticesWelcome}
            onChange={(noticesWelcome) => set({ noticesWelcome })} />
        )}
        {!changing && (
          <button type="button" className={link} onClick={() => setChanging(true)}>Change the welcome message</button>
        )}
      </Group>
    </>
  );
}

function IncomeStep({ p, set }: StepProps) {
  return (
    <Group title="Income for the week" note="Leave a box empty if there was none. It will not be printed.">
      <Field label="Heading" value={p.incomeTitle} eg="INCOME FOR THE WEEK 27TH JULY TO 2ND AUGUST’26"
        onChange={(incomeTitle) => set({ incomeTitle })} />
      <Money rows={p.income} onChange={(income) => set({ income })} />
    </Group>
  );
}

function CellStep({ p, set }: StepProps) {
  const zones = useProgrammeStore((s) => s.standing.zones);
  return (
    <>
      <Group title="This week’s fellowship">
        <Field label="Date" value={p.cellGroupDate} eg="13TH AUGUST, 2026" onChange={(cellGroupDate) => set({ cellGroupDate })} />
        <Field label="Topic" value={p.cellGroupTopic} eg="STEWARDSHIP" onChange={(cellGroupTopic) => set({ cellGroupTopic })} />
        <Field label="Scripture" value={p.cellGroupScripture} eg="MATTHEW 25:14 - 30"
          onChange={(cellGroupScripture) => set({ cellGroupScripture })} />
      </Group>
      <Group title="Host and preacher" note="Leave the boxes empty for any group you do not have names for.">
        {zones.map((z) => {
          const row = p.cellGroups.find((c) => c.zoneId === z.id);
          const put = (patch: { host?: string; preacher?: string }) => set({
            cellGroups: [
              ...p.cellGroups.filter((c) => c.zoneId !== z.id),
              { zoneId: z.id, host: row?.host ?? '', preacher: row?.preacher ?? '', ...patch },
            ],
          });
          return (
            <div key={z.id} className="grid sm:grid-cols-[11rem_1fr_1fr] sm:items-center gap-2">
              <span className="text-base font-semibold text-gray-800">
                {z.name} <span className="block text-sm font-normal text-gray-600">{z.area}</span>
              </span>
              <input className={input} value={row?.host ?? ''} placeholder="Host" aria-label={`${z.name} host`}
                onChange={(e) => put({ host: e.target.value })} />
              <input className={input} value={row?.preacher ?? ''} placeholder="Preacher" aria-label={`${z.name} preacher`}
                onChange={(e) => put({ preacher: e.target.value })} />
            </div>
          );
        })}
        <p className="text-sm text-gray-600">
          To add a cell group or change a coordinator, go to{' '}
          <Link href="/cms/programme/standing" className={link}>details that stay the same every week</Link>.
        </p>
      </Group>
    </>
  );
}

// ── Putting the steps together ───────────────────────────────────────────────

type Step = {
  key: string;
  title: string;
  panel: PanelName;
  body: (props: StepProps) => React.ReactNode;
  /** What is still empty, in the words used on the form. */
  missing: string[];
};

const gaps = (pairs: [string, string | undefined][]) => pairs.filter(([, v]) => !v?.trim()).map(([k]) => k);
const noMoney = (rows: CollectionRow[]) => (rows.some((r) => r.amount.trim()) ? [] : ['Last Sunday’s collection']);

function serviceName(s: ServiceBlock, i: number): string {
  if (isSwahili(s)) return 'Kiswahili service';
  if (/evensong/i.test(s.title)) return 'Evensong';
  const time = /\d{1,2}[.:]\d{2}/.exec(`${s.subtitle} ${s.title}`)?.[0];
  return time ? `${time} service` : s.title || `Service ${i + 1}`;
}

function stepsFor(p: Programme): Step[] {
  return [
    {
      key: 'sunday', title: 'The Sunday', panel: 'cover', body: (x) => <SundayStep {...x} />,
      missing: gaps([['Date', p.date], ['Name of the Sunday', p.sundayName],
        ['Theme in English', p.themeEn], ['Theme in Kiswahili', p.themeSw]]),
    },
    ...p.services.map((s, i): Step => ({
      key: s.id, title: serviceName(s, i),
      panel: (Object.entries(panelServices(p)).find(([, list]) => list.includes(s))?.[0] ?? 'english') as PanelName,
      body: (x) => <ServiceStep {...x} index={i} />,
      missing: [
        ...gaps([['Leader', s.leader], ...s.lines.filter((l) => needsValue(l.label)
          && !(isPsalm(l.label) && /\d/.test(l.label))).map((l): [string, string] => [l.label, l.value])]),
        ...noMoney(s.collection),
      ],
    })),
    {
      key: 'children', title: 'Children, youth, chapel', panel: 'communion', body: (x) => <SideStep {...x} />,
      missing: p.sideBlocks.flatMap((b) => gaps([['Leader', b.leader], ['Preacher', b.preacher]])
        .concat(noMoney(b.collection)).map((m) => `${m} (${b.heading})`)),
    },
    {
      key: 'collect', title: 'Thanksgiving and collect', panel: 'swahili', body: (x) => <CollectStep {...x} />,
      missing: gaps([['Prayer in English', p.collect.textEn], ['Prayer in Kiswahili', p.collect.textSw]]),
    },
    {
      key: 'notices', title: 'Notices', panel: 'notices', body: (x) => <NoticesStep {...x} />,
      missing: p.notices.some((n) => n.text.trim()) ? [] : ['Notices'],
    },
    {
      key: 'income', title: 'Income', panel: 'notices', body: (x) => <IncomeStep {...x} />,
      missing: p.income.some((r) => r.amount.trim()) ? [] : ['Income for the week'],
    },
    {
      key: 'cells', title: 'Cell groups', panel: 'week', body: (x) => <CellStep {...x} />,
      missing: gaps([['Topic', p.cellGroupTopic], ['Scripture', p.cellGroupScripture]]),
    },
  ];
}

const LAST_STEP = 'print';

function Saved() {
  const { saveState, flush } = useProgrammeStore();
  if (saveState === 'failed') {
    return (
      <div role="alert" className="fixed bottom-4 inset-x-4 lg:left-72 z-40 shadow-lg flex flex-wrap items-center gap-3 bg-red-50 border border-red-300 rounded-xl px-4 py-3">
        <p className="text-base text-red-800">
          <strong>Not saved yet.</strong> Check the internet connection. Keep this page open so nothing is lost.
        </p>
        <button onClick={() => void flush()}
          className="px-4 py-2 rounded-lg text-sm font-bold bg-red-700 text-white hover:bg-red-800 cursor-pointer">
          Try again
        </button>
      </div>
    );
  }
  return (
    <p role="status" className="text-sm font-semibold text-gray-600">
      {saveState === 'saving' ? 'Saving…' : '✓ Everything is saved'}
    </p>
  );
}

export default function ProgrammeEditor() {
  const { id } = useParams<{ id: string }>();
  const { programmes, standing, loaded, loading, error, load, edit, flush } = useProgrammeStore();
  const leaders = useLeadershipStore((s) => s.leaders);
  const paybill = useGivingStore((s) => s.givingInfo.mpesa.paybill);
  const [stepKey, setStepKey] = useState('sunday');

  useEffect(() => { if (!loaded) load(); }, [loaded, load]);

  // The step is kept in the address, so coming back from the print page or
  // refreshing returns to the same place.
  useEffect(() => {
    const read = () => setStepKey(window.location.hash.slice(1) || 'sunday');
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (useProgrammeStore.getState().saveState !== 'saved') { void flush(); e.preventDefault(); }
    };
    window.addEventListener('beforeunload', warn);
    return () => { window.removeEventListener('beforeunload', warn); void flush(); };
  }, [flush]);

  const go = useCallback((key: string) => {
    window.history.replaceState(window.history.state, '', `#${key}`);
    setStepKey(key);
    void flush();
    window.scrollTo({ top: 0 });
  }, [flush]);

  const p = useMemo(() => programmes.find((x) => x.id === id), [programmes, id]);
  const clergy = useMemo(
    () => leaders.filter((l) => !/bishop of the diocese/i.test(l.role || '')), [leaders]);
  const set: Edit = useCallback((patch) => edit(id, patch), [edit, id]);

  if (!loaded && error) return <p role="alert" className="p-8 text-base text-red-700">{error}</p>;
  if (loading || !loaded) return <p className="p-8 text-base text-gray-600">Loading…</p>;
  if (!p) {
    return (
      <div className="p-8 space-y-3">
        <p className="text-base text-gray-700">This programme is not here. It may have been deleted.</p>
        <Link href="/cms/programme" className={link}>Go to all programmes</Link>
      </div>
    );
  }

  const steps = stepsFor(p);
  const at = stepKey === LAST_STEP ? steps.length : Math.max(0, steps.findIndex((s) => s.key === stepKey));
  const step = steps[at] as Step | undefined;
  const unfinished = steps.filter((s) => s.missing.length);
  const nextTitle = at === steps.length - 1 ? 'Check and print' : steps[at + 1]?.title;

  return (
    <div className="p-4 sm:p-6 max-w-[88rem] mx-auto pb-16">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <Link href="/cms/programme" className={link}>← All programmes</Link>
          <h1 className="text-2xl font-black tracking-tight text-gray-900 mt-1">{p.sundayName || 'Sunday Programme'}</h1>
          <p className="text-base text-gray-600">{printedDate(p.date)}</p>
        </div>
        <Saved />
      </div>

      <div className="grid gap-5 grid-cols-[minmax(0,1fr)] md:grid-cols-[13rem_minmax(0,1fr)] min-[87.5rem]:grid-cols-[13rem_minmax(0,1fr)_310px] items-start">
        <nav aria-label="Steps" className="md:sticky md:top-20">
          <ol className="flex md:flex-col gap-1 overflow-x-auto">
            {[...steps, { key: LAST_STEP, title: 'Check and print', missing: null }].map((s, i) => (
              <li key={s.key} className="flex-shrink-0">
                <button onClick={() => go(s.key)} aria-current={i === at ? 'step' : undefined}
                  className={`w-full text-left px-3 py-2 rounded-xl cursor-pointer ${
                    i === at ? 'bg-blue-900 text-white' : 'text-gray-800 hover:bg-gray-200'}`}>
                  <span className="block text-sm font-bold">{i + 1}. {s.title}</span>
                  {s.missing && (
                    <span className={`block text-xs ${
                      i === at ? 'text-blue-100' : s.missing.length ? 'text-gray-600' : 'text-green-700 font-semibold'}`}>
                      {s.missing.length ? `${s.missing.length} still empty` : '✓ Done'}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <div className={`bg-white rounded-2xl border border-gray-200 p-5 sm:p-7 ${step ? '' : 'min-[87.5rem]:col-span-2'}`}>
          <h2 className="text-xl font-black text-gray-900 mb-6">
            <span className="block text-sm font-semibold text-gray-600">Step {at + 1} of {steps.length + 1}</span>
            {step?.title ?? 'Check and print'}
          </h2>

          {step ? (
            <div key={step.key} className="space-y-8">{step.body({ p, set })}</div>
          ) : (
            <div className="space-y-6">
              {unfinished.length === 0 ? (
                <p className="text-base text-green-800 bg-green-50 border border-green-200 rounded-xl px-4 py-3">
                  Everything is filled in. The programme is ready to print.
                </p>
              ) : (
                <div className="border border-amber-300 bg-amber-50 rounded-xl p-5">
                  <p className="text-base font-bold text-amber-950">These are still empty. You can print without them.</p>
                  <ul className="mt-3 space-y-3">
                    {unfinished.map((s) => (
                      <li key={s.key} className="flex items-start justify-between gap-4">
                        <span className="text-base text-amber-950"><strong>{s.title}:</strong> {s.missing.join(', ')}</span>
                        <button className={`${link} whitespace-nowrap`} onClick={() => go(s.key)}>Fill in</button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="grid sm:grid-cols-2 gap-3">
                <Link href={`/cms/programme/${p.id}/print`}
                  className="p-5 rounded-xl bg-blue-900 text-white hover:bg-blue-800">
                  <span className="block text-base font-bold">See and print the programme</span>
                  <span className="block text-sm mt-1 text-blue-100">The folded programme for the congregation, 2 sides.</span>
                </Link>
                <Link href={`/cms/programme/${p.id}/notices`}
                  className="p-5 rounded-xl bg-gray-100 text-gray-900 hover:bg-gray-200">
                  <span className="block text-base font-bold">See and print the notices</span>
                  <span className="block text-sm mt-1 text-gray-600">One A4 page, with space for the signature and stamp.</span>
                </Link>
              </div>
              <ServicesList p={p} set={set} />
            </div>
          )}

          <div className="flex justify-between gap-3 border-t border-gray-200 mt-8 pt-5">
            {at > 0 ? (
              <button onClick={() => go(steps[at - 1].key)}
                className="px-6 py-3.5 rounded-xl text-base font-bold bg-gray-100 text-gray-800 hover:bg-gray-200 cursor-pointer">
                Back
              </button>
            ) : <span />}
            {step && (
              <button onClick={() => go(steps[at + 1]?.key ?? LAST_STEP)}
                className="px-6 py-3.5 rounded-xl text-base font-bold bg-blue-900 text-white hover:bg-blue-800 cursor-pointer">
                Next: {nextTitle}
              </button>
            )}
          </div>
        </div>

        {step && (
          <aside className="hidden min-[87.5rem]:block sticky top-20">
            <p className="text-sm font-semibold text-gray-700 mb-2">How it will look on paper</p>
            <LeafletPanel panel={step.panel} programme={p} standing={standing} clergy={clergy} paybill={paybill} />
          </aside>
        )}
      </div>
    </div>
  );
}

/** Adding or dropping a whole service: rare, so it sits at the very end. */
function ServicesList({ p, set }: StepProps) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return <button className={link} onClick={() => setOpen(true)}>Is a service missing, or not happening this week?</button>;
  }
  return (
    <Group title="Services on this programme" note="Removing a service also removes everything typed for it.">
      {p.services.map((s, i) => (
        <div key={s.id} className="flex items-center justify-between gap-3">
          <span className="text-base text-gray-800">{serviceName(s, i)}</span>
          <Remove what={serviceName(s, i)} onClick={() => set({ services: p.services.filter((x) => x.id !== s.id) })} />
        </div>
      ))}
      <button className={link}
        onClick={() => set({ services: [...p.services, blankService('NEW SERVICE', '', ['HYMN', 'FIRST READING', 'SERMON', 'BENEDICTION'])] })}>
        Add a service
      </button>
    </Group>
  );
}
