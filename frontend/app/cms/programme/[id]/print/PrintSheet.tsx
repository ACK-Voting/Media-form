'use client';

import type { Programme, ProgrammeStanding } from '@/app/_data/programmeTypes';
import type { Leader } from '@/app/_data/contentTypes';
import { totalOf, printedDate } from '@/lib/programme';

/**
 * The Sunday leaflet as it is printed: Letter landscape, two sides, three
 * bordered panels per side.
 *
 * Everything here is sized in points and millimetres rather than Tailwind's
 * screen scale — this component only exists to go on paper, and rem units drift
 * with the browser's font settings.
 */

const PANEL =
  'border border-black p-[3mm] text-[7.4pt] leading-[1.28] overflow-hidden';

function Rule() {
  return <div className="border-t border-black my-[1.5mm]" />;
}

/** "HYMN            : GB. 72 (Warrington)" — label left, value after a colon. */
function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-[1mm]">
      <span className="font-bold whitespace-pre-wrap">{label}</span>
      {value && <span className="whitespace-pre-wrap">: {value}</span>}
    </div>
  );
}

function Money({
  title = "Last Sunday's Collection:",
  rows,
}: {
  title?: string;
  rows: { id: string; label: string; amount: string }[];
}) {
  if (!rows?.length) return null;
  return (
    <div className="mt-[1.5mm]">
      <p className="font-bold underline">{title}</p>
      {rows.map((r) => (
        <div key={r.id} className="flex justify-between">
          <span>{r.label}:</span>
          <span>{r.amount}</span>
        </div>
      ))}
      {/* Computed, never typed — the Word original printed a total that was
          480 out on this very block. */}
      <div className="flex justify-between font-bold border-t border-black mt-[0.5mm] pt-[0.5mm]">
        <span>TOTAL (KSHS)</span>
        <span className="underline">{totalOf(rows)}</span>
      </div>
    </div>
  );
}

