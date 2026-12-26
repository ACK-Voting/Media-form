'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiUrl, cmsAuthHeaders } from '@/lib/apiBase';

/**
 * Gifts given through the website, alongside the hand-kept ledger.
 *
 * The two are not the same thing and are shown separately on purpose. The
 * ledger is the treasurer's book; this is what the payment providers actually
 * told us. Every completed gift here has already posted itself to the ledger,
 * so a mismatch between the two columns is a fault worth seeing rather than
 * something to be quietly reconciled away.
 *
 * The counters matter more than the rows. Receipt emails and ledger posting
 * both swallow their errors by design — neither may make Safaricom retry a
 * callback that was handled — so a Resend outage leaves gifts settled but
 * unreceipted. That number is how anyone finds out.
 */

type Donation = {
  id: string;
  provider: 'mpesa' | 'pesapal';
  reference: string;
  receipt: string | null;
  amount: number;
  categoryLabel: string;
  donorName: string;
  donorPhone: string;
  donorEmail: string;
  status: 'pending' | 'completed' | 'failed' | 'cancelled';
  resultDesc: string | null;
  completedAt: string | null;
  postedToLedger: boolean;
  createdAt: string;
};

type Summary = {
  completedTotal: number;
  completedCount: number;
  unreceipted: number;
  unpostedToLedger: number;
  pending: number;
};

const KES = (n: number) => `KES ${n.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const STATUS_STYLE: Record<Donation['status'], string> = {
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  failed: 'bg-red-50 text-red-700 border-red-200',
  cancelled: 'bg-gray-100 text-gray-600 border-gray-200',
};

export default function OnlineGifts() {
  const [items, setItems] = useState<Donation[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [status, setStatus] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retrying, setRetrying] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(apiUrl(`/donations${status ? `?status=${status}` : ''}`), {
        headers: cmsAuthHeaders(),
        cache: 'no-store',
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.success === false) throw new Error(json.message || `Could not load gifts (${res.status}).`);
      setItems(json.items ?? []);
      setSummary(json.summary ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load gifts.');
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => { void load(); }, [load]);

  async function retry(id: string) {
    setRetrying(id);
    setError('');
    try {
      const res = await fetch(apiUrl(`/donations/${id}/retry`), {
        method: 'POST',
        headers: cmsAuthHeaders(),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.success === false) throw new Error(json.message || 'Could not complete that.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not complete that.');
    } finally {
      setRetrying(null);
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-gray-900">Online Gifts</h2>
          <p className="text-xs text-gray-400 mt-0.5">
            M-Pesa and card gifts given through the website. Completed gifts post to the ledger automatically.
          </p>
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="px-3 py-2 border border-gray-200 rounded-xl text-xs font-bold bg-white cursor-pointer"
        >
          <option value="">All</option>
          <option value="completed">Completed</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-gray-100 border-b border-gray-100">
          <Stat label="Received" value={KES(summary.completedTotal)} sub={`${summary.completedCount} gifts`} />
          <Stat label="Awaiting confirmation" value={String(summary.pending)} tone={summary.pending > 0 ? 'amber' : undefined} />
          <Stat label="Receipt not sent" value={String(summary.unreceipted)} tone={summary.unreceipted > 0 ? 'red' : undefined} />
          <Stat label="Not in ledger" value={String(summary.unpostedToLedger)} tone={summary.unpostedToLedger > 0 ? 'red' : undefined} />
        </div>
      )}

      {error && <p className="text-sm text-red-600 bg-red-50 border-b border-red-200 px-5 py-3">{error}</p>}

      {loading ? (
        <p className="text-center text-sm text-gray-400 py-12">Loading…</p>
      ) : items.length === 0 ? (
        <p className="text-center text-sm text-gray-400 py-12">
          No online gifts yet{status ? ` with status “${status}”` : ''}.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left">
              <tr className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500">
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Donor</th>
                <th className="px-5 py-3">Towards</th>
                <th className="px-5 py-3 text-right">Amount</th>
                <th className="px-5 py-3">Receipt</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {items.map((d) => {
                const needsWork = d.status === 'completed' && (!d.postedToLedger || !d.receipt);
                return (
                  <tr key={d.id} className="hover:bg-gray-50/60">
                    <td className="px-5 py-3 text-gray-600 whitespace-nowrap">
                      {new Date(d.completedAt || d.createdAt).toLocaleDateString('en-KE', {
                        day: 'numeric', month: 'short', year: 'numeric',
                      })}
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-gray-900">{d.donorName || 'Anonymous'}</p>
                      <p className="text-xs text-gray-400">{d.donorPhone || d.donorEmail || '—'}</p>
                    </td>
                    <td className="px-5 py-3 text-gray-600">{d.categoryLabel || '—'}</td>
                    <td className="px-5 py-3 text-right font-bold text-gray-900 whitespace-nowrap">{KES(d.amount)}</td>
                    <td className="px-5 py-3">
                      <span className="font-mono text-xs text-gray-700">{d.receipt || '—'}</span>
                      <p className="text-[10px] text-gray-400">{d.reference}</p>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase border ${STATUS_STYLE[d.status]}`}>
                        {d.status}
                      </span>
                      {d.status === 'completed' && !d.postedToLedger && (
                        <p className="text-[10px] text-red-600 font-bold mt-1">Not in ledger</p>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {needsWork && (
                        <button
                          onClick={() => retry(d.id)}
                          disabled={retrying === d.id}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-50 text-blue-700 hover:bg-blue-100 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                        >
                          {retrying === d.id ? 'Working…' : 'Retry'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: 'amber' | 'red' }) {
  const colour = tone === 'red' ? 'text-red-600' : tone === 'amber' ? 'text-amber-600' : 'text-gray-900';
  return (
    <div className="bg-white px-5 py-4">
      <p className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400">{label}</p>
      <p className={`text-lg font-black mt-0.5 ${colour}`}>{value}</p>
      {sub && <p className="text-[11px] text-gray-400">{sub}</p>}
    </div>
  );
}
