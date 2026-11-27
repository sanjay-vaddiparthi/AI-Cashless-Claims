import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, ClipboardCheck, Clock, RefreshCw } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { extractErrorMessage, reviewerApi } from '../services/api';
import type { ReviewerQueueItem } from '../types/api';
import { formatDateTime, formatINR, formatPercent } from '../utils/format';

export const ReviewerQueuePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const includeAllOpen = searchParams.get('include_all_open') === 'true';

  const [items, setItems] = useState<ReviewerQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadQueue = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await reviewerApi.getQueue(includeAllOpen);
      setItems(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQueue();
  }, [includeAllOpen]);

  const toggleAllOpen = () => {
    setSearchParams(includeAllOpen ? {} : { include_all_open: 'true' });
  };

  return (
    <div>
      <PageHeader
        title="Human Reviewer Queue"
        subtitle="Prioritized HITL claims flagged for policy waiting periods, LOS anomalies, inflated billing, or low AI confidence."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Reviewer Queue' },
        ]}
        actions={
          <>
            <button
              type="button"
              onClick={toggleAllOpen}
              className={includeAllOpen ? 'btn-navy' : 'btn-secondary'}
            >
              {includeAllOpen ? 'Showing All Open Claims' : 'Show All Open Claims'}
            </button>
            <button type="button" onClick={loadQueue} disabled={loading} className="btn-secondary">
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </>
        }
      />

      {error && <div className="mb-5 rounded-xl bg-[#022B3A] p-4 text-sm text-[#FFFFFF]">{error}</div>}

      <div className="space-y-4">
        {items.map((item) => (
          <div key={item.claim_id} className="card p-5 transition-all hover:border-[#1F7A8C]">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/reviewer/claims/${item.claim_number}`}
                    className="font-mono text-sm font-extrabold text-[#1F7A8C] hover:underline"
                  >
                    {item.claim_number}
                  </Link>
                  <StatusBadge value={item.stage} variant="stage" />
                  <StatusBadge value={item.priority} variant="priority" />
                  <StatusBadge value={item.overall_decision} variant="decision" />
                </div>

                <div>
                  <h3 className="text-base font-bold text-[#022B3A]">
                    {item.patient_name}{' '}
                    <span className="font-normal text-[#022B3A]/70">
                      — {item.primary_diagnosis || 'Diagnosis pending'}
                    </span>
                  </h3>
                  <p className="text-xs text-[#1F7A8C]">{item.hospital_name || 'Hospital not specified'}</p>
                </div>

                <p className="text-xs font-medium text-[#022B3A]/80">
                  <strong>Pending Action:</strong> {item.pending_action}
                </p>

                {item.ambiguity_reasons.length > 0 && (
                  <div className="rounded-lg bg-[#E1E5F2]/65 p-3">
                    <p className="flex items-center gap-1.5 text-xs font-bold text-[#022B3A]">
                      <AlertTriangle className="h-3.5 w-3.5 text-[#1F7A8C]" />
                      Escalation Flags ({item.ambiguity_reasons.length})
                    </p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-[#022B3A]/80">
                      {item.ambiguity_reasons.map((r, idx) => (
                        <li key={idx}>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="flex shrink-0 flex-col items-start gap-3 lg:items-end">
                <div className="grid grid-cols-2 gap-3 text-xs lg:text-right">
                  <div>
                    <p className="text-[#022B3A]/60">Claimed</p>
                    <p className="text-sm font-extrabold text-[#022B3A]">{formatINR(item.claimed_amount)}</p>
                  </div>
                  <div>
                    <p className="text-[#022B3A]/60">AI Eligible</p>
                    <p className="text-sm font-extrabold text-[#1F7A8C]">{formatINR(item.eligible_amount)}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 text-xs text-[#022B3A]/70">
                  <span>Conf: <strong>{formatPercent(item.confidence_score)}</strong></span>
                  <span>Comp: <strong>{formatPercent(item.completeness_score)}</strong></span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-[#1F7A8C]" />
                    SLA: {formatDateTime(item.sla_deadline)}
                  </span>
                </div>

                <div className="flex gap-2">
                  <Link to={`/claims/${item.claim_number}`} className="btn-secondary py-2 text-xs">
                    Claim Detail
                  </Link>
                  <Link to={`/reviewer/claims/${item.claim_number}`} className="btn-primary py-2 text-xs">
                    <ClipboardCheck className="h-4 w-4" />
                    Adjudicate Claim
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ))}

        {!loading && items.length === 0 && (
          <div className="card p-10 text-center">
            <ClipboardCheck className="mx-auto h-10 w-10 text-[#1F7A8C]" />
            <p className="mt-3 text-base font-bold text-[#022B3A]">Reviewer queue is clear</p>
            <p className="mt-1 text-xs text-[#022B3A]/65">
              No claims currently awaiting HUMAN_REVIEW. Toggle &ldquo;Show All Open Claims&rdquo; to inspect other open packets.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
