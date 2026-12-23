import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, KeyRound, Loader2, ShieldCheck } from 'lucide-react';
import { useTambola } from '../context/TambolaContext';
import { DEMO_STAFF_ACCOUNTS } from '../lib/constants';
import { tambolaService } from '../services/tambolaService';

export function AdminLoginPage() {
  const { staffLogin, pushToast } = useTambola();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user = await staffLogin(email, password);
      pushToast({
        tone: 'success',
        title: `Signed in as ${user.role.toUpperCase()}`,
        description: `Welcome, ${user.full_name}`,
      });
      navigate(user.role === 'admin' ? '/admin' : '/host');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-14 sm:py-20">
      <div className="text-center mb-8">
        <div className="w-14 h-14 rounded-2xl bg-[#D5B16C]/20 border border-[#D5B16C]/50 flex items-center justify-center mx-auto mb-3">
          <ShieldCheck className="w-8 h-8 text-[#E8CF99]" />
        </div>
        <h1 className="font-display text-4xl font-bold text-[#FFF7E9]">
          Administrator & Host Login
        </h1>
        <p className="text-sm text-[#FFF7E9]/75 mt-2">
          Restricted console for authorized event organizers and live hosts.
        </p>
      </div>

      <div className="card-ivory rounded-3xl p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl bg-red-50 border border-red-300 px-4 py-3 text-sm text-[#A62E36] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="staff-email" className="block text-xs font-bold uppercase tracking-wider text-[#123B32] mb-1">
              Staff Email
            </label>
            <input
              id="staff-email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@company.com"
              className="w-full rounded-xl border border-[#123B32]/25 bg-white px-4 py-2.5 text-sm text-[#123B32]"
            />
          </div>

          <div>
            <label htmlFor="staff-password" className="block text-xs font-bold uppercase tracking-wider text-[#123B32] mb-1">
              Password
            </label>
            <input
              id="staff-password"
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
            disabled={submitting}
            className="btn-festive-red w-full py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
            Sign In to Control Console
          </button>
        </form>

        {/* Discreet demo hint ONLY when running in Local Preview Mode */}
        {!tambolaService.isSupabaseMode && (
          <div className="mt-6 pt-5 border-t border-[#D5B16C]/45">
            <p className="text-[11px] uppercase tracking-wider font-bold text-[#123B32]/70 mb-2">
              Local Preview Mode Accounts
            </p>
            <div className="space-y-2 text-xs">
              {DEMO_STAFF_ACCOUNTS.map((acct) => (
                <button
                  key={acct.email}
                  type="button"
                  onClick={() => {
                    setEmail(acct.email);
                    setPassword(acct.password);
                  }}
                  className="w-full text-left rounded-xl bg-white border border-[#D5B16C]/45 hover:border-[#1D604B] px-3 py-2 flex items-center justify-between gap-2 transition-colors"
                >
                  <div>
                    <p className="font-bold text-[#123B32] capitalize">{acct.role} Account</p>
                    <p className="font-mono text-[11px] text-[#123B32]/70">{acct.email}</p>
                  </div>
                  <span className="font-mono text-[11px] bg-[#F3E7D1] px-2 py-0.5 rounded text-[#123B32]">
                    {acct.password}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
