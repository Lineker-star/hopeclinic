'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminLoginPage() {
  const router   = useRouter();
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);
  const [step,     setStep]     = useState<'password' | 'code'>('password');
  const [code,     setCode]     = useState('');

  const goToDashboard = () => {
    // Return to the page that required sign-in (same-site admin paths only)
    const next = new URLSearchParams(window.location.search).get('next') ?? '';
    router.replace(next.startsWith('/admin-hck-2025/dashboard') ? next : '/admin-hck-2025/dashboard');
    router.refresh();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = step === 'password'
        ? await fetch('/api/admin/auth/login', {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify({ email, password }),
          })
        : await fetch('/api/admin/auth/verify-2fa', {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify({ code }),
          });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Invalid credentials');
        if (data.restart) { setStep('password'); setCode(''); }
        return;
      }
      if (data.requires2fa) { setStep('code'); setPassword(''); return; }
      goToDashboard();
    } catch {
      setError('Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen pattern-blue flex items-center justify-center p-5">
      <div className="bg-white rounded-2xl p-10 w-full max-w-md shadow-2xl">
        <div className="text-center mb-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/Hope_Clinic_logo.jpg"
            alt="Hope Clinic"
            className="w-20 h-20 mx-auto mb-4 rounded-xl object-contain"
          />
          <h1 className="text-2xl font-bold text-brand-ink"
            style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}>
            Hope Clinic
          </h1>
          <p className="text-brand-blue-600 font-semibold text-sm tracking-wider">ADMIN PORTAL</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm border border-red-200">
            {error}
          </div>
        )}

        {step === 'code' ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="admin-code" className="block text-sm font-medium text-gray-700 mb-1">Authenticator code</label>
              <p className="text-xs text-gray-500 mb-2">Open your authenticator app (Google Authenticator, Microsoft Authenticator…) and enter the 6-digit code for Hope Clinic.</p>
              <input id="admin-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]*" maxLength={7} autoFocus
                value={code} onChange={e => setCode(e.target.value.replace(/[^\d]/g, '').slice(0, 6))} required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg text-2xl tracking-[0.5em] text-center focus:outline-none focus:ring-2 focus:ring-brand-blue-600"
                placeholder="000000" />
            </div>
            <button type="submit" disabled={loading || code.length !== 6}
              className="w-full py-3 bg-brand-blue-600 text-white rounded-lg font-semibold text-base hover:bg-brand-blue-700 transition-colors disabled:opacity-50">
              {loading ? 'Checking…' : 'Verify'}
            </button>
            <button type="button" onClick={() => { setStep('password'); setCode(''); setError(''); }} className="w-full text-sm text-gray-500 hover:underline">Back</button>
          </form>
        ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
            <input
              type="email" value={email} onChange={e => setEmail(e.target.value)} required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue-600"
              placeholder="you@example.com" autoComplete="username"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input
              type="password" value={password} onChange={e => setPassword(e.target.value)} required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue-600"
              placeholder="Enter your password" autoComplete="current-password"
            />
          </div>
          <button
            type="submit" disabled={loading}
            className="w-full py-3 bg-brand-blue-600 text-white rounded-lg font-semibold text-base hover:bg-brand-blue-700 transition-colors disabled:opacity-50"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
        )}

        <p className="text-center mt-6 text-xs text-gray-400">
          Hope Clinic Koumé — Admin Portal
        </p>
      </div>
    </div>
  );
}
