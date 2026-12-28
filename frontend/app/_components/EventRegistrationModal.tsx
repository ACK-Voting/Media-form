'use client';

import { useEffect, useState } from 'react';
import { useContactsStore } from '@/stores/cms/contactsStore';
import type { ChurchEvent } from '@/app/_data/contentTypes';

/**
 * Sign-up for an event that requires registration.
 *
 * Lifted out of app/events/page.tsx, where it was eighty lines inline and so
 * could not be offered on a ministry's own events tab — that tab had a
 * "Inquire / Register" button which opened the general enquiry form instead,
 * collecting no attendee count and telling staff nothing about which event was
 * meant.
 *
 * Registrations go to the existing contact inbox rather than a new collection:
 * it already has the honeypot, the rate limiter, server-side validation and a
 * staff UI at /cms/contacts, and the event is named in the subject so they sort
 * alongside enquiries.
 */

function formatDate(d: string) {
  if (!d) return '';
  const parsed = new Date(d);
  if (Number.isNaN(parsed.getTime())) return d;
  return parsed.toLocaleDateString('en-KE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

const inputCls =
  'w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

export default function EventRegistrationModal({
  event,
  onClose,
}: {
  event: ChurchEvent | null;
  onClose: () => void;
}) {
  const addContact = useContactsStore((s) => s.addFromForm);

  const [form, setForm] = useState({ name: '', phone: '', email: '', attendees: '1' });
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  // Reset per event, so opening a second one never shows the first one's
  // "Registration Received" panel or carries its details over.
  useEffect(() => {
    if (!event) return;
    setForm({ name: '', phone: '', email: '', attendees: '1' });
    setDone(false);
    setError('');
  }, [event]);

  useEffect(() => {
    if (!event) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [event, onClose]);

  if (!event) return null;

  const full = event.spotsLeft === 0;

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Register for ${event.title}`}
    >
      <div
        className="bg-white rounded-2xl max-w-md w-full p-8 shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-start mb-6 gap-4">
          <div>
            <h3 className="text-xl font-bold text-gray-900">{event.title}</h3>
            <p className="text-sm text-gray-600 mt-1">
              {[formatDate(event.date), event.time].filter(Boolean).join(' · ')}
            </p>
            {event.location && <p className="text-sm text-gray-600">📍 {event.location}</p>}
          </div>
          <button onClick={onClose} aria-label="Close" className="text-gray-500 hover:text-gray-800 transition-colors cursor-pointer flex-shrink-0">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {done ? (
          <div className="text-center py-6">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h4 className="font-bold text-gray-900 mb-1">Registration Received</h4>
            <p className="text-sm text-gray-600">The Cathedral office will be in touch to confirm your place.</p>
            <button onClick={onClose} className="mt-5 px-5 py-2.5 rounded-xl text-xs font-bold bg-gray-100 text-gray-700 hover:bg-gray-200 cursor-pointer">
              Close
            </button>
          </div>
        ) : full ? (
          <p className="text-sm text-gray-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-3">
            This event is fully booked. Please contact the Cathedral office to ask about a waiting list.
          </p>
        ) : (
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              setSending(true);
              setError('');
              try {
                await addContact({
                  name: form.name,
                  email: form.email,
                  phone: form.phone,
                  subject: `Event registration — ${event.title}`,
                  message:
                    `${form.name} would like to attend "${event.title}"` +
                    `${event.date ? ` on ${formatDate(event.date)}` : ''}` +
                    `${event.time ? ` at ${event.time}` : ''}.\n\n` +
                    `Number of attendees: ${form.attendees}\n` +
                    `Phone: ${form.phone}\n` +
                    `Email: ${form.email || '—'}` +
                    `${event.location ? `\nVenue: ${event.location}` : ''}`,
                });
                setDone(true);
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Could not submit your registration. Please try again.');
              } finally {
                setSending(false);
              }
            }}
          >
            {event.spotsLeft !== undefined && event.spotsLeft > 0 && (
              <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                {event.spotsLeft} {event.spotsLeft === 1 ? 'place' : 'places'} remaining
              </p>
            )}

            <div>
              <label htmlFor="event-reg-full-name" className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
              <input id="event-reg-full-name" type="text" required placeholder="Your full name" value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className={inputCls} />
            </div>
            <div>
              <label htmlFor="event-reg-phone-number" className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
              <input id="event-reg-phone-number" type="tel" required placeholder="+254 700 000 000" value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} className={inputCls} />
            </div>
            <div>
              <label htmlFor="event-reg-email-address" className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
              <input id="event-reg-email-address" type="email" placeholder="your@email.com" value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} className={inputCls} />
            </div>
            <div>
              <label htmlFor="event-reg-number-of-attendees" className="block text-sm font-medium text-gray-700 mb-1">Number of Attendees</label>
              <input id="event-reg-number-of-attendees" type="number" min="1" max="10" value={form.attendees}
                onChange={(e) => setForm((f) => ({ ...f, attendees: e.target.value }))} className={inputCls} />
            </div>

            {error && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5">{error}</p>
            )}

            <button type="submit" disabled={sending}
              className="w-full bg-blue-900 text-white py-3 rounded-xl font-semibold hover:bg-blue-800 transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer">
              {sending ? 'Submitting…' : 'Confirm Registration'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
