'use client';

import { useRef, useState } from 'react';
import { uploadFile } from '@/lib/uploadToCloudinary';

/**
 * One upload control for every image a CMS editor collects.
 *
 * The ministry editor had grown its own copy of this for the logo and another
 * for gallery photos — the same ref, the same busy flag, the same try/catch,
 * the same "did you remember to press Save" problem. Adding a leader portrait,
 * committee portraits, post images and event posters would have made six.
 *
 * Staged like any other field: this hands back a URL and the surrounding form
 * decides when to persist it.
 */

type Shape = 'avatar' | 'square' | 'wide';

const FRAME: Record<Shape, string> = {
  avatar: 'w-20 h-20 rounded-full',
  square: 'w-24 h-24 rounded-2xl',
  wide: 'w-40 h-24 rounded-2xl',
};

export default function ImageUploadField({
  value,
  onChange,
  folder,
  shape = 'square',
  label,
  hint,
  fallback,
}: {
  value?: string;
  onChange: (url: string) => void;
  /** Cloudinary folder, e.g. 'ministry-logos'. Keeps the library navigable. */
  folder: string;
  shape?: Shape;
  label?: string;
  hint?: string;
  /** Drawn in the frame when there is no image — an initial, an icon. */
  fallback?: React.ReactNode;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handle(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const { url } = await uploadFile(file, folder);
      onChange(url);
    } catch (err) {
      // Shown in place rather than through alert(), which the older upload
      // handlers used — an alert blocks the tab and loses the form's focus.
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  }

  return (
    <div>
      {label && <label className="block text-xs font-bold text-gray-700 mb-1.5">{label}</label>}

      <div className="flex items-center gap-4">
        <div className={`${FRAME[shape]} border border-gray-200 bg-gray-50 flex items-center justify-center flex-shrink-0 overflow-hidden`}>
          {value ? (
            <img src={value} alt="" className="w-full h-full object-cover" />
          ) : (
            fallback ?? (
              <svg className="w-7 h-7 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            )
          )}
        </div>

        <div className="min-w-0">
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handle} />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={busy}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white transition-colors disabled:opacity-60 cursor-pointer"
            >
              {busy ? 'Uploading…' : value ? 'Replace' : 'Upload'}
            </button>
            {value && (
              <button
                type="button"
                onClick={() => onChange('')}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
              >
                Remove
              </button>
            )}
          </div>
          {hint && <p className="text-[11px] text-gray-400 mt-1.5 leading-relaxed">{hint}</p>}
          {error && <p className="text-[11px] text-red-600 font-semibold mt-1.5">{error}</p>}
        </div>
      </div>
    </div>
  );
}
