import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Database,
  FileJson,
  Library,
  UploadCloud,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { claimsApi, extractErrorMessage, ingestionApi } from '../services/api';
import type { BatchIngestionResponse, ClaimSummary, VectorStoreStats } from '../types/api';
import { DOC_TYPES, formatPercent } from '../utils/format';

export const IngestionUploadPage: React.FC = () => {
  const [claims, setClaims] = useState<ClaimSummary[]>([]);
  const [stats, setStats] = useState<VectorStoreStats | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [claimIdOrNumber, setClaimIdOrNumber] = useState('');
  const [claimType, setClaimType] = useState('DISCHARGE');
  const [docType, setDocType] = useState('AUTO');
  const [useLlm, setUseLlm] = useState(true);
  const [autoEvaluate, setAutoEvaluate] = useState(true);

  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BatchIngestionResponse | null>(null);

  const loadMeta = async () => {
    try {
      const [c, s] = await Promise.all([claimsApi.list(), ingestionApi.getStats()]);
      setClaims(c);
      setStats(s);
    } catch {
      // non-fatal
    }
  };

  useEffect(() => {
    loadMeta();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (files.length === 0) return;
    setUploading(true);
    setError(null);
    setResult(null);
    try {
      const formData = new FormData();
      files.forEach((f) => formData.append('files', f));
      if (claimIdOrNumber.trim()) {
        formData.append('claim_id_or_number', claimIdOrNumber.trim());
      }
      formData.append('claim_type', claimType);
      formData.append('doc_type', docType);
      formData.append('use_llm', String(useLlm));
      formData.append('auto_evaluate', String(autoEvaluate));

      const data = await ingestionApi.uploadBatch(formData);
      setResult(data);
      setFiles([]);
      await loadMeta();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Real-Time Multi-Document Ingestion"
        subtitle="Upload PDFs, TXT, CSV bills, JSON payloads, or scanned images — auto-extracted, embedded via Jina v3, and indexed into ChromaDB."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Real-Time Ingestion' },
        ]}
        actions={
          <>
            <Link to="/ingestion/structured" className="btn-secondary">
              <FileJson className="h-4 w-4" />
              Structured EHR JSON
            </Link>
            <Link to="/ingestion/knowledge-base" className="btn-soft">
              <Library className="h-4 w-4" />
              Knowledge Base Upload
            </Link>
          </>
        }
      />

      {/* Vector Store Stats Strip */}
      {stats && (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#1F7A8C]">ChromaDB Status</p>
            <p className="mt-1 text-lg font-extrabold text-[#022B3A]">
              {stats.connected ? 'Connected' : 'Disconnected'}
            </p>
          </div>
          <div className="card p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#1F7A8C]">Embedding Model</p>
            <p className="mt-1 font-mono text-sm font-bold text-[#022B3A]">{stats.embedding_model}</p>
          </div>
          <div className="card p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#1F7A8C]">Claim Document Chunks</p>
            <p className="mt-1 text-lg font-extrabold text-[#022B3A]">{stats.claim_documents_chunks}</p>
          </div>
          <div className="card p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#1F7A8C]">Knowledge Base Chunks</p>
            <p className="mt-1 text-lg font-extrabold text-[#022B3A]">{stats.knowledge_base_chunks}</p>
          </div>
        </div>
      )}

      {error && <div className="mb-5 rounded-xl bg-[#022B3A] p-4 text-sm text-[#FFFFFF]">{error}</div>}

      <form onSubmit={handleSubmit} className="card mb-6 space-y-5 p-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label-field">Target Claim (Optional — auto-creates if blank)</label>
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
            <label className="label-field">Claim Type (for new claim)</label>
            <select value={claimType} onChange={(e) => setClaimType(e.target.value)} className="input-field">
              <option value="DISCHARGE">DISCHARGE</option>
              <option value="PRE_AUTH">PRE_AUTH</option>
              <option value="SETTLEMENT">SETTLEMENT</option>
            </select>
          </div>
          <div>
            <label className="label-field">Document Type</label>
            <select value={docType} onChange={(e) => setDocType(e.target.value)} className="input-field">
              {DOC_TYPES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="label-field">Select One or More Files *</label>
          <div className="rounded-xl border-2 border-dashed border-[#1F7A8C]/50 bg-[#E1E5F2]/45 p-6 text-center">
            <UploadCloud className="mx-auto h-9 w-9 text-[#1F7A8C]" />
            <p className="mt-2 text-sm font-semibold text-[#022B3A]">
              Choose PDFs, CSV itemized bills, TXT discharge summaries, JSON records, or scanned images
            </p>
            <input
              type="file"
              multiple
              onChange={(e) => setFiles(Array.from(e.target.files || []))}
              className="mt-4 inline-block text-xs text-[#022B3A] file:mr-3 file:rounded-lg file:border-0 file:bg-[#1F7A8C] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-[#FFFFFF]"
            />
            {files.length > 0 && (
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {files.map((f) => (
                  <span
                    key={f.name}
                    className="rounded-full bg-[#FFFFFF] border border-[#BFDBF7] px-3 py-1 text-xs font-semibold text-[#022B3A]"
                  >
                    {f.name} ({Math.ceil(f.size / 1024)} KB)
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-5 text-xs font-semibold text-[#022B3A]">
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={useLlm} onChange={(e) => setUseLlm(e.target.checked)} />
              Use Xkiro LLM Extraction
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={autoEvaluate}
                onChange={(e) => setAutoEvaluate(e.target.checked)}
              />
              Auto-run AI Copilot Evaluation after indexing
            </label>
          </div>
          <button type="submit" disabled={uploading || files.length === 0} className="btn-primary px-6">
            <Database className="h-4 w-4" />
            {uploading ? 'Ingesting & Embedding…' : 'Ingest & Index Documents'}
          </button>
        </div>
      </form>

      {result && (
        <div className="card space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-[#1F7A8C]" />
              <h2 className="text-base font-bold text-[#022B3A]">
                Ingestion Completed for {result.claim_number}
              </h2>
              {result.created_new_claim && (
                <span className="rounded-full bg-[#BFDBF7] px-2.5 py-0.5 text-xs font-bold text-[#022B3A]">
                  New Claim Created
                </span>
              )}
            </div>
            <Link to={`/claims/${result.claim_number}`} className="btn-primary py-2 text-xs">
              Open {result.claim_number} Workbench →
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-4 text-xs">
            <div className="rounded-lg bg-[#E1E5F2]/60 p-3">
              <p className="text-[#1F7A8C] font-bold">Documents Ingested</p>
              <p className="mt-1 text-base font-extrabold">{result.documents_ingested}</p>
            </div>
            <div className="rounded-lg bg-[#E1E5F2]/60 p-3">
              <p className="text-[#1F7A8C] font-bold">Chunks Indexed</p>
              <p className="mt-1 text-base font-extrabold">{result.total_chunks_indexed}</p>
            </div>
            <div className="rounded-lg bg-[#E1E5F2]/60 p-3">
              <p className="text-[#1F7A8C] font-bold">Evaluated Stage</p>
              <p className="mt-1">{result.evaluated_stage ? <StatusBadge value={result.evaluated_stage} /> : 'Not evaluated'}</p>
            </div>
            <div className="rounded-lg bg-[#E1E5F2]/60 p-3">
              <p className="text-[#1F7A8C] font-bold">Embedding Model</p>
              <p className="mt-1 font-mono font-bold">{result.embedding_model}</p>
            </div>
          </div>

          <div className="space-y-3">
            {result.results.map((doc) => (
              <div key={doc.document_id} className="rounded-xl border border-[#BFDBF7] bg-[#FFFFFF] p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#022B3A]">{doc.filename}</span>
                  <div className="flex flex-wrap gap-2">
                    <StatusBadge value={doc.doc_type} variant="owner" />
                    <span className="rounded-full bg-[#E1E5F2] px-2 py-0.5 font-semibold">{doc.format_type}</span>
                    <span className="rounded-full bg-[#BFDBF7]/60 px-2 py-0.5 font-semibold">
                      Conf: {formatPercent(doc.extraction_confidence)}
                    </span>
                    <span className="rounded-full bg-[#1F7A8C] px-2 py-0.5 font-semibold text-[#FFFFFF]">
                      {doc.chunks_indexed} chunks
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
