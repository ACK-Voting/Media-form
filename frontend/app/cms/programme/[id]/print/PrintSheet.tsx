'use client';

import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type {
  CollectionRow, Officer, Programme, ProgrammeStanding, ServiceBlock, SideBlock,
} from '@/app/_data/programmeTypes';
import type { Leader } from '@/app/_data/contentTypes';
import {
  isPsalm, isSermon, isSwahili, panelServices, printedDate, printedRows, sideKind, themeOf, totalOf,
} from '@/lib/programme';

/**
 * The Sunday leaflet as it is printed: Letter landscape, two sides, three
 * bordered panels per side.
 *
 * It reproduces the Cathedral's Word leaflet. Panel positions, type sizes and
 * column offsets were measured from that document, in points from the top left
 * of the page, so please check against a printed copy before adjusting them.
 *
 * Fonts: Cambria, Times New Roman, Baskerville Old Face and Algerian, as in
 * Word. Where Office is not installed the free stand-ins in
 * public/fonts/programme are used; Caladea has the same letter widths as
 * Cambria, so lines still break in the same places.
 */

const CSS = `
@font-face { font-family: 'Leaflet Serif'; src: local('Cambria'), url('/fonts/programme/Caladea-Regular.ttf'); }
@font-face { font-family: 'Leaflet Serif'; font-weight: 700; src: local('Cambria Bold'), local('Cambria-Bold'), url('/fonts/programme/Caladea-Bold.ttf'); }
@font-face { font-family: 'Leaflet Serif'; font-style: italic; src: local('Cambria Italic'), local('Cambria-Italic'), url('/fonts/programme/Caladea-Italic.ttf'); }
@font-face { font-family: 'Leaflet Serif'; font-weight: 700; font-style: italic; src: local('Cambria Bold Italic'), local('Cambria-BoldItalic'), url('/fonts/programme/Caladea-BoldItalic.ttf'); }
@font-face { font-family: 'Leaflet Motto'; font-weight: 400; src: local('Baskerville Old Face'), local('BaskOldFace'); }
@font-face { font-family: 'Leaflet Motto Stand-in'; font-weight: 400; size-adjust: 96%; src: url('/fonts/programme/Baskervville.ttf'); }
@font-face { font-family: 'Leaflet Title'; font-weight: 400; src: local('Algerian'), url('/fonts/programme/Risque-Regular.ttf'); }

.lf-page { position: relative; width: 792pt; height: 611pt; overflow: hidden; }
.lf-panel {
  box-sizing: border-box; border: 3pt solid #000; overflow: hidden; background: #fff; color: #000;
  font: 700 8pt/10.75pt 'Leaflet Serif', Cambria, serif; text-align: left;
}
.lf-panel p { margin: 0; }
.lf-panel sup { font-size: 62%; line-height: 0; vertical-align: baseline; position: relative; top: -0.42em; }
.lf-in { padding: 3pt 7pt 0; }
.lf-c { text-align: center; }
.lf-u { text-decoration: underline; text-underline-offset: 1pt; text-decoration-skip-ink: none; }
.lf-uu { text-decoration: underline double; text-underline-offset: 1pt; text-decoration-skip-ink: none; }
.lf-up { text-transform: uppercase; }
.lf-i { font-style: italic; }
.lf-n { font-weight: 400; }
.lf-9 { font-size: 9pt; line-height: 10.55pt; }
.lf-tnr { font-family: 'Times New Roman', Times, 'Liberation Serif', serif; }
.lf-j { text-align: justify; }
.lf-head { line-height: 9.4pt; }
.lf-row { display: flex; }
.lf-row > :first-child { flex: none; padding-right: 3pt; }
.lf-row > :last-child { flex: 1; min-width: 0; padding-left: 8pt; text-indent: -8pt; }
.lf-money { font-size: 7.5pt; line-height: 8.85pt; }
.lf-money > div, .lf-pair { display: flex; justify-content: space-between; }
.lf-rule { border: 0; border-top: .6pt solid #000; margin: 0; }
.lf-table { width: 100%; border-collapse: collapse; }
.lf-table td, .lf-table th { border: .5pt solid #000; font-weight: 700; vertical-align: top; }
`;

