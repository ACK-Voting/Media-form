'use client';

import { useState } from 'react';
import { useCMSAuth } from '@/contexts/CMSAuthContext';

export default function CMSLoginPage() {
  const { login } = useCMSAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const result = await login(username.trim(), password);
    if (!result.success) {
      setError(result.error ?? 'Login failed. Please check your credentials.');
      setLoading(false);
    }
  }

  const inputCls =
    'w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 placeholder-slate-500 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/30';

  return (
    <main className="min-h-screen bg-blue-950 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-10">
          <div className="text-center mb-8">
            <img src="/logo_1.jpeg" alt="" className="w-20 h-20 object-contain mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-slate-900">Sign in to the website CMS</h1>
            <p className="text-sm text-slate-600 mt-1">ACK Mombasa Memorial Cathedral</p>
          </div>

          {error && (
            <p role="alert" className="mb-5 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="cms-username" className="block text-sm font-semibold text-slate-800 mb-1.5">Username</label>
              <input
                id="cms-username"
                name="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="cms-password" className="block text-sm font-semibold text-slate-800 mb-1.5">Password</label>
              <div className="relative">
                <input
                  id="cms-password"
                  name="password"
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  required
                  className={`${inputCls} pr-20`}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 px-4 text-sm font-semibold text-blue-800 hover:text-blue-950 rounded-r-lg focus-visible:outline-2 focus-visible:outline-blue-700 cursor-pointer"
                >
                  {showPw ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-blue-800 hover:bg-blue-900 disabled:opacity-60 disabled:cursor-not-allowed py-3 text-base font-semibold text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 cursor-pointer"
            >
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          {/* No quick-login shortcuts here: this is a public page, and buttons
              that prefill real credentials publish them to anyone who views
              the source. */}
        </div>

        <p className="text-center text-sm text-blue-200 mt-6">
          Forgotten your password? Ask a CMS super admin to reset it.
        </p>
      </div>
    </main>
  );
}
