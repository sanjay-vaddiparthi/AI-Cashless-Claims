import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FilePlus2,
  FileText,
  IndianRupee,
  RefreshCw,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { claimsApi, extractErrorMessage } from '../services/api';
import type { ClaimSummary, DashboardSummary } from '../types/api';
import { formatINR, formatLabel, formatPercent } from '../utils/format';

const CHART_COLORS = ['#022B3A', '#1F7A8C', '#4A9BAE', '#BFDBF7', '#0F4C5C'];

export const DashboardPage: React.FC = () => {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [claims, setClaims] = useState<ClaimSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [dashData, claimsData] = await Promise.all([
        claimsApi.getDashboard(),
        claimsApi.list(),
      ]);
      setSummary(dashData);
      setClaims(claimsData);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const stageChartData = Object.entries(summary?.by_stage || {}).map(([name, count]) => ({
    name: formatLabel(name),
    count,
  }));

  const ownerChartData = Object.entries(summary?.by_owner || {}).map(([name, count]) => ({
    name: formatLabel(name),
    count,
  }));

  return (
    <div>
      <PageHeader
        title="Operations Dashboard"
        subtitle="Real-time cashless pre-authorization, discharge velocity, financial exposure, and AI Copilot accuracy."
        breadcrumbs={[{ label: 'Overview' }, { label: 'Dashboard' }]}
        actions={
          <>
            <button type="button" onClick={loadData} disabled={loading} className="btn-secondary">
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <Link to="/ingestion" className="btn-soft">
              <UploadCloud className="h-4 w-4" />
              Ingest Docs
            </Link>
            <Link to="/claims/new" className="btn-primary">
              <FilePlus2 className="h-4 w-4" />
              Create Claim
            </Link>
          </>
        }
      />

      {error && (
        <div className="mb-6 rounded-xl border border-[#022B3A] bg-[#022B3A] p-4 text-sm text-[#FFFFFF]">
          {error}
        </div>
      )}

      {/* Primary KPI Grid */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#022B3A]/60">Total Claims</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#BFDBF7]/60 text-[#022B3A]">
              <FileText className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-[#022B3A]">{summary?.total_claims ?? '—'}</p>
          <Link to="/claims" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#1F7A8C] hover:underline">
            View all claims <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#022B3A]/60">Human Review Queue</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1F7A8C] text-[#FFFFFF]">
              <ClipboardCheck className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-[#022B3A]">{summary?.pending_human_review ?? '—'}</p>
          <Link to="/reviewer/queue" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#1F7A8C] hover:underline">
            Open adjudication queue <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#022B3A]/60">Open Queries</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E1E5F2] text-[#022B3A]">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-[#022B3A]">
            {summary?.queries_waiting_on_hospital_or_patient ?? '—'}
          </p>
          <Link
            to="/claims?stage=QUERY_RAISED"
            className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#1F7A8C] hover:underline"
          >
            Waiting on hospital/patient <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#022B3A]/60">SLA Overdue</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#022B3A] text-[#BFDBF7]">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-[#022B3A]">{summary?.sla_overdue_count ?? '—'}</p>
          <p className="mt-2 text-xs text-[#022B3A]/60">Active open claims past SLA deadline</p>
        </div>
      </div>

      {/* Financial Overview + AI Metrics */}
      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#022B3A]">Financial Adjudication Summary</h2>
              <p className="text-xs text-[#022B3A]/60">Aggregate INR totals across all active and settled claims</p>
            </div>
            <IndianRupee className="h-5 w-5 text-[#1F7A8C]" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Total Claimed', val: summary?.total_claimed_amount, bg: 'bg-[#E1E5F2]/60', text: 'text-[#022B3A]' },
              { label: 'Total Eligible', val: summary?.total_eligible_amount, bg: 'bg-[#BFDBF7]/45', text: 'text-[#022B3A]' },
              { label: 'Total Approved', val: summary?.total_approved_amount, bg: 'bg-[#1F7A8C]', text: 'text-[#FFFFFF]' },
              { label: 'Total Deducted', val: summary?.total_deducted_amount, bg: 'bg-[#022B3A]', text: 'text-[#FFFFFF]' },
            ].map((item) => (
              <div key={item.label} className={`rounded-xl p-4 ${item.bg}`}>
                <p className={`text-[11px] font-semibold uppercase tracking-wider opacity-80 ${item.text}`}>
                  {item.label}
                </p>
                <p className={`mt-1.5 text-lg font-extrabold ${item.text}`}>{formatINR(item.val)}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="card flex flex-col justify-between p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#022B3A]">AI Copilot Quality</h2>
            <ShieldCheck className="h-5 w-5 text-[#1F7A8C]" />
          </div>
          <div className="space-y-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                <span className="text-[#022B3A]/75">Avg. Confidence Score</span>
                <span className="text-[#1F7A8C]">{formatPercent(summary?.average_confidence_score)}</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E1E5F2]">
                <div
                  className="h-full rounded-full bg-[#1F7A8C] transition-all"
                  style={{ width: `${Math.round((summary?.average_confidence_score || 0) * 100)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                <span className="text-[#022B3A]/75">Avg. Packet Completeness</span>
                <span className="text-[#022B3A]">{formatPercent(summary?.average_completeness_score)}</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E1E5F2]">
                <div
                  className="h-full rounded-full bg-[#022B3A] transition-all"
                  style={{ width: `${Math.round((summary?.average_completeness_score || 0) * 100)}%` }}
                />
              </div>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 rounded-lg bg-[#BFDBF7]/40 px-3 py-2 text-xs font-medium text-[#022B3A]">
            <CheckCircle2 className="h-4 w-4 text-[#1F7A8C]" />
            HITL auto-routes claims &lt; 78% confidence
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-1 text-base font-bold text-[#022B3A]">Claims by Lifecycle Stage</h2>
          <p className="mb-4 text-xs text-[#022B3A]/60">Distribution across pre-auth, triage, review, approval & settlement</p>
          <div className="h-64 w-full">
            {stageChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stageChartData} margin={{ top: 8, right: 12, left: -12, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E1E5F2" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#022B3A' }} angle={-15} textAnchor="end" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#022B3A' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#BFDBF7',
                      borderRadius: '8px',
                      color: '#022B3A',
                    }}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {stageChartData.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-[#022B3A]/50">No stage data yet</div>
            )}
          </div>
        </div>

        <div className="card p-5">
          <h2 className="mb-1 text-base font-bold text-[#022B3A]">Claims by Current Owner</h2>
          <p className="mb-4 text-xs text-[#022B3A]/60">Where each claim currently sits in the hospital-insurer workflow</p>
          <div className="h-64 w-full">
            {ownerChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ownerChartData} margin={{ top: 8, right: 12, left: -12, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E1E5F2" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#022B3A' }} angle={-15} textAnchor="end" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#022B3A' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#BFDBF7',
                      borderRadius: '8px',
                      color: '#022B3A',
                    }}
                  />
                  <Bar dataKey="count" fill="#1F7A8C" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-[#022B3A]/50">No owner data yet</div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Claims Table */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E1E5F2] px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-[#022B3A]">Recent Cashless Claims</h2>
            <p className="text-xs text-[#022B3A]/60">Click any claim to open the AI Copilot workbench, journey tracker, or patient portal</p>
          </div>
          <Link to="/claims" className="text-xs font-bold text-[#1F7A8C] hover:underline">
            View Full Directory →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#E1E5F2]/70 text-xs font-bold uppercase tracking-wider text-[#022B3A]/75">
              <tr>
                <th className="px-5 py-3">Claim #</th>
                <th className="px-5 py-3">Patient & Diagnosis</th>
                <th className="px-5 py-3">Stage</th>
                <th className="px-5 py-3">Owner</th>
                <th className="px-5 py-3">Claimed</th>
                <th className="px-5 py-3">Confidence</th>
                <th className="px-5 py-3 text-right">Quick Links</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E1E5F2]">
              {claims.slice(0, 8).map((c) => (
                <tr key={c.id} className="transition-colors hover:bg-[#BFDBF7]/20">
                  <td className="px-5 py-3.5 font-mono text-xs font-bold text-[#1F7A8C]">
                    <Link to={`/claims/${c.claim_number}`} className="hover:underline">
                      {c.claim_number}
                    </Link>
                    <div className="mt-0.5 font-sans text-[11px] font-medium text-[#022B3A]/60">
                      {formatLabel(c.claim_type)}
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-[#022B3A]">{c.patient_name}</p>
                    <p className="max-w-xs truncate text-xs text-[#022B3A]/60">
                      {c.primary_diagnosis || 'Diagnosis pending extraction'}
                    </p>
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge value={c.stage} variant="stage" />
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge value={c.current_owner} variant="owner" />
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-[#022B3A]">{formatINR(c.claimed_amount)}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#E1E5F2]">
                        <div
                          className="h-full rounded-full bg-[#1F7A8C]"
                          style={{ width: `${Math.round((c.confidence_score || 0) * 100)}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold text-[#022B3A]">{formatPercent(c.confidence_score)}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Link
                        to={`/claims/${c.claim_number}`}
                        className="rounded-md bg-[#1F7A8C] px-2.5 py-1 text-xs font-semibold text-[#FFFFFF] hover:bg-[#022B3A]"
                      >
                        Inspect
                      </Link>
                      <Link
                        to={`/claims/${c.claim_number}/journey`}
                        className="rounded-md bg-[#BFDBF7]/60 px-2.5 py-1 text-xs font-semibold text-[#022B3A] hover:bg-[#BFDBF7]"
                      >
                        Journey
                      </Link>
                      <Link
                        to={`/claims/${c.claim_number}/patient-update`}
                        className="rounded-md border border-[#BFDBF7] bg-[#FFFFFF] px-2.5 py-1 text-xs font-semibold text-[#022B3A] hover:bg-[#E1E5F2]"
                      >
                        Patient
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && claims.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-[#022B3A]/60">
                    No claims found. Create your first cashless claim or ingest documents to get started.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
