'use client';
import { useState } from 'react';
import { CheckCircle, Loader2 } from 'lucide-react';

/** Newsletter sign-up → POST /api/newsletter (stored as a contact message tagged "Newsletter"). */
export default function NewsletterForm({ source = 'website' }: { source?: string }) {
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState('loading'); setMessage('');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, source, website }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) { setState('done'); setEmail(''); return; }
      setState('error');
      setMessage(res.status >= 500 ? 'Subscriptions are temporarily unavailable. Please try again later.' : data.error || 'Please enter a valid email address.');
    } catch {
      setState('error'); setMessage('Network error. Please try again.');
    }
  };

  if (state === 'done') {
    return (
      <p role="status" className="flex items-center justify-center gap-2 text-[#F5C842] font-semibold">
        <CheckCircle className="w-5 h-5" /> Thank you! You are subscribed.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <div className="flex gap-2">
        <label htmlFor={`nl-${source}`} className="sr-only">Email address</label>
        <input id={`nl-${source}`} type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="Your email address"
          className="flex-1 min-w-0 bg-white/10 border border-white/20 rounded-lg px-4 py-2.5 text-sm text-white placeholder-white/40 focus:outline-none focus:border-[#D4A017]" />
        <input aria-hidden tabIndex={-1} autoComplete="off" value={website} onChange={e => setWebsite(e.target.value)} className="hidden" />
        <button type="submit" disabled={state === 'loading'}
          className="bg-[#D4A017] text-[#1B3A6B] px-5 py-2.5 rounded-lg font-bold text-sm hover:bg-[#F5C842] transition-colors flex-shrink-0 disabled:opacity-60 inline-flex items-center gap-2">
          {state === 'loading' && <Loader2 className="w-4 h-4 animate-spin" />} Subscribe
        </button>
      </div>
      {state === 'error' && <p role="alert" className="text-sm text-[#FFB4BE]">{message}</p>}
    </form>
  );
}
