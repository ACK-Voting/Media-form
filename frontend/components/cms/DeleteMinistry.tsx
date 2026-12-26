'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * "Delete this ministry" with a type-the-name confirmation.
 *
 * Typing is asked for because this cannot be undone and it takes the leader,
 * description and phone numbers with it, not just one post or photo.
 */
export default function DeleteMinistry({
  name, posts, photos, events, onDelete,
}: {
  name: string;
  posts: number;
  photos: number;
  events: number;
  /** Resolves to an error message, or null once it is gone. */
  onDelete: () => Promise<string | null>;
}) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // Phones type a curly apostrophe, so "Boys’ Brigade" has to match "Boys' Brigade".
  const plain = (s: string) => s.trim().toLowerCase().replace(/[‘’`]/g, "'").replace(/[–—]/g, '-').replace(/\s+/g, ' ');
  const matches = plain(typed) === plain(name);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !deleting) setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, deleting]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!matches || deleting) return;
    setDeleting(true);
    setError('');
    const failed = await onDelete();
    if (failed) { setError(failed); setDeleting(false); }
  }

  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

  return (
    <div className="bg-white rounded-3xl border border-red-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h3 className="text-sm font-bold text-gray-900">Delete this ministry</h3>
        <p className="text-sm text-gray-600 mt-0.5">Removes it from the public website. This can’t be undone.</p>
      </div>
      <button type="button" onClick={() => { setTyped(''); setError(''); setOpen(true); }}
        className="px-4 py-2.5 rounded-xl text-sm font-bold text-red-700 border border-red-300 hover:bg-red-50 whitespace-nowrap cursor-pointer">
        Delete ministry
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <form onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="delete-ministry-title"
            className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-4">
            <h2 id="delete-ministry-title" className="text-lg font-bold text-gray-900">Delete {name}?</h2>
            <p className="text-sm text-gray-700">
              This permanently deletes its page, description, leader and committee details, and their phone numbers.
            </p>
            {posts + photos + events > 0 && (
              <p className="text-sm text-gray-700">
                Its {count(posts, 'post', 'posts')}, {count(photos, 'photo', 'photos')} and {count(events, 'event', 'events')} are
                kept. Photos and events can still appear in the main Gallery and Events pages, so delete them first if you don’t want them.
              </p>
            )}
            <div>
              <label htmlFor="delete-ministry-name" className="block text-sm font-semibold text-gray-700 mb-1">
                Type <span className="text-gray-900 font-bold">{name}</span> to confirm
              </label>
              <input id="delete-ministry-name" ref={inputRef} autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-gray-300 rounded-xl text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500" />
            </div>
            {error && <p role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setOpen(false)} disabled={deleting} className="px-4 py-2.5 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-100 cursor-pointer">Cancel</button>
              <button type="submit" disabled={!matches || deleting} className="px-5 py-2.5 rounded-xl text-sm font-bold bg-red-600 hover:bg-red-700 text-white disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer">
                {deleting ? 'Deleting…' : 'Delete ministry'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
