import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Globe2, HeartHandshake, MessageSquare, RefreshCw } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { claimsApi, extractErrorMessage } from '../services/api';
import type { PatientUpdate } from '../types/api';
import { SUPPORTED_LANGUAGES, formatINR } from '../utils/format';

export const PatientUpdatePage: React.FC = () => {
  const { claimNumber = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const language = searchParams.get('lang') || 'en';

  const [update, setUpdate] = useState<PatientUpdate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadUpdate = async (lang: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await claimsApi.getPatientUpdate(claimNumber, lang);
      setUpdate(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUpdate(language);
  }, [claimNumber, language]);

  const handleLanguageChange = (nextLang: string) => {
    setSearchParams({ lang: nextLang });
  };

  return (
    <div>
      <PageHeader
        title={`Patient-Friendly Update — ${claimNumber}`}
        subtitle="Plain-language coverage summary, estimated out-of-pocket payable, and localized translations."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Claims', to: '/claims' },
          { label: claimNumber, to: `/claims/${claimNumber}` },
          { label: 'Patient Update' },
        ]}
        actions={
          <>
            <Link to={`/assistant?claim=${encodeURIComponent(claimNumber)}`} className="btn-soft">
              <MessageSquare className="h-4 w-4" />
              Ask Voice/Chat Assistant
            </Link>
            <Link to={`/claims/${claimNumber}`} className="btn-secondary">
              <ArrowLeft className="h-4 w-4" />
              Back to Claim
            </Link>
          </>
        }
      />

      {/* Language Bar */}
      <div className="card mb-6 flex flex-wrap items-center justify-between gap-4 p-4">
        <div className="flex items-center gap-2 text-sm font-bold text-[#022B3A]">
          <Globe2 className="h-5 w-5 text-[#1F7A8C]" />
          Select Patient Language
        </div>
        <div className="flex flex-wrap gap-2">
          {SUPPORTED_LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => handleLanguageChange(l.code)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                language === l.code
                  ? 'bg-[#1F7A8C] text-[#FFFFFF]'
                  : 'border border-[#BFDBF7] bg-[#FFFFFF] text-[#022B3A] hover:bg-[#BFDBF7]/45'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="mb-5 rounded-xl bg-[#022B3A] p-4 text-sm text-[#FFFFFF]">{error}</div>}

      {loading && (
        <div className="card flex items-center justify-center gap-2 p-10 text-sm text-[#1F7A8C]">
          <RefreshCw className="h-4 w-4 animate-spin" />
          Preparing plain-language update in {language.toUpperCase()}…
        </div>
      )}

      {!loading && update && (
        <div className="space-y-6">
          {/* Plain Language Hero Card */}
          <div className="card overflow-hidden">
            <div className="bg-[#022B3A] px-6 py-4 text-[#FFFFFF]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <HeartHandshake className="h-5 w-5 text-[#BFDBF7]" />
                  <h2 className="text-base font-bold">Hello, {update.patient_name}</h2>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge value={update.stage} variant="stage" />
                  <StatusBadge value={update.current_owner} variant="owner" />
                </div>
              </div>
            </div>
            <div className="p-6">
              <p className="text-base leading-relaxed text-[#022B3A] whitespace-pre-line">
                {update.plain_language_update}
              </p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-[#E1E5F2]/60 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#1F7A8C]">Next Step</p>
                  <p className="mt-1 text-sm font-semibold text-[#022B3A]">{update.pending_action}</p>
                </div>
                <div className="rounded-xl bg-[#E1E5F2]/60 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#1F7A8C]">Current Delay / Hold</p>
                  <p className="mt-1 text-sm font-medium text-[#022B3A]">
                    {update.delay_reason || 'No active hold — processing normally.'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Financial Breakdown */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="card p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#022B3A]/65">Total Hospital Bill</p>
              <p className="mt-2 text-2xl font-extrabold text-[#022B3A]">{formatINR(update.claimed_amount)}</p>
            </div>
            <div className="card bg-[#1F7A8C] p-5 text-[#FFFFFF]">
              <p className="text-xs font-bold uppercase tracking-wider text-[#BFDBF7]">Estimated Covered by Insurance</p>
              <p className="mt-2 text-2xl font-extrabold">{formatINR(update.estimated_covered_amount)}</p>
            </div>
            <div className="card bg-[#022B3A] p-5 text-[#FFFFFF]">
              <p className="text-xs font-bold uppercase tracking-wider text-[#BFDBF7]">Estimated Patient Payable</p>
              <p className="mt-2 text-2xl font-extrabold">{formatINR(update.estimated_patient_owed)}</p>
            </div>
          </div>

          {/* Missing Items & Deduction Reasons */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card p-5">
              <h3 className="mb-3 text-base font-bold text-[#022B3A]">Missing Documents / Pending Items</h3>
              {update.missing_items.length > 0 ? (
                <ul className="list-disc space-y-1.5 pl-5 text-sm text-[#022B3A]">
                  {update.missing_items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[#1F7A8C] font-medium">All required documents have been submitted.</p>
              )}
            </div>

            <div className="card p-5">
              <h3 className="mb-3 text-base font-bold text-[#022B3A]">Itemized Deduction Explanations</h3>
              {update.deduction_reasons.length > 0 ? (
                <ul className="list-disc space-y-1.5 pl-5 text-sm text-[#022B3A]">
                  {update.deduction_reasons.map((reason, idx) => (
                    <li key={idx}>{reason}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[#1F7A8C] font-medium">No deductions recorded on this claim.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
