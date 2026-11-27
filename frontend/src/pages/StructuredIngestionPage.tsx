import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, FileJson, Library, UploadCloud } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { claimsApi, extractErrorMessage, ingestionApi } from '../services/api';
import type { BatchIngestionResponse, ClaimSummary } from '../types/api';
import { DOC_TYPES } from '../utils/format';

const SAMPLE_TEMPLATES: Record<string, Record<string, unknown>> = {
  LAB_REPORT: {
    patient_name: 'Deepak Kulkarni',
    lab_findings: ['CBC Report: WBC 15,200/mm3', 'CRP: 42 mg/L', 'USG Abdomen: 10mm inflamed appendix'],
    reported_at: '2026-11-24',
  },
  BILL: {
    patient_name: 'Rajesh Sharma',
    bill_number: 'HMS-2026-9910',
    total_amount: 49400,
    line_items: [
      { description: 'Single Private Room Rent', category: 'room_rent', quantity: 3, unit_price: 4500, amount: 13500 },
      { description: 'Laparoscopic Appendectomy Surgeon Fee', category: 'surgery', quantity: 1, unit_price: 35000, amount: 35000 },
      { description: 'Admission Kit & Gloves', category: 'consumables', quantity: 1, unit_price: 900, amount: 900 },
    ],
  },
  DISCHARGE_SUMMARY: {
    patient_name: 'Meera Iyer',
    policy_number: 'POL-STAR-2025-8891',
    hospital_name: 'Apollo Specialty Hospital, Bengaluru',
    admission_date: '2026-11-20',
    discharge_date: '2026-11-23',
    diagnosis: 'Acute Appendicitis',
    icd_code: 'K35.8',
    procedures: ['Laparoscopic Appendectomy'],
  },
};

export const StructuredIngestionPage: React.FC = () => {
  const [claims, setClaims] = useState<ClaimSummary[]>([]);
  const [claimIdOrNumber, setClaimIdOrNumber] = useState('');
  const [claimType, setClaimType] = useState('DISCHARGE');
  const [docType, setDocType] = useState('LAB_REPORT');
  const [sourceName, setSourceName] = useState('ehr_structured_payload.json');
  const [jsonText, setJsonText] = useState(JSON.stringify(SAMPLE_TEMPLATES.LAB_REPORT, null, 2));
  const [autoEvaluate, setAutoEvaluate] = useState(true);
  const [useLlm, setUseLlm] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BatchIngestionResponse | null>(null);

  useEffect(() => {
    claimsApi.list().then(setClaims).catch(() => {});
  }, []);

  const loadTemplate = (type: string) => {
    setDocType(type);
    if (SAMPLE_TEMPLATES[type]) {
      setJsonText(JSON.stringify(SAMPLE_TEMPLATES[type], null, 2));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(jsonText);
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        throw new Error('Payload must be a JSON object.');
      }
    } catch (err) {
      setError(`Invalid JSON payload: ${err instanceof Error ? err.message : 'parse error'}`);
      return;
    }

    setSubmitting(true);
    try {
      const data = await ingestionApi.ingestStructured({
        claim_id_or_number: claimIdOrNumber.trim() || null,
        claim_type: claimType,
        doc_type: docType,
        source_name: sourceName.trim() || 'structured_payload.json',
        payload: parsed,
        auto_evaluate: autoEvaluate,
        use_llm: useLlm,
      });
      setResult(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Structured EHR / HMS JSON Ingestion"
        subtitle="Push structured JSON records directly from hospital EHR/HMS systems into PostgreSQL and ChromaDB."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Ingestion', to: '/ingestion' },
          { label: 'Structured EHR JSON' },
        ]}
        actions={
          <>
            <Link to="/ingestion" className="btn-secondary">
              <UploadCloud className="h-4 w-4" />
              Multi-File Upload
            </Link>
            <Link to="/ingestion/knowledge-base" className="btn-soft">
              <Library className="h-4 w-4" />
              Knowledge Base
            </Link>
          </>
        }
      />

      {error && <div className="mb-5 rounded-xl bg-[#022B3A] p-4 text-sm text-[#FFFFFF]">{error}</div>}

      <form onSubmit={handleSubmit} className="card mb-6 space-y-5 p-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="label-field">Target Claim</label>
            <select
              value={claimIdOrNumber}
              onChange={(e) => setClaimIdOrNumber(e.target.value)}
              className="input-field"
            >
              <option value="">+ Auto-create new claim</option>
              {claims.map((c) => (
                <option key={c.id} value={c.claim_number}>
                  {c.claim_number} — {c.patient_name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-field">Claim Type</label>
            <select value={claimType} onChange={(e) => setClaimType(e.target.value)} className="input-field">
              <option value="DISCHARGE">DISCHARGE</option>
              <option value="PRE_AUTH">PRE_AUTH</option>
              <option value="SETTLEMENT">SETTLEMENT</option>
            </select>
          </div>
          <div>
            <label className="label-field">Document Type</label>
            <select value={docType} onChange={(e) => setDocType(e.target.value)} className="input-field">
              {DOC_TYPES.filter((d) => d !== 'AUTO').map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-field">Source Filename</label>
            <input
              value={sourceName}
              onChange={(e) => setSourceName(e.target.value)}
              className="input-field"
            />
          </div>
        </div>

        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label className="label-field mb-0">Structured JSON Payload *</label>
            <div className="flex flex-wrap gap-1.5">
              {Object.keys(SAMPLE_TEMPLATES).map((tpl) => (
                <button
                  key={tpl}
                  type="button"
                  onClick={() => loadTemplate(tpl)}
                  className="rounded-md bg-[#BFDBF7]/60 px-2.5 py-1 text-[11px] font-bold text-[#022B3A] hover:bg-[#BFDBF7]"
                >
                  Load {tpl} Sample
                </button>
              ))}
            </div>
          </div>
          <textarea
            required
            rows={12}
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            className="input-field bg-[#022B3A] font-mono text-xs text-[#BFDBF7] focus:border-[#1F7A8C]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-5 text-xs font-semibold text-[#022B3A]">
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={autoEvaluate} onChange={(e) => setAutoEvaluate(e.target.checked)} />
              Auto-run AI Copilot Evaluation
            </label>
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={useLlm} onChange={(e) => setUseLlm(e.target.checked)} />
              Use Xkiro LLM
            </label>
          </div>
          <button type="submit" disabled={submitting} className="btn-primary px-6">
            <FileJson className="h-4 w-4" />
            {submitting ? 'Ingesting Structured JSON…' : 'Ingest Structured JSON'}
          </button>
        </div>
      </form>

      {result && (
        <div className="card p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-[#1F7A8C]" />
              <p className="text-sm font-bold text-[#022B3A]">
                Ingested into {result.claim_number} ({result.total_chunks_indexed} ChromaDB chunks indexed)
              </p>
              {result.evaluated_stage && <StatusBadge value={result.evaluated_stage} />}
            </div>
            <Link to={`/claims/${result.claim_number}`} className="btn-primary py-2 text-xs">
              Open Claim Workbench →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
