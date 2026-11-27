import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Banknote,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  FileText,
  GitBranch,
  HeartHandshake,
  MessageCircleReply,
  Play,
  Receipt,
  RefreshCw,
  Send,
  Stethoscope,
  Trash2,
  X,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { claimsApi, extractErrorMessage } from '../services/api';
import type { ClaimDetail } from '../types/api';
import {
  SUPPORTED_LANGUAGES,
  formatDate,
  formatDateTime,
  formatINR,
  formatLabel,
  formatPercent,
} from '../utils/format';

export const ClaimDetailPage: React.FC = () => {
  const { claimNumber = '' } = useParams();
  const navigate = useNavigate();

  const [claim, setClaim] = useState<ClaimDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Evaluation controls
  const [useLlm, setUseLlm] = useState(true);
  const [evalLang, setEvalLang] = useState('en');

  // Modals
  const [activeModal, setActiveModal] = useState<'edit' | 'discharge' | 'query' | 'settle' | null>(null);

  // Modal state
  const [editForm, setEditForm] = useState({
    patient_name: '',
    policy_number: '',
    hospital_name: '',
    primary_diagnosis: '',
    icd_code: '',
    admission_date: '',
    discharge_date: '',
    icu_days: '0',
    claimed_amount: '0',
    priority: 'NORMAL',
    preferred_language: 'en',
  });

  const [dischargeForm, setDischargeForm] = useState({
    discharge_date: new Date().toISOString().slice(0, 10),
    icu_days: '0',
    final_bill_amount: '',
    submitted_by: 'Hospital Insurance Desk',
    notes: 'Final discharge summary and itemized bill submitted for cashless discharge approval.',
  });

  const [queryForm, setQueryForm] = useState({
    responder_type: 'HOSPITAL' as 'HOSPITAL' | 'PATIENT',
    responder_name: 'Hospital Insurance Desk',
    response_notes: '',
    auto_reevaluate: true,
    use_llm: true,
  });

  const [settleForm, setSettleForm] = useState({
    utr_reference: '',
    settled_amount: '',
    settled_by: 'TPA Settlement Desk',
    notes: 'Cashless claim settled with network hospital.',
  });

  const loadClaim = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await claimsApi.getDetail(claimNumber);
      setClaim(data);
      setEvalLang(data.preferred_language || 'en');
      setEditForm({
        patient_name: data.patient_name || '',
        policy_number: data.policy_number || '',
        hospital_name: data.hospital_name || '',
        primary_diagnosis: data.primary_diagnosis || '',
        icd_code: data.icd_code || '',
        admission_date: data.admission_date || '',
        discharge_date: data.discharge_date || '',
        icu_days: String(data.icu_days || 0),
        claimed_amount: String(data.claimed_amount || 0),
        priority: data.priority || 'NORMAL',
        preferred_language: data.preferred_language || 'en',
      });
      setDischargeForm((prev) => ({
        ...prev,
        discharge_date: data.discharge_date || prev.discharge_date,
        icu_days: String(data.icu_days || 0),
        final_bill_amount: data.claimed_amount ? String(data.claimed_amount) : '',
      }));
      setSettleForm((prev) => ({
        ...prev,
        settled_amount: String(data.approved_amount || data.eligible_amount || ''),
      }));
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClaim();
  }, [claimNumber]);

  const handleEvaluate = async () => {
    setBusyAction('evaluate');
    setError(null);
    setNotice(null);
    try {
      const updated = await claimsApi.evaluate(claimNumber, {
        use_llm: useLlm,
        target_language: evalLang,
      });
      setClaim(updated);
      setNotice(`AI Copilot evaluation completed — Stage: ${formatLabel(updated.stage)} (Confidence: ${formatPercent(updated.confidence_score)}).`);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('edit');
    setError(null);
    try {
      const updated = await claimsApi.update(claimNumber, {
        patient_name: editForm.patient_name || undefined,
        policy_number: editForm.policy_number || undefined,
        hospital_name: editForm.hospital_name || undefined,
        primary_diagnosis: editForm.primary_diagnosis || undefined,
        icd_code: editForm.icd_code || undefined,
        admission_date: editForm.admission_date || null,
        discharge_date: editForm.discharge_date || null,
        icu_days: Number(editForm.icu_days || 0),
        claimed_amount: Number(editForm.claimed_amount || 0),
        priority: editForm.priority,
        preferred_language: editForm.preferred_language,
      });
      setClaim(updated);
      setActiveModal(null);
      setNotice('Claim metadata updated and logged in audit trail.');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleDischargeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('discharge');
    setError(null);
    try {
      const updated = await claimsApi.submitDischarge(claimNumber, {
        discharge_date: dischargeForm.discharge_date,
        icu_days: Number(dischargeForm.icu_days || 0),
        final_bill_amount: dischargeForm.final_bill_amount ? Number(dischargeForm.final_bill_amount) : null,
        submitted_by: dischargeForm.submitted_by,
        notes: dischargeForm.notes,
      });
      setClaim(updated);
      setActiveModal(null);
      setNotice('Claim transitioned to Discharge Submitted stage.');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleRespondQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('query');
    setError(null);
    try {
      const updated = await claimsApi.respondQuery(claimNumber, queryForm);
      setClaim(updated);
      setActiveModal(null);
      setQueryForm((prev) => ({ ...prev, response_notes: '' }));
      setNotice('Query response recorded and claim re-routed to AI Copilot.');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleSettle = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('settle');
    setError(null);
    try {
      const updated = await claimsApi.settle(claimNumber, {
        utr_reference: settleForm.utr_reference.trim(),
        settled_amount: settleForm.settled_amount ? Number(settleForm.settled_amount) : null,
        settled_by: settleForm.settled_by,
        notes: settleForm.notes,
      });
      setClaim(updated);
      setActiveModal(null);
      setNotice(`Claim settled via UTR ${settleForm.utr_reference.trim()}.`);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete claim ${claimNumber}? This removes all documents, audit logs, and vector chunks.`)) return;
    try {
      await claimsApi.remove(claimNumber);
      navigate('/claims');
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  if (loading && !claim) {
    return (
      <div className="card p-10 text-center text-sm text-[#022B3A]/65">
        Loading claim packet {claimNumber}…
      </div>
    );
  }

  if (!claim) {
    return (
      <div className="card p-10 text-center">
        <p className="text-base font-bold text-[#022B3A]">Claim not found</p>
        {error && <p className="mt-1 text-sm text-[#1F7A8C]">{error}</p>}
        <Link to="/claims" className="btn-primary mt-4">
          Back to Claims Directory
        </Link>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={`${claim.claim_number} — ${claim.patient_name}`}
        subtitle={`${claim.hospital_name || 'Hospital pending'} · Policy ${claim.policy_number || 'Unlinked'} · ${claim.primary_diagnosis || 'Diagnosis pending'}`}
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Claims', to: '/claims' },
          { label: claim.claim_number },
        ]}
        actions={
          <>
            <button type="button" onClick={loadClaim} className="btn-secondary">
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button type="button" onClick={() => setActiveModal('edit')} className="btn-secondary">
              <Edit3 className="h-4 w-4" />
              Edit Metadata
            </button>
            <button type="button" onClick={handleDelete} className="btn-danger">
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          </>
        }
      />

      {/* Sub-Navigation Tabs with Clean URLs */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-[#BFDBF7] pb-3">
        <Link to={`/claims/${claim.claim_number}`} className="btn-navy py-2 text-xs">
          <FileText className="h-3.5 w-3.5" />
          Copilot Workbench
        </Link>
        <Link to={`/claims/${claim.claim_number}/documents`} className="btn-secondary py-2 text-xs">
          <Receipt className="h-3.5 w-3.5" />
          Documents ({claim.documents.length})
        </Link>
        <Link to={`/claims/${claim.claim_number}/journey`} className="btn-secondary py-2 text-xs">
          <GitBranch className="h-3.5 w-3.5" />
          Journey Tracker
        </Link>
        <Link to={`/claims/${claim.claim_number}/patient-update`} className="btn-secondary py-2 text-xs">
          <HeartHandshake className="h-3.5 w-3.5" />
          Patient Update
        </Link>
        <Link to={`/reviewer/claims/${claim.claim_number}`} className="btn-soft py-2 text-xs">
          <ClipboardCheck className="h-3.5 w-3.5" />
          Reviewer Adjudication
        </Link>
      </div>

      {error && <div className="mb-5 rounded-xl bg-[#022B3A] p-4 text-sm text-[#FFFFFF]">{error}</div>}
      {notice && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-[#1F7A8C] bg-[#BFDBF7]/50 p-4 text-sm font-semibold text-[#022B3A]">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1F7A8C]" />
          {notice}
        </div>
      )}

      {/* AI Copilot Action Bar & Lifecycle Controls */}
      <div className="card mb-6 bg-[#022B3A] p-5 text-[#FFFFFF]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge value={claim.stage} variant="stage" />
              <StatusBadge value={claim.current_owner} variant="owner" />
              <StatusBadge value={claim.priority} variant="priority" />
              <span className="rounded-full bg-[#1F7A8C]/30 px-2.5 py-0.5 text-xs font-semibold text-[#BFDBF7]">
                {formatLabel(claim.claim_type)}
              </span>
            </div>
            <p className="mt-2.5 text-sm font-semibold text-[#FFFFFF]">Next Action: {claim.pending_action}</p>
            {claim.delay_reason && (
              <p className="mt-1 text-xs text-[#BFDBF7]">Delay Reason: {claim.delay_reason}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F7A8C]/25 px-3 py-2 text-xs font-medium text-[#E1E5F2]">
              <input
                type="checkbox"
                checked={useLlm}
                onChange={(e) => setUseLlm(e.target.checked)}
                className="rounded accent-[#1F7A8C]"
              />
              Use Xkiro LLM
            </label>
            <select
              value={evalLang}
              onChange={(e) => setEvalLang(e.target.value)}
              className="rounded-lg border border-[#1F7A8C] bg-[#022B3A] px-2.5 py-2 text-xs font-semibold text-[#FFFFFF]"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.code.toUpperCase()}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleEvaluate}
              disabled={busyAction === 'evaluate'}
              className="btn-primary border border-[#BFDBF7]/30"
            >
              <Play className="h-4 w-4" />
              {busyAction === 'evaluate' ? 'Evaluating…' : 'Run AI Copilot Evaluation'}
            </button>
          </div>
        </div>

        {/* Lifecycle Transitions Strip */}
        <div className="mt-4 flex flex-wrap gap-2 border-t border-[#1F7A8C]/35 pt-4">
          <button
            type="button"
            onClick={() => setActiveModal('discharge')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFFFFF]/10 px-3 py-1.5 text-xs font-semibold text-[#E1E5F2] hover:bg-[#1F7A8C]"
          >
            <Send className="h-3.5 w-3.5" />
            Submit Discharge Packet
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('query')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFFFFF]/10 px-3 py-1.5 text-xs font-semibold text-[#E1E5F2] hover:bg-[#1F7A8C]"
          >
            <MessageCircleReply className="h-3.5 w-3.5" />
            Respond to Open Query
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('settle')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#BFDBF7] px-3 py-1.5 text-xs font-bold text-[#022B3A] hover:bg-[#FFFFFF]"
          >
            <Banknote className="h-3.5 w-3.5" />
            Settle Approved Claim (UTR)
          </button>
        </div>
      </div>

      {/* Financials & Scores */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: 'Claimed Amount', val: formatINR(claim.claimed_amount) },
          { label: 'Eligible Amount', val: formatINR(claim.eligible_amount) },
          { label: 'Approved Amount', val: formatINR(claim.approved_amount) },
          { label: 'Deducted Amount', val: formatINR(claim.deducted_amount) },
          { label: 'Patient Payable', val: formatINR(claim.patient_payable_amount) },
        ].map((box) => (
          <div key={box.label} className="card p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#022B3A]/60">{box.label}</p>
            <p className="mt-1.5 text-xl font-extrabold text-[#022B3A]">{box.val}</p>
          </div>
        ))}
      </div>

      {/* Context + Scores Grid */}
      <div className="mb-6 grid gap-6 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h2 className="mb-4 text-base font-bold text-[#022B3A]">Patient & Hospitalization Summary</h2>
          <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {[
              ['Patient', `${claim.patient_name} (${claim.patient_age ?? '—'}Y / ${claim.patient_gender ?? '—'})`],
              ['Phone', claim.patient_phone || '—'],
              ['Policy Number', claim.policy_number || '—'],
              ['Hospital', claim.hospital_name || '—'],
              ['Admission Date', formatDate(claim.admission_date)],
              ['Discharge Date', formatDate(claim.discharge_date)],
              ['Length of Stay', claim.length_of_stay_days != null ? `${claim.length_of_stay_days} day(s)` : '—'],
              ['ICU Days', `${claim.icu_days} day(s)`],
              ['ICD-10 / Diagnosis', `${claim.icd_code || '—'} · ${claim.primary_diagnosis || '—'}`],
              ['Procedures', claim.procedures?.length ? claim.procedures.join(', ') : '—'],
              ['SLA Deadline', formatDateTime(claim.sla_deadline)],
              ['Overall AI Decision', formatLabel(claim.overall_decision)],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg bg-[#E1E5F2]/50 p-3">
                <dt className="text-[11px] font-bold uppercase tracking-wider text-[#1F7A8C]">{k}</dt>
                <dd className="mt-1 font-semibold text-[#022B3A]">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="card flex flex-col justify-between p-5">
          <div>
            <h2 className="mb-4 text-base font-bold text-[#022B3A]">AI Confidence & Completeness</h2>
            <div className="space-y-4">
              <div>
                <div className="mb-1 flex justify-between text-xs font-bold">
                  <span>Confidence Score</span>
                  <span className="text-[#1F7A8C]">{formatPercent(claim.confidence_score)}</span>
                </div>
                <div className="h-2.5 rounded-full bg-[#E1E5F2]">
                  <div
                    className="h-full rounded-full bg-[#1F7A8C]"
                    style={{ width: `${Math.round((claim.confidence_score || 0) * 100)}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="mb-1 flex justify-between text-xs font-bold">
                  <span>Completeness Score</span>
                  <span className="text-[#022B3A]">{formatPercent(claim.completeness_score)}</span>
                </div>
                <div className="h-2.5 rounded-full bg-[#E1E5F2]">
                  <div
                    className="h-full rounded-full bg-[#022B3A]"
                    style={{ width: `${Math.round((claim.completeness_score || 0) * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            {claim.missing_documents.length > 0 && (
              <div className="mt-4 rounded-lg border border-[#1F7A8C]/40 bg-[#BFDBF7]/45 p-3">
                <p className="text-xs font-bold text-[#022B3A]">Missing Documents ({claim.missing_documents.length})</p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#022B3A]/85">
                  {claim.missing_documents.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </div>
            )}

            {claim.ambiguity_reasons.length > 0 && (
              <div className="mt-3 rounded-lg bg-[#022B3A] p-3 text-[#FFFFFF]">
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#BFDBF7]">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  HITL Escalation Triggers
                </p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#E1E5F2]">
                  {claim.ambiguity_reasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {claim.reviewer_decision && (
            <div className="mt-4 rounded-lg border border-[#1F7A8C] bg-[#E1E5F2]/70 p-3 text-xs">
              <p className="font-bold text-[#022B3A]">
                Reviewer Decision: {formatLabel(claim.reviewer_decision)}
              </p>
              <p className="mt-0.5 text-[#022B3A]/75">{claim.reviewer_notes}</p>
              <p className="mt-1 text-[11px] text-[#1F7A8C]">
                By {claim.reviewed_by} · {formatDateTime(claim.reviewed_at)}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Policy Coverage Checks */}
      <div className="card mb-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E1E5F2] px-5 py-4">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-[#1F7A8C]" />
            <h2 className="text-base font-bold text-[#022B3A]">
              Policy Coverage Engine & Clause Citations ({claim.coverage_checks.length})
            </h2>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#E1E5F2]/70 text-xs font-bold uppercase tracking-wider text-[#022B3A]/75">
              <tr>
                <th className="px-5 py-3">Clause</th>
                <th className="px-5 py-3">Check</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Details</th>
                <th className="px-5 py-3 text-right">Deduction</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E1E5F2]">
              {claim.coverage_checks.map((chk, idx) => (
                <tr key={idx}>
                  <td className="px-5 py-3 font-mono text-xs font-bold text-[#1F7A8C]">{chk.clause_id}</td>
                  <td className="px-5 py-3 font-semibold text-[#022B3A]">{chk.check_name}</td>
                  <td className="px-5 py-3">
                    <StatusBadge value={chk.status} variant="decision" />
                  </td>
                  <td className="px-5 py-3 text-xs text-[#022B3A]/80">{chk.details}</td>
                  <td className="px-5 py-3 text-right font-semibold text-[#022B3A]">
                    {chk.financial_deduction ? formatINR(chk.financial_deduction) : '—'}
                  </td>
                </tr>
              ))}
              {claim.coverage_checks.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-xs text-[#022B3A]/60">
                    Run AI Copilot Evaluation above to generate deterministic policy coverage checks & citations.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Clinical Validation + Billing Audit */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <div className="mb-4 flex items-center gap-2">
            <Stethoscope className="h-5 w-5 text-[#1F7A8C]" />
            <h2 className="text-base font-bold text-[#022B3A]">Clinical Necessity & LOS Validation</h2>
          </div>
          {claim.clinical_validation && Object.keys(claim.clinical_validation).length > 0 ? (
            <div className="space-y-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge value={String(claim.clinical_validation.los_status || 'PENDING')} variant="decision" />
                {claim.clinical_validation.guideline_clause && (
                  <span className="rounded-md bg-[#E1E5F2] px-2.5 py-1 font-mono text-xs font-bold text-[#022B3A]">
                    {claim.clinical_validation.guideline_clause}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-[#E1E5F2]/50 p-3">
                  <p className="font-bold text-[#1F7A8C]">Matched Guideline</p>
                  <p className="mt-1 font-semibold text-[#022B3A]">
                    {claim.clinical_validation.matched_guideline || '—'}
                  </p>
                </div>
                <div className="rounded-lg bg-[#E1E5F2]/50 p-3">
                  <p className="font-bold text-[#1F7A8C]">Expected vs Actual LOS</p>
                  <p className="mt-1 font-semibold text-[#022B3A]">
                    {claim.clinical_validation.expected_los_range || '—'} (Actual:{' '}
                    {claim.clinical_validation.actual_los_days ?? claim.length_of_stay_days ?? '—'}d)
                  </p>
                </div>
              </div>
              {claim.clinical_validation.clinical_notes && (
                <p className="rounded-lg border border-[#BFDBF7] bg-[#FFFFFF] p-3 text-xs leading-relaxed text-[#022B3A]/80">
                  {String(claim.clinical_validation.clinical_notes)}
                </p>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#022B3A]/60">No clinical validation run yet.</p>
          )}
        </div>

        <div className="card p-5">
          <div className="mb-4 flex items-center gap-2">
            <Receipt className="h-5 w-5 text-[#1F7A8C]" />
            <h2 className="text-base font-bold text-[#022B3A]">Billing Auditor & Anomaly Detection</h2>
          </div>
          {claim.billing_audit && Object.keys(claim.billing_audit).length > 0 ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <StatusBadge value={String(claim.billing_audit.status || 'AUDITED')} variant="decision" />
                <span className="text-xs font-bold text-[#022B3A]">
                  Audit Deductions: {formatINR(claim.billing_audit.total_deductions)}
                </span>
              </div>
              {(claim.billing_audit.anomalies || []).length > 0 ? (
                <div className="space-y-2">
                  {(claim.billing_audit.anomalies || []).map((a, idx) => (
                    <div key={idx} className="rounded-lg border border-[#BFDBF7] bg-[#E1E5F2]/50 p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#022B3A]">{formatLabel(a.type)}</span>
                        {a.deduction ? (
                          <span className="font-bold text-[#1F7A8C]">-{formatINR(a.deduction)}</span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-[#022B3A]/80">{a.details || a.description || a.item}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-lg bg-[#BFDBF7]/40 p-3 text-xs font-semibold text-[#022B3A]">
                  No billing inflation, duplicates, or cross-document mismatches detected.
                </p>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#022B3A]/60">No billing audit run yet.</p>
          )}
        </div>
      </div>

      {/* Modals */}
      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#022B3A]/65 p-4 backdrop-blur-xs">
          <div className="card max-h-[90vh] w-full max-w-xl overflow-y-auto p-6 shadow-elevated">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#022B3A]">
                {activeModal === 'edit' && 'Edit Claim Metadata'}
                {activeModal === 'discharge' && 'Submit Discharge Packet'}
                {activeModal === 'query' && 'Respond to Open Query'}
                {activeModal === 'settle' && 'Settle Approved Cashless Claim'}
              </h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-lg p-1 text-[#022B3A]/60 hover:bg-[#E1E5F2]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {activeModal === 'edit' && (
              <form onSubmit={handleEditSave} className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label-field">Patient Name</label>
                    <input
                      className="input-field"
                      value={editForm.patient_name}
                      onChange={(e) => setEditForm({ ...editForm, patient_name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label-field">Policy Number</label>
                    <input
                      className="input-field"
                      value={editForm.policy_number}
                      onChange={(e) => setEditForm({ ...editForm, policy_number: e.target.value })}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label-field">Hospital Name</label>
                    <input
                      className="input-field"
                      value={editForm.hospital_name}
                      onChange={(e) => setEditForm({ ...editForm, hospital_name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label-field">Primary Diagnosis</label>
                    <input
                      className="input-field"
                      value={editForm.primary_diagnosis}
                      onChange={(e) => setEditForm({ ...editForm, primary_diagnosis: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label-field">ICD-10 Code</label>
                    <input
                      className="input-field"
                      value={editForm.icd_code}
                      onChange={(e) => setEditForm({ ...editForm, icd_code: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label-field">Admission Date</label>
                    <input
                      type="date"
                      className="input-field"
                      value={editForm.admission_date}
                      onChange={(e) => setEditForm({ ...editForm, admission_date: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label-field">Discharge Date</label>
                    <input
                      type="date"
                      className="input-field"
                      value={editForm.discharge_date}
                      onChange={(e) => setEditForm({ ...editForm, discharge_date: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label-field">ICU Days</label>
                    <input
                      type="number"
                      min={0}
                      className="input-field"
                      value={editForm.icu_days}
                      onChange={(e) => setEditForm({ ...editForm, icu_days: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label-field">Claimed Amount (INR)</label>
                    <input
                      type="number"
                      min={0}
                      className="input-field"
                      value={editForm.claimed_amount}
                      onChange={(e) => setEditForm({ ...editForm, claimed_amount: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label-field">Priority</label>
                    <select
                      className="input-field"
                      value={editForm.priority}
                      onChange={(e) => setEditForm({ ...editForm, priority: e.target.value })}
                    >
                      <option value="LOW">Low</option>
                      <option value="NORMAL">Normal</option>
                      <option value="HIGH">High</option>
                      <option value="URGENT">Urgent</option>
                    </select>
                  </div>
                  <div>
                    <label className="label-field">Preferred Language</label>
                    <select
                      className="input-field"
                      value={editForm.preferred_language}
                      onChange={(e) => setEditForm({ ...editForm, preferred_language: e.target.value })}
                    >
                      {SUPPORTED_LANGUAGES.map((l) => (
                        <option key={l.code} value={l.code}>
                          {l.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-3">
                  <button type="button" onClick={() => setActiveModal(null)} className="btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" disabled={busyAction === 'edit'} className="btn-primary">
                    {busyAction === 'edit' ? 'Saving…' : 'Save Changes'}
                  </button>
                </div>
              </form>
            )}

            {activeModal === 'discharge' && (
              <form onSubmit={handleDischargeSubmit} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label-field">Discharge Date *</label>
                    <input
                      type="date"
                      required
                      className="input-field"
                      value={dischargeForm.discharge_date}
                      onChange={(e) => setDischargeForm({ ...dischargeForm, discharge_date: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label-field">ICU Days</label>
                    <input
                      type="number"
                      min={0}
                      className="input-field"
                      value={dischargeForm.icu_days}
                      onChange={(e) => setDischargeForm({ ...dischargeForm, icu_days: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label-field">Final Bill Amount (INR)</label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      className="input-field"
                      value={dischargeForm.final_bill_amount}
                      onChange={(e) => setDischargeForm({ ...dischargeForm, final_bill_amount: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label-field">Submitted By</label>
                    <input
                      className="input-field"
                      value={dischargeForm.submitted_by}
                      onChange={(e) => setDischargeForm({ ...dischargeForm, submitted_by: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <label className="label-field">Discharge Notes</label>
                  <textarea
                    rows={3}
                    className="input-field"
                    value={dischargeForm.notes}
                    onChange={(e) => setDischargeForm({ ...dischargeForm, notes: e.target.value })}
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setActiveModal(null)} className="btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" disabled={busyAction === 'discharge'} className="btn-primary">
                    {busyAction === 'discharge' ? 'Submitting…' : 'Submit Discharge'}
                  </button>
                </div>
              </form>
            )}

            {activeModal === 'query' && (
              <form onSubmit={handleRespondQuery} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label-field">Responder Type</label>
                    <select
                      className="input-field"
                      value={queryForm.responder_type}
                      onChange={(e) =>
                        setQueryForm({ ...queryForm, responder_type: e.target.value as 'HOSPITAL' | 'PATIENT' })
                      }
                    >
                      <option value="HOSPITAL">Hospital Desk</option>
                      <option value="PATIENT">Patient</option>
                    </select>
                  </div>
                  <div>
                    <label className="label-field">Responder Name</label>
                    <input
                      required
                      className="input-field"
                      value={queryForm.responder_name}
                      onChange={(e) => setQueryForm({ ...queryForm, responder_name: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <label className="label-field">Response & Clarification Notes *</label>
                  <textarea
                    required
                    minLength={3}
                    rows={4}
                    className="input-field"
                    placeholder="Provide clarification details or confirm missing documents uploaded…"
                    value={queryForm.response_notes}
                    onChange={(e) => setQueryForm({ ...queryForm, response_notes: e.target.value })}
                  />
                </div>
                <div className="flex flex-wrap gap-4 text-xs font-semibold text-[#022B3A]">
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={queryForm.auto_reevaluate}
                      onChange={(e) => setQueryForm({ ...queryForm, auto_reevaluate: e.target.checked })}
                    />
                    Auto re-evaluate with AI Copilot
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={queryForm.use_llm}
                      onChange={(e) => setQueryForm({ ...queryForm, use_llm: e.target.checked })}
                    />
                    Invoke Xkiro LLM
                  </label>
                </div>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setActiveModal(null)} className="btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" disabled={busyAction === 'query'} className="btn-primary">
                    {busyAction === 'query' ? 'Submitting…' : 'Submit Query Response'}
                  </button>
                </div>
              </form>
            )}

            {activeModal === 'settle' && (
              <form onSubmit={handleSettle} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label-field">UTR Reference *</label>
                    <input
                      required
                      minLength={3}
                      placeholder="UTR202611280001"
                      className="input-field"
                      value={settleForm.utr_reference}
                      onChange={(e) => setSettleForm({ ...settleForm, utr_reference: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label-field">Settled Amount (INR)</label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      className="input-field"
                      value={settleForm.settled_amount}
                      onChange={(e) => setSettleForm({ ...settleForm, settled_amount: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <label className="label-field">Settled By</label>
                  <input
                    className="input-field"
                    value={settleForm.settled_by}
                    onChange={(e) => setSettleForm({ ...settleForm, settled_by: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label-field">Settlement Notes</label>
                  <textarea
                    rows={3}
                    className="input-field"
                    value={settleForm.notes}
                    onChange={(e) => setSettleForm({ ...settleForm, notes: e.target.value })}
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setActiveModal(null)} className="btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" disabled={busyAction === 'settle'} className="btn-primary">
                    {busyAction === 'settle' ? 'Settling…' : 'Confirm Settlement'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
