import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  History,
  RefreshCw,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage, reviewerApi } from '../services/api';
import type { AuditLog, ClaimDetail } from '../types/api';
import { formatDateTime, formatINR, formatLabel, formatPercent } from '../utils/format';

export const ReviewerAdjudicationPage: React.FC = () => {
  const { claimNumber = '' } = useParams();
  const { user } = useAuth();

  const [claim, setClaim] = useState<ClaimDetail | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [decision, setDecision] = useState<'APPROVE' | 'PARTIAL_APPROVE' | 'QUERY' | 'REJECT'>('PARTIAL_APPROVE');
  const [reviewerName, setReviewerName] = useState(user?.full_name || 'Dr. Meera Nair (Senior Claims Reviewer)');
  const [notes, setNotes] = useState('');
  const [approvedAmount, setApprovedAmount] = useState('');
  const [requestedItems, setRequestedItems] = useState('');
  const [queryTargetOwner, setQueryTargetOwner] = useState<'HOSPITAL_DESK' | 'PATIENT'>('HOSPITAL_DESK');
  const [citedClauses, setCitedClauses] = useState('');

  const loadPacket = async () => {
    setLoading(true);
    setError(null);
    try {
      const [packet, logs] = await Promise.all([
        reviewerApi.getClaimPacket(claimNumber),
        reviewerApi.getAuditTrail(claimNumber),
      ]);
      setClaim(packet);
      setAuditLogs(logs);
      setApprovedAmount(String(packet.eligible_amount || packet.claimed_amount || ''));
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPacket();
  }, [claimNumber]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await reviewerApi.decide(claimNumber, {
        decision,
        reviewer_name: reviewerName.trim() || 'Senior Claims Reviewer',
        notes: notes.trim(),
        approved_amount:
          (decision === 'APPROVE' || decision === 'PARTIAL_APPROVE') && approvedAmount
            ? Number(approvedAmount)
            : null,
        requested_items:
          decision === 'QUERY'
            ? requestedItems
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
            : [],
        query_target_owner: queryTargetOwner,
        cited_clauses: citedClauses
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setClaim(updated);
      const freshLogs = await reviewerApi.getAuditTrail(claimNumber);
      setAuditLogs(freshLogs);
      setNotes('');
      setNotice(`Decision '${formatLabel(decision)}' submitted and logged to immutable audit trail.`);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={`Reviewer Adjudication — ${claimNumber}`}
        subtitle="Inspect AI Copilot findings, clause citations, billing anomalies, and issue an audited human adjudication decision."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Reviewer Queue', to: '/reviewer/queue' },
          { label: claimNumber },
        ]}
        actions={
          <>
            <button type="button" onClick={loadPacket} disabled={loading} className="btn-secondary">
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <Link to={`/claims/${claimNumber}`} className="btn-soft">
              Full Claim Workbench
            </Link>
            <Link to="/reviewer/queue" className="btn-secondary">
              <ArrowLeft className="h-4 w-4" />
              Queue
            </Link>
          </>
        }
      />

      {error && <div className="mb-5 rounded-xl bg-[#022B3A] p-4 text-sm text-[#FFFFFF]">{error}</div>}
      {notice && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-[#1F7A8C] bg-[#BFDBF7]/55 p-4 text-sm font-semibold text-[#022B3A]">
          <CheckCircle2 className="h-4 w-4 text-[#1F7A8C]" />
          {notice}
        </div>
      )}

      {claim && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Evidence & AI Findings (7 cols) */}
          <div className="space-y-6 lg:col-span-7">
            <div className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-[#022B3A]">{claim.patient_name}</h2>
                  <p className="text-xs text-[#1F7A8C]">
                    {claim.hospital_name || '—'} · Policy {claim.policy_number || '—'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <StatusBadge value={claim.stage} variant="stage" />
                  <StatusBadge value={claim.current_owner} variant="owner" />
                  <StatusBadge value={claim.priority} variant="priority" />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-lg bg-[#E1E5F2]/60 p-3">
                  <p className="text-[11px] font-bold text-[#1F7A8C]">Claimed</p>
                  <p className="text-sm font-extrabold text-[#022B3A]">{formatINR(claim.claimed_amount)}</p>
                </div>
                <div className="rounded-lg bg-[#BFDBF7]/50 p-3">
                  <p className="text-[11px] font-bold text-[#1F7A8C]">AI Eligible</p>
                  <p className="text-sm font-extrabold text-[#022B3A]">{formatINR(claim.eligible_amount)}</p>
                </div>
                <div className="rounded-lg bg-[#E1E5F2]/60 p-3">
                  <p className="text-[11px] font-bold text-[#1F7A8C]">Confidence</p>
                  <p className="text-sm font-extrabold text-[#022B3A]">{formatPercent(claim.confidence_score)}</p>
                </div>
                <div className="rounded-lg bg-[#E1E5F2]/60 p-3">
                  <p className="text-[11px] font-bold text-[#1F7A8C]">LOS / ICU</p>
                  <p className="text-sm font-extrabold text-[#022B3A]">
                    {claim.length_of_stay_days ?? '—'}d / {claim.icu_days}d
                  </p>
                </div>
              </div>

              {claim.ambiguity_reasons.length > 0 && (
                <div className="mt-4 rounded-xl bg-[#022B3A] p-4 text-[#FFFFFF]">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-[#BFDBF7]">
                    <AlertTriangle className="h-4 w-4" />
                    Why AI Copilot Escalated This Claim
                  </p>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#E1E5F2]">
                    {claim.ambiguity_reasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Coverage Checks & Billing Anomalies */}
            <div className="card p-5">
              <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-[#1F7A8C]">
                Policy Coverage Checks ({claim.coverage_checks.length})
              </h3>
              <div className="space-y-2">
                {claim.coverage_checks.map((c, i) => (
                  <div key={i} className="flex items-start justify-between gap-3 rounded-lg bg-[#E1E5F2]/45 p-3 text-xs">
                    <div>
                      <span className="font-mono font-bold text-[#1F7A8C]">{c.clause_id}</span>{' '}
                      <span className="font-bold text-[#022B3A]">{c.check_name}</span>
                      <p className="mt-0.5 text-[#022B3A]/75">{c.details}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <StatusBadge value={c.status} variant="decision" />
                      {c.financial_deduction ? (
                        <p className="mt-1 font-bold text-[#022B3A]">-{formatINR(c.financial_deduction)}</p>
                      ) : null}
                    </div>
                  </div>
                ))}
                {claim.coverage_checks.length === 0 && (
                  <p className="text-xs text-[#022B3A]/60">No coverage checks recorded yet.</p>
                )}
              </div>

              {(claim.billing_audit?.anomalies || []).length > 0 && (
                <div className="mt-5">
                  <h3 className="mb-2 text-sm font-bold uppercase tracking-wider text-[#1F7A8C]">
                    Billing Anomalies ({claim.billing_audit.anomalies?.length})
                  </h3>
                  <div className="space-y-2">
                    {claim.billing_audit.anomalies?.map((a, i) => (
                      <div key={i} className="rounded-lg border border-[#BFDBF7] bg-[#FFFFFF] p-3 text-xs">
                        <div className="flex justify-between font-bold text-[#022B3A]">
                          <span>{formatLabel(a.type)}</span>
                          {a.deduction ? <span className="text-[#1F7A8C]">-{formatINR(a.deduction)}</span> : null}
                        </div>
                        <p className="mt-1 text-[#022B3A]/75">{a.details || a.description || a.item}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Immutable Audit Trail */}
            <div className="card p-5">
              <div className="mb-3 flex items-center gap-2">
                <History className="h-4 w-4 text-[#1F7A8C]" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#022B3A]">
                  Immutable Audit Trail ({auditLogs.length})
                </h3>
              </div>
              <div className="space-y-3">
                {auditLogs.map((log) => (
                  <div key={log.id} className="rounded-lg border border-[#BFDBF7]/70 bg-[#E1E5F2]/35 p-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#022B3A]">
                        {formatLabel(log.action)} · <span className="text-[#1F7A8C]">{log.actor_name}</span>
                      </span>
                      <span className="text-[#022B3A]/60">{formatDateTime(log.created_at)}</span>
                    </div>
                    <p className="mt-1 text-[#022B3A]/80">{log.rationale}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Decision Form (5 cols) */}
          <div className="lg:col-span-5">
            <form onSubmit={handleSubmit} className="card sticky top-20 space-y-4 p-6 shadow-elevated">
              <div className="flex items-center gap-2 border-b border-[#E1E5F2] pb-3">
                <ClipboardCheck className="h-5 w-5 text-[#1F7A8C]" />
                <h2 className="text-base font-bold text-[#022B3A]">Issue Adjudication Decision</h2>
              </div>

              <div>
                <label className="label-field">Decision Outcome</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['APPROVE', 'PARTIAL_APPROVE', 'QUERY', 'REJECT'] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setDecision(opt)}
                      className={`rounded-lg border px-3 py-2 text-xs font-bold transition-all ${
                        decision === opt
                          ? 'border-[#022B3A] bg-[#022B3A] text-[#FFFFFF]'
                          : 'border-[#BFDBF7] bg-[#FFFFFF] text-[#022B3A] hover:bg-[#BFDBF7]/40'
                      }`}
                    >
                      {formatLabel(opt)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="label-field">Reviewer Name *</label>
                <input
                  required
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  className="input-field"
                />
              </div>

              {(decision === 'APPROVE' || decision === 'PARTIAL_APPROVE') && (
                <div>
                  <label className="label-field">Approved Amount (INR)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={approvedAmount}
                    onChange={(e) => setApprovedAmount(e.target.value)}
                    placeholder="Override approved amount"
                    className="input-field"
                  />
                </div>
              )}

              {decision === 'QUERY' && (
                <>
                  <div>
                    <label className="label-field">Assign Query Owner</label>
                    <select
                      value={queryTargetOwner}
                      onChange={(e) => setQueryTargetOwner(e.target.value as 'HOSPITAL_DESK' | 'PATIENT')}
                      className="input-field"
                    >
                      <option value="HOSPITAL_DESK">Hospital Insurance Desk</option>
                      <option value="PATIENT">Patient / Policyholder</option>
                    </select>
                  </div>
                  <div>
                    <label className="label-field">Requested Items (comma-separated)</label>
                    <input
                      value={requestedItems}
                      onChange={(e) => setRequestedItems(e.target.value)}
                      placeholder="Chest X-Ray Report, Revised Final Bill"
                      className="input-field"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="label-field">Cited Policy / Clinical Clauses (comma-separated)</label>
                <input
                  value={citedClauses}
                  onChange={(e) => setCitedClauses(e.target.value)}
                  placeholder="CL-4.1, CL-6.12, STG-GI-09"
                  className="input-field"
                />
              </div>

              <div>
                <label className="label-field">Adjudication Rationale & Notes *</label>
                <textarea
                  required
                  minLength={3}
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Document clinical & policy justification for this decision…"
                  className="input-field"
                />
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                <ClipboardCheck className="h-4 w-4" />
                {submitting ? 'Submitting Decision…' : `Submit ${formatLabel(decision)}`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