export default function PrintSheet({
  programme: p,
  standing: s,
  clergy,
  paybill,
}: {
  programme: Programme;
  standing: ProgrammeStanding;
  clergy: Leader[];
  paybill: string;
}) {
  const service = (i: number) => p.services?.[i];
  const side = (i: number) => p.sideBlocks?.[i];

  const ServicePanel = ({ i }: { i: number }) => {
    const sv = service(i);
    if (!sv) return null;
    return (
      <div className="mb-[2mm]">
        <p className="text-center font-bold underline">{sv.title}</p>
        {sv.subtitle && <p className="text-center font-bold underline">{sv.subtitle}</p>}
        {sv.leader && <p className="text-center font-bold underline">LEADER: {sv.leader}</p>}
        {sv.celebrant && <p className="text-center font-bold underline">CELEBRANT: {sv.celebrant}</p>}
        <div className="mt-[1mm]">
          {sv.lines?.map((l) => <Line key={l.id} label={l.label} value={l.value} />)}
        </div>
        {sv.theme && <p className="italic font-bold mt-[1mm]">Theme: {sv.theme}</p>}
        <Money rows={sv.collection} />
      </div>
    );
  };

  const SidePanel = ({ i }: { i: number }) => {
    const b = side(i);
    if (!b) return null;
    return (
      <div className="mt-[1.5mm]">
        <Rule />
        <p className="font-bold underline">{b.heading}</p>
        {b.groups?.filter(Boolean).map((g, n) => <p key={n}>~ {g}</p>)}
        {b.leader && <Line label="LEADER" value={b.leader} />}
        {b.preacher && <Line label="PREACHER" value={b.preacher} />}
        <Money rows={b.collection} />
      </div>
    );
  };

  return (
    <div className="programme-sheet text-black bg-white">
      {/* ── Side one ─────────────────────────────────────────────────── */}
      <section className="sheet-page grid grid-cols-3 gap-[3mm]">
        <div className={PANEL}>
          <ServicePanel i={0} />
          <SidePanel i={0} />
          <SidePanel i={1} />
          <SidePanel i={2} />
          <SidePanel i={3} />
        </div>

        <div className={PANEL}>
          <ServicePanel i={1} />
          {p.thanksgiving?.date && (
            <>
              <Rule />
              <p className="text-center font-bold underline">THANKSGIVING SERVICE</p>
              <p className="text-center font-bold">
                DATE: {p.thanksgiving.date} TIME: {p.thanksgiving.time}
              </p>
              <p className="text-center font-bold">TOPIC: ‘{p.thanksgiving.topic}’</p>
              <p className="text-center font-bold">LEADER: {p.thanksgiving.leader}</p>
              <p className="text-center font-bold">PREACHER: {p.thanksgiving.preacher}</p>
              <p className="text-center font-bold">SCRIPTURE: {p.thanksgiving.scripture}</p>
            </>
          )}
          {(p.collect?.textEn || p.collect?.textSw) && (
            <>
              <Rule />
              <p className="text-center font-bold underline">COLLECT FOR THE DAY / SALA YA SIKU</p>
              <p className="text-center font-bold underline mt-[1mm]">{p.collect.titleEn}</p>
              {p.collect.bookRefEn && <p className="text-center font-bold">({p.collect.bookRefEn})</p>}
              <p className="mt-[1mm] text-justify">{p.collect.textEn}</p>
              <p className="text-center font-bold underline mt-[1.5mm]">{p.collect.titleSw}</p>
              {p.collect.bookRefSw && <p className="text-center font-bold">({p.collect.bookRefSw})</p>}
              <p className="mt-[1mm] text-justify">{p.collect.textSw}</p>
            </>
          )}
        </div>

        <div className={PANEL}>
          <ServicePanel i={2} />
          <Rule />
          <ServicePanel i={3} />
        </div>
      </section>

      {/* ── Side two ─────────────────────────────────────────────────── */}
      <section className="sheet-page grid grid-cols-3 gap-[3mm]">
        <div className={PANEL}>
          <p className="text-center font-bold underline">NOTICES:</p>
          <p className="font-bold mt-[1mm] text-justify">{p.noticesWelcome}</p>
          <ol className="list-decimal pl-[4mm] mt-[1mm] space-y-[1mm]">
            {p.notices?.map((n) => (
              <li key={n.id} className="text-justify whitespace-pre-wrap">{n.text}</li>
            ))}
          </ol>

          {p.income?.length > 0 && (
            <div className="mt-[2mm]">
              <p className="text-center font-bold">{p.incomeTitle}</p>
              <table className="w-full border-collapse mt-[1mm]">
                <thead>
                  <tr>
                    <th className="border border-black text-left px-[1mm] font-bold">INCOME</th>
                    <th className="border border-black text-right px-[1mm] font-bold">AMOUNT</th>
                  </tr>
                </thead>
                <tbody>
                  {p.income.map((r) => (
                    <tr key={r.id}>
                      <td className="border border-black px-[1mm]">{r.label}</td>
                      <td className="border border-black px-[1mm] text-right">{r.amount}</td>
                    </tr>
                  ))}
                  <tr>
                    <td className="border border-black px-[1mm] font-bold">TOTAL (KSHS)</td>
                    <td className="border border-black px-[1mm] text-right font-bold underline">
                      {totalOf(p.income)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className={PANEL}>
          <p className="font-bold underline">WEEKS’ SCHEDULE OF CATHEDRAL ACTIVITIES.</p>
          {s.schedule?.map((d) => (
            <div key={d.id} className="mt-[1mm]">
              {d.items?.map((it, n) => (
                <div key={it.id} className="flex justify-between gap-[1mm]">
                  <span className={it.emphasis ? 'italic font-bold' : ''}>
                    {n === 0 && <span className="font-bold not-italic">{d.day}: </span>}
                    {it.activity}
                  </span>
                  <span className={`whitespace-nowrap ${it.emphasis ? 'italic font-bold' : ''}`}>
                    {it.time}
                  </span>
                </div>
              ))}
            </div>
          ))}

          {s.zones?.length > 0 && (
            <div className="mt-[2mm]">
              <Rule />
              <p className="text-center font-bold underline">
                CELL GROUPS’ FELLOWSHIP- DATE: {p.cellGroupDate}
              </p>
              <p className="text-center font-bold">TOPIC: ‘{p.cellGroupTopic}’</p>
              <p className="text-center font-bold">SCRIPTURE: {p.cellGroupScripture}</p>
              <table className="w-full border-collapse mt-[1mm] text-[6.4pt]">
                <thead>
                  <tr>
                    <th className="border border-black px-[0.8mm] text-left">ZONE:</th>
                    <th className="border border-black px-[0.8mm] text-left">HOST &amp; PREACHER</th>
                    <th className="border border-black px-[0.8mm] text-left">COORDINATOR’S /MOBILE NO.</th>
                  </tr>
                </thead>
                <tbody>
                  {s.zones.map((z) => {
                    const wk = p.cellGroups?.find((c) => c.zoneId === z.id);
                    return (
                      <tr key={z.id}>
                        <td className="border border-black px-[0.8mm] align-top">
                          <span className="font-bold">{z.name}</span>
                          {z.area && <div>({z.area})</div>}
                        </td>
                        <td className="border border-black px-[0.8mm] align-top">
                          <div>H: {wk?.host ?? ''}</div>
                          <div>P: {wk?.preacher ?? ''}</div>
                        </td>
                        <td className="border border-black px-[0.8mm] align-top text-right">
                          <div>{z.coordinator}</div>
                          <div>{z.phone}</div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className={`${PANEL} text-center`}>
          <p className="font-bold text-[10pt]">ACK MOMBASA MEMORIAL CATHEDRAL</p>
          {s.poBox && <p className="font-bold">{s.poBox}</p>}
          {s.mobile && <p className="font-bold">Mobile: {s.mobile}</p>}
          {paybill && <p className="font-bold">Lipa na M-Pesa - Pay Bill No: {paybill}</p>}
          {s.email && <p className="font-bold underline break-all">Email: {s.email}</p>}
          {s.website && <p>{s.website}</p>}

          {s.vision && (
            <>
              <p className="font-bold underline mt-[1.5mm]">{s.visionTitle}</p>
              <p>{s.vision}</p>
              {s.visionRef && <p className="italic">{s.visionRef}</p>}
            </>
          )}
          {s.mission && (
            <>
              <p className="font-bold underline mt-[1.5mm]">{s.missionTitle}</p>
              <p>{s.mission}</p>
            </>
          )}
          {s.themeOfYear && (
            <>
              <p className="font-bold underline mt-[1.5mm]">{s.themeOfYearTitle}</p>
              <p className="font-bold">‘{s.themeOfYear}’ {s.themeOfYearRef && <em>[{s.themeOfYearRef}]</em>}</p>
            </>
          )}

          <p className="font-bold text-[13pt] mt-[2mm] leading-tight">{p.sundayName}</p>
          {p.sundayAlt && <p className="font-bold text-[9pt]">({p.sundayAlt})</p>}
          <p className="font-bold underline mt-[1mm]">{printedDate(p.date)}</p>

          {clergy.length > 0 && (
            <div className="mt-[1.5mm]">
              <p className="font-bold underline">CATHEDRAL CLERGY:</p>
              {clergy.map((c) => (
                <div key={c.id} className="mt-[1mm]">
                  <p className="font-bold underline">{c.role}</p>
                  <p>{c.name}</p>
                  {c.phone && <p>{c.phone}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
