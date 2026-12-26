'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useMinistriesPageStore, uid } from '@/stores/cms/ministriesPageStore';
import { useCMSPermissions } from '@/hooks/useCMSPermissions';

/**
 * The words on /ministries that are not a ministry.
 *
 * The ministries themselves were always CMS-driven; the copy around them was
 * not. The "How to Get Involved" steps mattered most — they told visitors they
 * could turn up at any ministry unannounced and that an interest form and
 * training would follow, which is a description of how the cathedral works
 * that had been written into a component and never checked with the office.
 *
 * Saves are debounced, like the other singleton editors.
 */

const input =
  'w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all';
const label = 'block text-xs font-bold text-gray-700 mb-1';

function Card({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-3xl border border-gray-100 shadow-xs">
      <div className="px-6 py-4 border-b border-gray-100">
        <h2 className="font-bold text-gray-900 text-sm">{title}</h2>
        {hint && <p className="text-[11px] text-gray-400 mt-0.5">{hint}</p>}
      </div>
      <div className="p-6 space-y-4">{children}</div>
    </div>
  );
}

function Field({ labelText, value, onChange, placeholder, rows }: {
  labelText: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <div>
      <label className={label}>{labelText}</label>
      {rows ? (
        <textarea rows={rows} className={`${input} resize-none`} value={value} placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input className={input} value={value} placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  );
}

export default function MinistriesPageCopyEditor() {
  const copy = useMinistriesPageStore();
  const { patch, flush } = copy;
  const { can } = useCMSPermissions();

  // Debounced saves; flush on unmount so navigating away never loses the last
  // keystrokes.
  useEffect(() => () => { void flush(); }, [flush]);

  if (!can('ministriesPage')) {
    return <p className="p-8 text-sm text-gray-500">You do not have access to this section.</p>;
  }

  return (
    <div className="p-4 sm:p-8 space-y-6 max-w-4xl mx-auto pb-24">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/cms/ministries" className="text-xs font-bold text-gray-500 hover:text-gray-800">
            ← Ministries
          </Link>
          <h1 className="text-2xl font-black tracking-tight text-gray-900 mt-1">Ministries Page Copy</h1>
          <p className="text-sm text-gray-500 mt-1">
            The wording around the ministry list. Changes save automatically.
          </p>
        </div>
        <a
          href="/ministries"
          target="_blank"
          rel="noopener noreferrer"
          className="px-4 py-2.5 rounded-xl text-sm font-bold bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
        >
          View page ↗
        </a>
      </div>

      {copy.error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{copy.error}</p>
      )}

      <Card title="Page header" hint="The banner at the top of /ministries.">
        <Field labelText="Small line above the heading" value={copy.heroEyebrow}
          onChange={(v) => patch({ heroEyebrow: v })} />
        <div className="grid sm:grid-cols-2 gap-4">
          <Field labelText="Heading" value={copy.heroTitle} placeholder="Discover Our"
            onChange={(v) => patch({ heroTitle: v })} />
          <Field labelText="Heading — coloured part" value={copy.heroTitleAccent} placeholder="Ministry Family"
            onChange={(v) => patch({ heroTitleAccent: v })} />
        </div>
        <Field labelText="Introduction" rows={3} value={copy.heroIntro}
          onChange={(v) => patch({ heroIntro: v })} />
      </Card>

      <Card title="The Week at the Cathedral"
        hint="The dark band listing what happens each day. The days themselves are read from each ministry's meeting schedule — edit those on the ministry itself.">
        <Field labelText="Small line above the heading" value={copy.weekEyebrow}
          onChange={(v) => patch({ weekEyebrow: v })} />
        <Field labelText="Heading" value={copy.weekTitle} onChange={(v) => patch({ weekTitle: v })} />
        <Field labelText="Introduction" rows={2} value={copy.weekIntro}
          onChange={(v) => patch({ weekIntro: v })} />
      </Card>

      <Card title="Ministries at a glance" hint="The row of ministry logos.">
        <Field labelText="Small line above the heading" value={copy.directoryEyebrow}
          onChange={(v) => patch({ directoryEyebrow: v })} />
        <Field labelText="Heading" value={copy.directoryTitle} onChange={(v) => patch({ directoryTitle: v })} />
        <Field labelText="Introduction" rows={2} value={copy.directoryIntro}
          onChange={(v) => patch({ directoryIntro: v })} />
      </Card>

      <Card title="How to get involved"
        hint="These steps describe how someone actually joins a ministry — worth checking they are still true.">
        <Field labelText="Small line above the heading" value={copy.involvedEyebrow}
          onChange={(v) => patch({ involvedEyebrow: v })} />
        <Field labelText="Heading" value={copy.involvedTitle} onChange={(v) => patch({ involvedTitle: v })} />
        <Field labelText="Introduction" rows={2} value={copy.involvedIntro}
          onChange={(v) => patch({ involvedIntro: v })} />

        <div className="space-y-4 pt-2">
          {copy.steps.map((step, i) => (
            <div key={step.id} className="border border-gray-100 rounded-2xl p-4 space-y-3 bg-gray-50/50">
              <div className="flex items-center gap-3">
                <input
                  className={`${input} w-20 text-center font-black`}
                  value={step.step}
                  placeholder="01"
                  onChange={(e) => patch({
                    steps: copy.steps.map((x, n) => (n === i ? { ...x, step: e.target.value } : x)),
                  })}
                />
                <input
                  className={`${input} flex-1 font-bold`}
                  value={step.title}
                  placeholder="Explore & Attend"
                  onChange={(e) => patch({
                    steps: copy.steps.map((x, n) => (n === i ? { ...x, title: e.target.value } : x)),
                  })}
                />
                <button
                  onClick={() => patch({ steps: copy.steps.filter((_, n) => n !== i) })}
                  className="text-xs font-bold text-gray-400 hover:text-red-600 px-2 cursor-pointer"
                  title="Remove step"
                >
                  ✕
                </button>
              </div>
              <textarea
                rows={2}
                className={`${input} resize-none`}
                value={step.description}
                placeholder="What happens at this step"
                onChange={(e) => patch({
                  steps: copy.steps.map((x, n) => (n === i ? { ...x, description: e.target.value } : x)),
                })}
              />
            </div>
          ))}

          <button
            onClick={() => patch({
              steps: [...copy.steps, {
                id: uid(),
                step: String(copy.steps.length + 1).padStart(2, '0'),
                title: '',
                description: '',
              }],
            })}
            className="text-sm font-bold text-blue-700 hover:text-blue-900 cursor-pointer"
          >
            + Add step
          </button>
        </div>
      </Card>

      <Card title="Closing call to action" hint="The dark panel at the foot of the page.">
        <Field labelText="Heading" value={copy.ctaTitle} onChange={(v) => patch({ ctaTitle: v })} />
        <Field labelText="Introduction" rows={2} value={copy.ctaIntro}
          onChange={(v) => patch({ ctaIntro: v })} />
        <Field labelText="Button label" value={copy.ctaButton} onChange={(v) => patch({ ctaButton: v })} />
      </Card>
    </div>
  );
}
