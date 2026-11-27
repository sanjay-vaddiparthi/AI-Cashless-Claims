import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Clock, RefreshCw, Shield } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { claimsApi, extractErrorMessage } from '../services/api';
import type { ClaimStatusJourney } from '../types/api';
import { formatDateTime, formatLabel, formatPercent } from '../utils/format';

const JOURNEY_STEPS = [
  { key: 'PRE_AUTH_SUBMITTED', label: 'Pre-Auth / Intake' },
  { key: 'DISCHARGE_SUBMITTED', label: 'Discharge Packet' },
  { key: 'AI_TRIAGE', label: 'AI Copilot Triage' },
  { key: 'HUMAN_REVIEW', label: 'Review / Query' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'SETTLED', label: 'Settled (UTR)' },
];

function getStepIndex(stage: string): number {
  const s = stage.toUpperCase();
  if (s === 'PRE_AUTH_SUBMITTED') return 0;
  if (s === 'DISCHARGE_SUBMITTED') return 1;
  if (s === 'AI_TRIAGE') return 2;
  if (s === 'HUMAN_REVIEW' || s === 'QUERY_RAISED') return 3;
  if (s === 'PRE_AUTH_APPROVED' || s === 'DISCHARGE_APPROVED') return 4;
  if (s === 'SETTLED') return 5;
  return 3;
}

export const ClaimJourneyPage: React.FC = () => {
  const { claimNumber = '' } = useParams();
  const [journey, setJourney] = useState<ClaimStatusJourney | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadJourney = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await claimsApi.getStatus(claimNumber);
      setJourney(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJourney();
  }, [claimNumber]);

  const currentStep = journey ? getStepIndex(journey.stage) : 0;

  return (
    <div>
      <PageHeader
        title={`Claim Journey Tracker — ${claimNumber}`}
        subtitle="Live ownership, pending actions, SLA status, and immutable chronological audit timeline."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Claims', to: '/claims' },
          { label: claimNumber, to: `/claims/${claimNumber}` },
          { label: 'Journey' },
        ]}
        actions={
          <>
            <button type="button" onClick={loadJourney} disabled={loading} className="btn-secondary">
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <Link to={`/claims/${claimNumber}/patient-update`} className="btn-soft">
              Patient Update
            </Link>
            <Link to={`/claims/${claimNumber}`} className="btn-primary">
              <ArrowLeft className="h-4 w-4" />
              Workbench
            </Link>
          </>
        }
      />

      {error && <div className="mb-5 rounded-xl bg-[#022B3A] p-4 text-sm text-[#FFFFFF]">{error}</div>}

      {journey && (
        <div className="space-y-6">
          {/* Progress Stepper */}
          <div className="card p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge value={journey.stage} variant="stage" />
                <StatusBadge value={journey.current_owner} variant="owner" />
                <StatusBadge value={journey.priority} variant="priority" />
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F7A8C]">
                <Clock className="h-4 w-4" />
                SLA Deadline: {formatDateTime(journey.sla_deadline)}
              </span>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-6">
              {JOURNEY_STEPS.map((step, idx) => {
                const completed = idx < currentStep;
                const active = idx === currentStep;
                return (
                  <div
                    key={step.key}
                    className={`rounded-xl border p-3 text-center transition-all ${
                      active
                        ? 'border-[#1F7A8C] bg-[#1F7A8C] text-[#FFFFFF]'
                        : completed
                          ? 'border-[#1F7A8C]/40 bg-[#BFDBF7]/55 text-[#022B3A]'
                          : 'border-[#E1E5F2] bg-[#E1E5F2]/40 text-[#022B3A]/50'
                    }`}
                  >
                    <p className="text-[11px] font-bold">Step {idx + 1}</p>
                    <p className="mt-1 text-xs font-bold">{step.label}</p>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-3">
              <div className="rounded-xl bg-[#E1E5F2]/60 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#1F7A8C]">Pending Action</p>
                <p className="mt-1 text-sm font-bold text-[#022B3A]">{journey.pending_action}</p>
              </div>
              <div className="rounded-xl bg-[#E1E5F2]/60 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#1F7A8C]">Delay Reason</p>
                <p className="mt-1 text-sm font-medium text-[#022B3A]">
                  {journey.delay_reason || 'No active delays reported.'}
                </p>
              </div>
              <div className="rounded-xl bg-[#022B3A] p-4 text-[#FFFFFF]">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#BFDBF7]">Copilot Assessment</p>
                <p className="mt-1 text-sm font-bold">{formatLabel(journey.overall_decision)}</p>
                <p className="mt-1 text-xs text-[#BFDBF7]">
                  Confidence {formatPercent(journey.confidence_score)} · Completeness {formatPercent(journey.completeness_score)}
                </p>
              </div>
            </div>

            {journey.missing_documents.length > 0 && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#1F7A8C]/40 bg-[#BFDBF7]/45 p-4 text-xs text-[#022B3A]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#1F7A8C]" />
                <div>
                  <p className="font-bold">Missing Documents Blocking Fast Approval:</p>
                  <p className="mt-1">{journey.missing_documents.join(' · ')}</p>
                </div>
              </div>
            )}
          </div>

          {/* Chronological Audit Timeline */}
          <div className="card p-6">
            <div className="mb-5 flex items-center gap-2">
              <Shield className="h-5 w-5 text-[#1F7A8C]" />
              <h2 className="text-base font-bold text-[#022B3A]">
                Immutable Audit Timeline ({journey.timeline.length} events)
              </h2>
            </div>

            <div className="relative space-y-5 border-l-2 border-[#BFDBF7] pl-6">
              {journey.timeline.map((log) => (
                <div key={log.id} className="relative rounded-xl border border-[#BFDBF7]/70 bg-[#E1E5F2]/35 p-4">
                  <span className="absolute -left-[33px] top-4 flex h-4 w-4 items-center justify-center rounded-full bg-[#1F7A8C] ring-4 ring-[#FFFFFF]">
                    <CheckCircle2 className="h-2.5 w-2.5 text-[#FFFFFF]" />
                  </span>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#022B3A]">{formatLabel(log.action)}</span>
                      <StatusBadge value={log.actor_type} variant="owner" />
                      <span className="text-xs font-medium text-[#1F7A8C]">{log.actor_name}</span>
                    </div>
                    <span className="text-xs text-[#022B3A]/60">{formatDateTime(log.created_at)}</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#022B3A]/85">{log.rationale}</p>
                  {(log.previous_stage || log.new_stage) && (
                    <p className="mt-2 font-mono text-[11px] text-[#1F7A8C]">
                      Stage: {log.previous_stage || 'START'} → {log.new_stage || '—'} | Owner: {log.previous_owner || '—'} → {log.new_owner || '—'}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