export function LeafletStyles() {
  return <style dangerouslySetInnerHTML={{ __html: CSS }} />;
}

/** Below this the type is small enough to be hard to read on paper. */
export const SMALLEST = 0.8;

/**
 * A bordered panel that shrinks its text just enough to fit.
 *
 * Word let long weeks run off the bottom of the box. Nothing is cut off here;
 * `onFit` reports the scale used so the page can warn when it gets too small.
 */
function Panel({ width, height, left, top, pad, name, onFit, children }: {
  width: number; height: number; left?: number; top?: number; pad?: string; name: string;
  onFit?: (panel: string, scale: number) => void;
  children: React.ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [fontsReady, setFontsReady] = useState(false);

  useEffect(() => { document.fonts?.ready.then(() => setFontsReady(true)); }, []);

  useLayoutEffect(() => {
    const b = box.current, el = inner.current;
    if (!b || !el) return;
    const fits = (k: number) => {
      el.style.setProperty('zoom', String(k));
      return el.getBoundingClientRect().height <= b.clientHeight - 2;
    };
    let k = 1;
    if (!fits(1)) {
      let lo = 0.4, hi = 1;
      for (let i = 0; i < 8; i++) {
        const mid = (lo + hi) / 2;
        if (fits(mid)) lo = mid; else hi = mid;
      }
      k = lo;
      fits(k);
    }
    onFit?.(name, k);
  }, [children, fontsReady, name, onFit]);

  return (
    <div ref={box} className="lf-panel" data-panel={name}
      style={{
        width: `${width}pt`, height: `${height}pt`,
        ...(left === undefined ? {} : { position: 'absolute', left: `${left}pt`, top: `${top}pt` }),
      }}>
      <div ref={inner} className="lf-in" style={pad ? { padding: pad } : undefined}>{children}</div>
    </div>
  );
}

/** Curly apostrophes and raised ordinals ("9TH"), as Word sets them. */
function T({ children }: { children?: string }) {
  const parts = (children ?? '').replace(/'/g, '’').split(/(\d+(?:st|nd|rd|th)\b)/i);
  return (
    <>
      {parts.map((s, i) => i % 2
        ? <Fragment key={i}>{s.slice(0, -2)}<sup>{s.slice(-2)}</sup></Fragment>
        : <Fragment key={i}>{s}</Fragment>)}
    </>
  );
}

/** Wraps in single quotes, first dropping any that were typed. */
const quoted = (s: string) => `‘${s.trim().replace(/^[‘'"“]+|[’'"”]+$/g, '')}’`;

const Gap = ({ h }: { h: number }) => <div style={{ height: `${h}pt` }} />;

/** "HYMN      : GB. 72 (Warrington)", with the tune in italics. */
function Line({ label, value, col, pitch, upper }: {
  label: string; value: string; col: number; pitch: number; upper?: boolean;
}) {
  const text = value.trim();
  const style = { minHeight: `${pitch}pt` };
  if (!text) return <p style={style}><T>{label}</T></p>;
  if (isPsalm(label)) return <p style={style}><T>{`${label} ${text}`}</T></p>;
  const tune = /^(.*?)(\([^()]*\))$/.exec(text);
  return (
    <div className="lf-row" style={style}>
      <span style={{ minWidth: `${col}pt` }}><T>{label.replace(/\s*:$/, '')}</T></span>
      <span className={upper ? 'lf-up' : undefined}>
        :&nbsp; <T>{tune ? tune[1] : text}</T>{tune && <i><T>{tune[2]}</T></i>}
      </span>
    </div>
  );
}

function Collection({ rows, width, title = true, total = 'TOTAL (KSHS)' }: {
  rows: CollectionRow[]; width: number; title?: boolean; total?: string;
}) {
  const shown = printedRows(rows);
  if (!shown.length) return null;
  return (
    <>
      {title && <p className="lf-9 lf-u">Last Sunday’s Collection:</p>}
      <div className="lf-money" style={{ width: `${width}pt` }}>
        {shown.map((r, i) => (
          <div key={r.id}>
            <span><T>{r.label}</T>:</span>
            <span className={i === shown.length - 1 ? 'lf-u' : undefined}>{r.amount}</span>
          </div>
        ))}
        {/* Computed, never typed: the Word leaflet's 7 o'clock total was wrong. */}
        <div><span>{total}</span><span className="lf-uu">{totalOf(rows)}</span></div>
      </div>
    </>
  );
}

function Service({ p, s, col, amounts, pitch = 10.75 }: {
  p: Programme; s: ServiceBlock; col: number; amounts: number; pitch?: number;
}) {
  const sw = isSwahili(s);
  const theme = themeOf(p, s);
  const plainTitle = !!s.subtitle || /evensong/i.test(s.title);
  return (
    <>
      <div className="lf-c lf-head">
        <p><span className={plainTitle ? undefined : 'lf-u'}><T>{s.title}</T></span></p>
        {s.subtitle && <p><span className="lf-u"><T>{s.subtitle}</T></span></p>}
        <p><span className="lf-u">{sw ? 'KIONGOZI' : 'LEADER'}: <span className="lf-up"><T>{s.leader}</T></span></span></p>
        {s.celebrant && <p><span className="lf-u">CELEBRANT: <span className="lf-up"><T>{s.celebrant}</T></span></span></p>}
      </div>
      <Gap h={sw || s.celebrant ? 1.5 : 4.5} />
      <div style={{ lineHeight: `${pitch}pt` }}>
        {s.lines.map((l) => (
          <Line key={l.id} label={l.label} value={l.value} col={col} pitch={pitch} upper={isSermon(l.label)} />
        ))}
      </div>
      {theme && (
        <p className="lf-i lf-head" style={{ margin: `${sw ? 1.5 : 4.5}pt -6pt 0 0`, letterSpacing: '-.12pt' }}>
          <span className={sw ? undefined : 'lf-9'}>{sw ? 'Mandhari' : 'Theme:'} </span>
          <span className="lf-up"><T>{quoted(theme)}</T></span>
        </p>
      )}
      <Gap h={3} />
      <Collection rows={s.collection} width={amounts} />
    </>
  );
}

const LAST = 'Last Sunday’s Collection:';
const kshs = (r?: CollectionRow) => (r?.amount?.trim() ? `Kshs. ${r.amount.trim()}` : 'Kshs.');

function Side({ b }: { b: SideBlock }) {
  const kind = sideKind(b);

  if (kind === 'children') {
    const [, time, title] = /^(.*?[AP]\.?M\.?)\s*:?\s*(.*)$/i.exec(b.heading) ?? ['', '', b.heading];
    const groups = b.groups.filter((g) => g.trim());
    const teens = groups.findIndex((g) => /^\W*teens\W*$/i.test(g));
    const young = groups.filter((_, i) => i !== teens);
    return (
      <div className="lf-money">
        <p>
          <span className="lf-u">{time}{time && ':'}</span>
          <span className="lf-u" style={{ marginLeft: time ? '80pt' : 0 }}><T>{title}</T></span>
        </p>
        {young.map((g, i) => (
          <div key={i} className="lf-pair">
            <span>~ <T>{g}</T></span>
            <span>{i === 0 ? LAST : i === 1 ? kshs(b.collection[0]) : ''}</span>
          </div>
        ))}
        {young.length === 1 && <p style={{ textAlign: 'right' }}>{kshs(b.collection[0])}</p>}
        <Gap h={2.5} />
        {teens >= 0 && <p className="lf-9">~ <span className="lf-u">{groups[teens]}</span></p>}
        <div className="lf-pair">
          <span>LEADER: <span className="lf-up"><T>{b.leader}</T></span></span>
          <span className="lf-u">{teens >= 0 ? LAST : ''}</span>
        </div>
        <div className="lf-pair">
          <span>PREACHER: <span className="lf-up"><T>{b.preacher}</T></span></span>
          <span>{teens >= 0 ? kshs(b.collection[1]) : ''}</span>
        </div>
        {b.collection.slice(2).filter((r) => r.amount.trim()).map((r) => (
          <div key={r.id} className="lf-pair"><span><T>{r.label}</T></span><span>{kshs(r)}</span></div>
        ))}
      </div>
    );
  }

  if (kind === 'chapel') {
    const rows = printedRows(b.collection);
    const right = [
      ...rows.map((r, i) => ({ label: `${r.label}:`, amount: r.amount, cls: i === rows.length - 1 ? 'lf-u' : '' })),
      { label: 'Total:', amount: totalOf(b.collection), cls: 'lf-uu' },
    ];
    const left = [`LEADER:  ${b.leader}`, `PREACHER:  ${b.preacher}`];
    return (
      <div className="lf-money">
        <div className="lf-pair"><span className="lf-u"><T>{b.heading}</T></span><span className="lf-u">{LAST}</span></div>
        {right.map((r, i) => (
          <div key={i} className="lf-pair">
            <span className="lf-up"><T>{left[i] ?? ''}</T></span>
            <span>{r.label} <span className={r.cls}>{r.amount}</span></span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <>
      <p className="lf-money">~<span className="lf-u"><T>{b.heading}</T></span></p>
      {b.groups.filter((g) => g.trim()).map((g, i) => <p key={i} className="lf-money">~ <T>{g}</T></p>)}
      <Line label="LEADER" value={b.leader} col={70} pitch={10.4} upper />
      <Line label="PREACHER" value={b.preacher} col={70} pitch={10.4} upper />
      <p className="lf-money lf-u" style={{ marginTop: '1.5pt' }}>{LAST}</p>
      <Collection rows={b.collection} width={86} title={false} total="Total (KShs.)" />
    </>
  );
}

export type LeafletProps = {
  programme: Programme;
  standing: ProgrammeStanding;
  clergy: Leader[];
  paybill: string;
  onFit?: (panel: string, scale: number) => void;
};

type Place = { left?: number; top?: number };
type PanelProps = LeafletProps & Place;

/** Side one, left: Holy Communion, the children, the youth and the chapel. */
function CommunionPanel({ programme: p, onFit, left, top }: PanelProps) {
  return (
    <Panel name="first service" width={227.25} height={546.5} {...{ left, top, onFit }}>
      {panelServices(p).communion.map((s) => <Service key={s.id} p={p} s={s} col={83} amounts={139} />)}
      {p.sideBlocks.map((b) => (
        <Fragment key={b.id}>
          <hr className="lf-rule" style={{ margin: '3pt 0 1.5pt' }} />
          <Side b={b} />
        </Fragment>
      ))}
    </Panel>
  );
}

/** Side one, middle: the Kiswahili service, thanksgiving and the collect. */
function SwahiliPanel({ programme: p, onFit, left, top }: PanelProps) {
  const t = p.thanksgiving;
  const c = p.collect;
  const the = (x: string) => (x && !/^the\b/i.test(x) ? `THE ${x}` : x);
  return (
    <Panel name="Kiswahili service" width={234} height={545.25} {...{ left, top, onFit }}>
      {panelServices(p).swahili.map((s) => <Service key={s.id} p={p} s={s} col={83} amounts={135} />)}
      {(t.topic || t.leader || t.preacher || t.scripture) && (
        <>
          <hr className="lf-rule" style={{ margin: '3.5pt 14pt 1pt 0', borderTop: '1.4pt double #000' }} />
          <div className="lf-c" style={{ lineHeight: '10pt' }}>
            <p><span className="lf-u">THANKSGIVING SERVICE</span></p>
            <p>DATE:&nbsp; <T>{t.date.toUpperCase()}</T> TIME: <T>{t.time}</T></p>
            <p className="lf-up">TOPIC: <T>{quoted(t.topic)}</T></p>
            <p className="lf-up">LEADER: <T>{t.leader}</T></p>
            <p className="lf-up">PREACHER: <T>{t.preacher}</T></p>
            <p className="lf-up">SCRIPTURE:&nbsp; <T>{t.scripture}</T></p>
          </div>
        </>
      )}
      {(c.textEn || c.textSw) && (
        <>
          <hr className="lf-rule" style={{ margin: '8pt 14pt 1pt' }} />
          <div className="lf-c lf-9" style={{ color: '#262626' }}>
            <p><span className="lf-u">COLLECT FOR THE DAY / SALA YA SIKU</span></p>
            <Gap h={6} />
            <p className="lf-tnr lf-up"><T>{the(c.titleEn || p.sundayName)}</T></p>
            {p.sundayAlt && <p><span className="lf-u lf-up"><T>{the(p.sundayAlt)}</T></span></p>}
            {c.bookRefEn && <p><span className="lf-u">(<T>{c.bookRefEn}</T>)</span></p>}
          </div>
          <Gap h={5.5} />
          <p className="lf-tnr lf-n lf-j lf-9" style={{ color: '#262626', whiteSpace: 'pre-line' }}><T>{c.textEn}</T></p>
          <Gap h={5} />
          <div className="lf-c lf-9">
            <p className="lf-tnr lf-up"><T>{c.titleSw || p.sundayNameSw}</T></p>
            {p.sundayAltSw && <p><span className="lf-u lf-up"><T>{p.sundayAltSw}</T></span></p>}
            {c.bookRefSw && <p><span className="lf-u">(<T>{c.bookRefSw}</T>)</span></p>}
          </div>
          <Gap h={5} />
          <p className="lf-n lf-j lf-9" style={{ color: '#404040', whiteSpace: 'pre-line' }}><T>{c.textSw}</T></p>
        </>
      )}
    </Panel>
  );
}

/** Side one, right: the 11 o'clock and Evensong, then any extra service. */
function EnglishPanel({ programme: p, onFit, left, top }: PanelProps) {
  return (
    <Panel name="11 o’clock and Evensong" width={228} height={544.75} {...{ left, top, onFit }}>
      {panelServices(p).english.map((s, i) => (
        <Fragment key={s.id}>
          {i > 0 && <hr className="lf-rule" style={{ margin: '3pt 34pt 4pt 0' }} />}
          <Service p={p} s={s} col={i ? 84 : 73} amounts={117.5} pitch={i ? 12.7 : 10.75} />
        </Fragment>
      ))}
      <hr className="lf-rule" style={{ margin: '8pt 29pt 0 0' }} />
    </Panel>
  );
}

/** Side two, left: the notices and the week's income. */
function NoticesPanel({ programme: p, onFit, left, top }: PanelProps) {
  const income = printedRows(p.income);
  const notices = p.notices.filter((n) => n.text.trim());
  return (
    <Panel name="notices" width={225.75} height={548.4} pad="3pt 7pt 0" {...{ left, top, onFit }}>
      <p className="lf-c">NOTICES:</p>
      <p className="lf-tnr lf-j" style={{ lineHeight: '9pt' }}><T>{p.noticesWelcome}</T></p>
      <div className="lf-tnr lf-n" style={{ fontSize: '7.5pt', lineHeight: '8.67pt' }}>
        {notices.map((n, i) => (
          <div key={n.id} style={{ display: 'flex' }}>
            <span style={{ flex: 'none', width: '36pt', paddingLeft: '18pt' }}>{i + 1}.</span>
            <p className="lf-j" style={{ flex: 1, minWidth: 0, whiteSpace: 'pre-line' }}><T>{n.text}</T></p>
          </div>
        ))}
      </div>
      {income.length > 0 && (
        <>
          <hr className="lf-rule" style={{ margin: '8pt 0 13pt 9pt', borderColor: '#666' }} />
          <p className="lf-c"><T>{p.incomeTitle.toUpperCase()}</T></p>
          <Gap h={2} />
          <table className="lf-table lf-head" style={{ width: '203pt', marginLeft: '9pt' }}>
            <tbody>
              {[{ id: 'h', label: 'INCOME', amount: 'AMOUNT' }, ...income].map((r, i) => (
                <tr key={r.id}>
                  <td style={{ width: '130.6pt', paddingLeft: '5.4pt' }}><T>{r.label}</T></td>
                  <td style={{ textAlign: 'right', paddingRight: '5.4pt' }}>
                    <span className={i === income.length ? 'lf-u' : undefined}>{r.amount}</span>
                  </td>
                </tr>
              ))}
              <tr>
                <td style={{ paddingLeft: '5.4pt' }}>TOTAL (KSHS)</td>
                <td style={{ textAlign: 'right', paddingRight: '5.4pt' }}><span className="lf-uu">{totalOf(p.income)}</span></td>
              </tr>
            </tbody>
          </table>
        </>
      )}
    </Panel>
  );
}

/** Side two, middle: the week's activities and the cell groups. */
function WeekPanel({ programme: p, standing: s, onFit, left, top }: PanelProps) {
  return (
    <Panel name="activities and cell groups" width={239.4} height={547.3} pad="6pt 0 0 7pt" {...{ left, top, onFit }}>
      <p className="lf-n lf-9"><span className="lf-u">WEEKS’ SCHEDULE OF CATHEDRAL ACTIVITIES.</span></p>
      <Gap h={2} />
      <div className="lf-n" style={{ fontSize: '7.5pt', lineHeight: '8.85pt' }}>
        {s.schedule.map((d) => {
          // A line of its own, "Monday – Friday: Daily Office Service".
          const single = d.items.length === 1;
          return (
            <div key={d.id} style={{ marginBottom: '2.7pt' }}>
              {d.items.map((it, i) => (
                <div key={it.id} style={{ display: 'flex' }}>
                  <span style={{ width: '144pt', flex: 'none', paddingLeft: i ? '17pt' : 0 }}>
                    {i === 0 && <b>{d.day}:&nbsp; </b>}
                    <span style={it.emphasis ? { fontWeight: 700, fontStyle: single ? 'normal' : 'italic' } : undefined}>
                      <T>{it.activity}</T>
                    </span>
                  </span>
                  <span style={it.emphasis ? { fontWeight: 700, fontStyle: single ? 'normal' : 'italic' } : undefined}>
                    {it.time}
                  </span>
                </div>
              ))}
            </div>
          );
        })}
      </div>
      {s.zones.length > 0 && (
        <>
          <hr className="lf-rule" style={{ margin: '6pt 38pt 2pt 2pt', borderTopWidth: '1.4pt' }} />
          <div className="lf-c lf-head" style={{ paddingRight: '10pt' }}>
            <p><span className="lf-u">CELL GROUPS’ FELLOWSHIP- DATE: <T>{p.cellGroupDate.toUpperCase()}</T></span></p>
            <p className="lf-up">TOPIC: <T>{quoted(p.cellGroupTopic)}</T></p>
            <p className="lf-up">SCRIPTURE: <T>{p.cellGroupScripture}</T></p>
          </div>
          <table className="lf-table lf-tnr" style={{ width: '220.6pt', marginLeft: '5.3pt', fontSize: '6pt', lineHeight: '6.95pt' }}>
            <tbody>
              <tr>
                <td style={{ width: '85.6pt', paddingLeft: '5.4pt' }}>ZONE:</td>
                <td style={{ width: '72pt', paddingLeft: '5.4pt' }}>HOST &amp; PREACHER</td>
                <td style={{ textAlign: 'right', paddingRight: '5pt' }}>COORDINATOR’S /MOBILE NO.</td>
              </tr>
              {s.zones.map((z) => {
                const wk = p.cellGroups.find((c) => c.zoneId === z.id);
                return (
                  <tr key={z.id}>
                    <td style={{ paddingLeft: '5.4pt' }}><T>{z.name}</T><br />{z.area && `(${z.area})`}</td>
                    <td style={{ paddingLeft: '5.4pt' }}>H: <T>{wk?.host}</T><br />P: <T>{wk?.preacher}</T></td>
                    <td style={{ textAlign: 'right', paddingRight: '5pt' }}><T>{z.coordinator}</T><br />{z.phone}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      )}
    </Panel>
  );
}

/** Side two, right: the front cover. */
function CoverPanel({ programme: p, standing: s, clergy, paybill, onFit, left, top }: PanelProps) {
  const wardens = clergy.filter((c) => /warden/i.test(c.role));
  const ministers = clergy.filter((c) => !/warden/i.test(c.role));
  const officers: Officer[] = [
    ...wardens.map((c) => ({ id: c.id, role: c.role, name: c.name, phone: c.phone ?? '' })),
    ...(s.officers ?? []),
  ];
  const paired = officers.slice(0, officers.length - (officers.length % 2));
  const alone = officers.slice(paired.length);
  const pay = /^\d{6}$/.test(paybill) ? paybill.replace(/(\d\d)(?=\d)/g, '$1 ') : paybill;
  const label = (x: string) => `${x.replace(/:\s*$/, '')}:`;
  const motto = { fontFamily: "'Leaflet Motto', 'Leaflet Motto Stand-in', serif", WebkitTextStroke: '.26pt #000', fontWeight: 400,
    fontVariantNumeric: 'lining-nums' };

  return (
    <Panel name="front cover" width={228.1} height={549.15} pad="2.5pt 5pt 0" {...{ left, top, onFit }}>
      <div className="lf-c">
        <p style={{ fontSize: '11pt', lineHeight: '12.9pt', color: '#262626', whiteSpace: 'nowrap' }}>ACK MOMBASA MEMORIAL CATHEDRAL</p>
        {s.poBox && <p className="lf-head">{s.poBox}</p>}
        <div className="lf-tnr" style={{ lineHeight: '9.1pt' }}>
          {s.mobile && <p>Mobile: {s.mobile}</p>}
          {pay && <p>Lipa na M-Pesa - Pay Bill No: {pay}</p>}
        </div>
        {s.email && (
          <p className="lf-9" style={{ color: '#262626', whiteSpace: 'nowrap' }}>
            Email: <span className="lf-tnr lf-n lf-u" style={{ color: '#0563c1' }}>{s.email}</span>
          </p>
        )}
        {s.website && <p className="lf-9" style={{ color: '#262626' }}>Web-site: {s.website}</p>}

        <div style={{ ...motto, fontSize: '9pt', lineHeight: '10.3pt' }}>
          {s.vision && (
            <>
              <Gap h={4.5} />
              <p><span className="lf-u">{label(s.visionTitle)}</span></p>
              <p><T>{s.vision}</T></p>
              {s.visionRef && <p className="lf-i">{s.visionRef}</p>}
            </>
          )}
          {s.mission && (
            <>
              <Gap h={5.5} />
              <p><span className="lf-u">{label(s.missionTitle)}</span></p>
              <p><T>{s.mission}</T></p>
            </>
          )}
        </div>
        {s.themeOfYear && (
          <div style={{ ...motto, fontSize: '8pt', lineHeight: '9.1pt' }}>
            <Gap h={5} />
            <p><span className="lf-u">{label(s.themeOfYearTitle)}</span></p>
            <p><T>{quoted(s.themeOfYear)}</T> {s.themeOfYearRef && <i>[{s.themeOfYearRef}]</i>}</p>
          </div>
        )}

        <Gap h={7} />
        <div style={{ fontFamily: "'Leaflet Title', Algerian, serif", fontWeight: 400, WebkitTextStroke: '.35pt #000' }}>
          <p className="lf-up" style={{ fontSize: '15pt', lineHeight: '18pt' }}><T>{p.sundayName}</T></p>
          {p.sundayAlt && <p className="lf-up" style={{ fontSize: '10pt', lineHeight: '14pt' }}>(<T>{p.sundayAlt}</T>)</p>}
        </div>
        <Gap h={4} />
        <p style={{ fontSize: '10pt', lineHeight: '12pt' }}><T>{printedDate(p.date)}</T></p>

        {ministers.length > 0 && (
          <div className="lf-9">
            <Gap h={4} />
            <p><span className="lf-u">CATHEDRAL CLERGY:</span></p>
            {ministers.map((c, i) => (
              <div key={c.id}>
                <Gap h={6} />
                <p><span className="lf-u lf-up"><T>{c.role}</T></span></p>
                {/* The senior three have the number on its own line. */}
                {i < 3
                  ? <><p className="lf-n">{c.name}</p>{c.phone && <p className="lf-n">Phone No. {c.phone}</p>}</>
                  : <p className="lf-n">{c.name}&nbsp;&nbsp; {c.phone}</p>}
              </div>
            ))}
          </div>
        )}
      </div>

      {officers.length > 0 && <Gap h={11} />}
      <div className="lf-head" style={{ display: 'grid', gridTemplateColumns: 'auto auto', justifyContent: 'space-between', rowGap: '4.6pt', padding: '0 1.5pt' }}>
        {paired.map((o, i) => (
          <div key={o.id} style={{ textAlign: i % 2 ? 'right' : 'left' }}>
            <p><span className="lf-u lf-up"><T>{o.role}</T></span></p>
            <p className="lf-n">{o.name}</p>
            <p className="lf-n">{o.phone}</p>
          </div>
        ))}
      </div>
      {alone.map((o) => (
        <div key={o.id} className="lf-c lf-head" style={{ marginTop: '2.8pt' }}>
          <p><span className="lf-u lf-up"><T>{o.role}</T></span></p>
          <p className="lf-n">{o.name}: {o.phone}</p>
        </div>
      ))}
    </Panel>
  );
}

const PANELS = {
  communion: CommunionPanel,
  swahili: SwahiliPanel,
  english: EnglishPanel,
  notices: NoticesPanel,
  week: WeekPanel,
  cover: CoverPanel,
};
export type PanelName = keyof typeof PANELS;

/** One panel by itself, for the preview beside the form. */
export function LeafletPanel({ panel, ...props }: LeafletProps & { panel: PanelName }) {
  const P = PANELS[panel];
  return <><LeafletStyles /><P {...props} /></>;
}

export default function PrintSheet(props: LeafletProps) {
  return (
    <>
      <LeafletStyles />
      <div className="sheet-page lf-page">
        <CommunionPanel {...props} left={29.25} top={34.5} />
        <SwahiliPanel {...props} left={276} top={34.5} />
        <EnglishPanel {...props} left={531.75} top={33.75} />
      </div>
      <div className="sheet-page lf-page">
        <NoticesPanel {...props} left={27} top={34.5} />
        <WeekPanel {...props} left={273.6} top={34.5} />
        <CoverPanel {...props} left={535.1} top={33.8} />
      </div>
    </>
  );
}
