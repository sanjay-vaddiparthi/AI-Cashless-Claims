import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Shield,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../services/api';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login({ email: email.trim(), password });
      navigate(from, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Demo@1234');
    setError(null);
  };

  return (
    <div className="grid min-h-screen bg-[#E1E5F2] lg:grid-cols-12">
      {/* Left Brand Panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[#022B3A] p-12 text-[#FFFFFF] lg:col-span-5 lg:flex">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#1F7A8C]/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-[#BFDBF7]/15 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1F7A8C] text-[#FFFFFF]">
            <Shield className="h-6 w-6" />
          </div>
          <div>
            <p className="text-lg font-extrabold tracking-tight">ClaimsCopilot AI</p>
            <p className="text-xs font-medium text-[#BFDBF7]">Cashless Claims & Discharge Intelligence</p>
          </div>
        </div>

        <div className="relative z-10 my-auto space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#1F7A8C]/60 bg-[#1F7A8C]/20 px-3.5 py-1.5 text-xs font-semibold text-[#BFDBF7]">
            <Sparkles className="h-3.5 w-3.5" />
            JWT Authenticated · Bcrypt Encrypted
          </div>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-[#FFFFFF]">
            Accelerate cashless pre-auth & discharge approvals with audit-ready AI.
          </h1>
          <p className="text-sm leading-relaxed text-[#E1E5F2]/80">
            End-to-end hospital & TPA workspace combining policy clause verification, ICMR clinical LOS benchmarks, billing anomaly auditing, ChromaDB semantic RAG, and human-in-the-loop adjudication.
          </p>

          <div className="space-y-3 pt-2">
            {[
              'Automated policy coverage, waiting period & room-rent cap citations',
              'Real-time PDF, CSV, JSON & EHR ingestion with Jina vector indexing',
              'Multilingual plain-language patient updates & voice/chat assistant',
            ].map((point) => (
              <div key={point} className="flex items-start gap-2.5 text-sm text-[#BFDBF7]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1F7A8C]" />
                <span className="text-[#E1E5F2]">{point}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-[#1F7A8C]/35 pt-6 text-xs text-[#BFDBF7]/80">
          <span>FastAPI + React TypeScript</span>
          <span>HS256 JWT · Bcrypt-12</span>
        </div>
      </div>

      {/* Right Login Form Panel */}
      <div className="flex flex-col items-center justify-center p-6 sm:p-10 lg:col-span-7">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#022B3A] text-[#BFDBF7]">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-extrabold text-[#022B3A]">ClaimsCopilot AI</p>
              <p className="text-xs text-[#1F7A8C]">Cashless Claims Platform</p>
            </div>
          </div>

          <div className="card p-8 shadow-elevated">
            <div className="mb-6">
              <h2 className="text-2xl font-bold tracking-tight text-[#022B3A]">Sign in to your workspace</h2>
              <p className="mt-1 text-sm text-[#022B3A]/65">
                Enter your credentials to access claims, adjudication queues, and AI analytics.
              </p>
            </div>

            {error && (
              <div className="mb-5 rounded-lg border border-[#022B3A] bg-[#022B3A] px-4 py-3 text-sm text-[#FFFFFF]">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="label-field">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1F7A8C]" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@organization.com"
                    className="input-field pl-10"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="label-field">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1F7A8C]" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="input-field pl-10 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#022B3A]/55 hover:text-[#1F7A8C]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={loading} className="btn-primary w-full py-3">
                {loading ? 'Authenticating…' : 'Sign In with JWT'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Quick Demo Credentials */}
            <div className="mt-6 rounded-xl border border-[#BFDBF7] bg-[#E1E5F2]/55 p-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#022B3A]/75">
                Quick-Fill Seeded Demo Accounts
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => fillDemo('reviewer@claimscopilot.ai')}
                  className="rounded-lg border border-[#BFDBF7] bg-[#FFFFFF] px-3 py-2 text-left transition-colors hover:border-[#1F7A8C] hover:bg-[#BFDBF7]/30"
                >
                  <p className="text-xs font-bold text-[#022B3A]">Senior Reviewer</p>
                  <p className="truncate text-[11px] text-[#1F7A8C]">reviewer@claimscopilot.ai</p>
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('hospital@apollodesk.in')}
                  className="rounded-lg border border-[#BFDBF7] bg-[#FFFFFF] px-3 py-2 text-left transition-colors hover:border-[#1F7A8C] hover:bg-[#BFDBF7]/30"
                >
                  <p className="text-xs font-bold text-[#022B3A]">Hospital Desk</p>
                  <p className="truncate text-[11px] text-[#1F7A8C]">hospital@apollodesk.in</p>
                </button>
              </div>
            </div>

            <p className="mt-6 text-center text-sm text-[#022B3A]/70">
              Don&apos;t have an account?{' '}
              <Link to="/register" className="font-bold text-[#1F7A8C] hover:text-[#022B3A] hover:underline">
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
