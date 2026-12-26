'use client';

import { useState } from 'react';

// The Cathedral's paybill, confirmed by the office. The CMS value wins when it
// is loaded; this keeps the page usable if the content API is unreachable.
const DEFAULT_PAYBILL = '220086';
const ACCOUNT_NAME = 'ACK Mombasa Memorial Cathedral';

const ACCOUNTS = [
  { label: 'Offering', account: 'Offering' },
  { label: 'Tithe', account: 'Tithe' },
];

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard blocked: the number is on screen to type */ }
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copy ${label}`}
      className="flex-shrink-0 border-2 border-green-600 text-green-700 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-green-100 transition-colors cursor-pointer"
    >
      <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
    </button>
  );
}

/** Manual paybill instructions, shown while online giving is switched off. */
export default function PaybillGiving({ paybill }: { paybill: string }) {
  const number = paybill.trim() || DEFAULT_PAYBILL;

  return (
    <div className="space-y-6">
      <p className="text-gray-600">Give your offering or tithe by M-PESA using the Cathedral&apos;s paybill.</p>

      <div className="bg-green-50 border border-green-200 rounded-xl p-6">
        <p className="text-sm font-semibold text-green-900">M-PESA Paybill number</p>
        <div className="flex items-center justify-between gap-4 mt-1">
          <p className="text-4xl font-bold text-green-900 tracking-wide">{number}</p>
          <CopyButton value={number} label="paybill number" />
        </div>
        <p className="text-sm text-green-800 mt-2">{ACCOUNT_NAME}</p>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-gray-700 mb-3">Account number</h3>
        <div className="grid sm:grid-cols-2 gap-3">
          {ACCOUNTS.map(({ label, account }) => (
            <div key={account} className="flex items-center justify-between gap-3 border-2 border-gray-200 rounded-xl p-4">
              <div>
                <p className="text-xs text-gray-500">For {label.toLowerCase()}, enter</p>
                <p className="text-xl font-bold text-gray-900">{account}</p>
              </div>
              <CopyButton value={account} label={`account number ${account}`} />
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-gray-700 mb-3">How to give</h3>
        <ol className="list-decimal pl-5 space-y-2 text-sm text-gray-700">
          <li>Open M-PESA on your phone and choose <strong>Lipa na M-PESA</strong>, then <strong>Pay Bill</strong>.</li>
          <li>Enter business number <strong>{number}</strong>.</li>
          <li>Enter account number <strong>Offering</strong> or <strong>Tithe</strong>.</li>
          <li>Enter the amount and your M-PESA PIN, then confirm.</li>
        </ol>
      </div>
    </div>
  );
}
