import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Shield,
  User as UserIcon,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../services/api';

const ROLE_OPTIONS = [
  { value: 'CLAIMS_REVIEWER', label: 'Claims Reviewer / Adjudicator' },
  { value: 'HOSPITAL_DESK', label: 'Hospital Insurance Desk' },
  { value: 'PATIENT', label: 'Patient / Policyholder' },
  { value: 'ADMIN', label: 'Platform Administrator' },
];

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('CLAIMS_REVIEWER');
  const [organization, setOrganization] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasMinLen = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /\d/.test(password);
  const passwordsMatch = password.length > 0 && password === confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!hasMinLen) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await register({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
        role,
        organization: organization.trim() || undefined,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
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
            <p className="text-xs font-medium text-[#BFDBF7]">Enterprise Cashless Claims Suite</p>
          </div>
        </div>

        <div className="relative z-10 my-auto space-y-6">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-[#FFFFFF]">
            Create your secured clinical & claims operations account.
          </h1>
          <p className="text-sm leading-relaxed text-[#E1E5F2]/80">
            Your password is salted and hashed with bcrypt (12 rounds) before database persistence, and your session is secured via signed HS256 JWT tokens.
          </p>
          <div className="grid grid-cols-2 gap-3 pt-2">
            {[
              { title: 'Bcrypt-12', desc: 'Salted password hashing' },
              { title: 'HS256 JWT', desc: 'Stateless bearer tokens' },
              { title: 'Full Audit Trail', desc: 'Immutable decision logs' },
              { title: 'RAG Powered', desc: 'ChromaDB + Jina v3' },
            ].map((item) => (
              <div key={item.title} className="rounded-xl border border-[#1F7A8C]/40 bg-[#1F7A8C]/15 p-3.5">
                <p className="text-sm font-bold text-[#BFDBF7]">{item.title}</p>
                <p className="mt-0.5 text-xs text-[#E1E5F2]/80">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 border-t border-[#1F7A8C]/35 pt-6 text-xs text-[#BFDBF7]/80">
          Already registered?{' '}
          <Link to="/login" className="font-bold text-[#FFFFFF] underline">
            Sign in here
          </Link>
        </div>
      </div>

      {/* Right Register Form Panel */}
      <div className="flex flex-col items-center justify-center p-6 sm:p-10 lg:col-span-7">
        <div className="w-full max-w-lg">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#022B3A] text-[#BFDBF7]">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-extrabold text-[#022B3A]">ClaimsCopilot AI</p>
              <p className="text-xs text-[#1F7A8C]">Account Registration</p>
            </div>
          </div>

          <div className="card p-8 shadow-elevated">
            <div className="mb-6">
              <h2 className="text-2xl font-bold tracking-tight text-[#022B3A]">Create an account</h2>
              <p className="mt-1 text-sm text-[#022B3A]/65">
                Register as a claims reviewer, hospital insurance desk coordinator, or patient.
              </p>
            </div>

            {error && (
              <div className="mb-5 rounded-lg border border-[#022B3A] bg-[#022B3A] px-4 py-3 text-sm text-[#FFFFFF]">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-name" className="label-field">
                    Full Name
                  </label>
                  <div className="relative">
                    <UserIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1F7A8C]" />
                    <input
                      id="reg-name"
                      type="text"
                      required
                      minLength={2}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Dr. Kavita Rao"
                      className="input-field pl-10"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-role" className="label-field">
                    Workspace Role
                  </label>
                  <div className="relative">
                    <UserCheck className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1F7A8C]" />
                    <select
                      id="reg-role"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="input-field pl-10"
                    >
                      {ROLE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-email" className="label-field">
                    Work Email
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1F7A8C]" />
                    <input
                      id="reg-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="kavita@hospital.org"
                      className="input-field pl-10"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-org" className="label-field">
                    Hospital / Insurer (Optional)
                  </label>
                  <div className="relative">
                    <Building2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1F7A8C]" />
                    <input
                      id="reg-org"
                      type="text"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="Apollo Specialty Hospital"
                      className="input-field pl-10"
                    />
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-password" className="label-field">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1F7A8C]" />
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 8 characters"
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

                <div>
                  <label htmlFor="reg-confirm" className="label-field">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1F7A8C]" />
                    <input
                      id="reg-confirm"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="input-field pl-10"
                    />
                  </div>
                </div>
              </div>

              {/* Password Strength Checklist */}
              <div className="grid grid-cols-2 gap-2 rounded-lg border border-[#BFDBF7] bg-[#E1E5F2]/50 p-3 text-xs">
                {[
                  { ok: hasMinLen, label: 'At least 8 characters' },
                  { ok: hasUpper, label: 'Uppercase letter' },
                  { ok: hasNumber, label: 'Contains a number' },
                  { ok: passwordsMatch, label: 'Passwords match' },
                ].map((rule) => (
                  <div
                    key={rule.label}
                    className={`flex items-center gap-1.5 font-medium ${
                      rule.ok ? 'text-[#1F7A8C]' : 'text-[#022B3A]/45'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>{rule.label}</span>
                  </div>
                ))}
              </div>

              <button type="submit" disabled={loading} className="btn-primary w-full py-3">
                {loading ? 'Creating Account & Issuing JWT…' : 'Create Account'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-[#022B3A]/70">
              Already have an account?{' '}
              <Link to="/login" className="font-bold text-[#1F7A8C] hover:text-[#022B3A] hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
