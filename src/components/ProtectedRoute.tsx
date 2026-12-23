import { useState, type FormEvent, type ReactNode } from 'react';
import { KeyRound, Mic2, ShieldCheck } from 'lucide-react';
import type { AppRole } from '../types/tambola';

const SHARED_PASS = 'Christmas2026';

export function ProtectedRoute({
  allowedRoles,
  children,
}: {
  allowedRoles: AppRole[];
  children: ReactNode;
}) {
  const isHostRoute = allowedRoles.includes('host');
  const storageKey = isHostRoute ? 'mct_host_unlocked_v1' : 'mct_admin_unlocked_v1';
  const expectedId = isHostRoute ? 'host' : 'admin';
  const title = isHostRoute ? 'Host Login' : 'Admin Login';
  const subtitle = isHostRoute
    ? 'Sign in to open the Live Host Control Room.'
    : 'Sign in to open the Event Admin Dashboard.';
  const Icon = isHostRoute ? Mic2 : ShieldCheck;

  const [unlocked, setUnlocked] = useState(() => {
    try {
      return localStorage.getItem(storageKey) === 'true';
    } catch {
      return false;
    }
  });
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (unlocked) {
    return <>{children}</>;
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (username.trim().toLowerCase() === expectedId && password === SHARED_PASS) {
      localStorage.setItem(storageKey, 'true');
      setUnlocked(true);
      setError(null);
    } else {
      setError(`Incorrect ${isHostRoute ? 'Host' : 'Admin'} ID or password.`);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-16">
      <div className="text-center mb-7">
        <div className="w-14 h-14 rounded-2xl bg-[#A62E36]/85 border border-[#D5B16C]/70 flex items-center justify-center mx-auto mb-3 shadow-lg">
          <Icon className="w-7 h-7 text-[#E8CF99]" />
        </div>
        <h1 className="font-display text-4xl font-bold text-[#FFF7E9]">{title}</h1>
        <p className="text-sm text-[#FFF7E9]/75 mt-1">{subtitle}</p>
      </div>

      <div className="card-ivory rounded-3xl p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl bg-red-50 border border-red-300 px-4 py-2.5 text-sm text-[#A62E36] font-medium">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="console-user" className="block text-xs font-bold uppercase tracking-wider text-[#123B32] mb-1">
              {isHostRoute ? 'Host ID' : 'Admin ID'}
            </label>
            <input
              id="console-user"
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={expectedId}
              className="w-full rounded-xl border border-[#123B32]/25 bg-white px-4 py-2.5 text-sm text-[#123B32]"
            />
          </div>

          <div>
            <label htmlFor="console-pass" className="block text-xs font-bold uppercase tracking-wider text-[#123B32] mb-1">
              Password
            </label>
            <input
              id="console-pass"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full rounded-xl border border-[#123B32]/25 bg-white px-4 py-2.5 text-sm text-[#123B32]"
            />
          </div>

          <button
            type="submit"
            className="btn-festive-red w-full py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2"
          >
            <KeyRound className="w-4 h-4" />
            Enter {isHostRoute ? 'Host Control Room' : 'Admin Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
}
