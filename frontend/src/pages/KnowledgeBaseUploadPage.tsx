import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, FileJson, Library, Search, UploadCloud } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { extractErrorMessage, ingestionApi } from '../services/api';
import type { KnowledgeBaseIngestResponse, VectorStoreStats } from '../types/api';

export const KnowledgeBaseUploadPage: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [category, setCategory] = useState('POLICY_DOCUMENT');
  const [stats, setStats] = useState<VectorStoreStats | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<KnowledgeBaseIngestResponse | null>(null);

  const loadStats = () => {
    ingestionApi.getStats().then(setStats).catch(() => {});
  };

  useEffect(() => {
    loadStats();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setError(null);
    setResult(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('category', category);
      const data = await ingestionApi.uploadKnowledgeBase(formData);
      setResult(data);
      setFile(null);
      loadStats();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Knowledge Base Vector Upload"
        subtitle="Index insurer policy wordings, clinical LOS guidelines, or tariff schedules directly into the shared ChromaDB policy_knowledge_base."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Ingestion', to: '/ingestion' },
          { label: 'Knowledge Base' },
        ]}
        actions={
          <>
            <Link to="/ingestion" className="btn-secondary">
              <UploadCloud className="h-4 w-4" />
              Claim Docs Upload
            </Link>
            <Link to="/ingestion/structured" className="btn-secondary">
              <FileJson className="h-4 w-4" />
              Structured JSON
            </Link>
            <Link to="/search" className="btn-soft">
              <Search className="h-4 w-4" />
              Search Vector Store
            </Link>
          </>
        }
      />

      {stats && (
        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <div className="card p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#1F7A8C]">Knowledge Base Chunks</p>
            <p className="mt-1 text-2xl font-extrabold text-[#022B3A]">{stats.knowledge_base_chunks}</p>
          </div>
          <div className="card p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#1F7A8C]">Embedding Model</p>
            <p className="mt-1 font-mono text-sm font-bold text-[#022B3A]">{stats.embedding_model}</p>
          </div>
          <div className="card p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#1F7A8C]">Jina API Status</p>
            <p className="mt-1 text-lg font-extrabold text-[#022B3A]">
              {stats.jina_configured ? 'Active (1024-dim)' : 'Fallback Mode'}
            </p>
          </div>
        </div>
      )}

      {error && <div className="mb-5 rounded-xl bg-[#022B3A] p-4 text-sm text-[#FFFFFF]">{error}</div>}

      <form onSubmit={handleSubmit} className="card mb-6 space-y-5 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-field">Knowledge Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field">
              <option value="POLICY_DOCUMENT">Policy Document / Wording</option>
              <option value="CLINICAL_GUIDELINE">Clinical Treatment Guideline (ICMR/STG)</option>
              <option value="TARIFF_SCHEDULE">Hospital Tariff Schedule</option>
            </select>
          </div>
          <div>
            <label className="label-field">File (.pdf, .txt, .md, .json, .csv) *</label>
            <input
              type="file"
              required
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="input-field file:mr-3 file:rounded-md file:border-0 file:bg-[#1F7A8C] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#FFFFFF]"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={uploading || !file} className="btn-primary px-6">
            <Library className="h-4 w-4" />
            {uploading ? 'Chunking & Indexing…' : 'Index into Knowledge Base'}
          </button>
        </div>
      </form>

      {result && (
        <div className="card p-6">
          <div className="flex items-center gap-2 text-[#1F7A8C]">
            <CheckCircle2 className="h-5 w-5" />
            <h2 className="text-base font-bold text-[#022B3A]">Knowledge Document Indexed</h2>
          </div>
          <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-4">
            <div className="rounded-lg bg-[#E1E5F2]/60 p-3">
              <dt className="font-bold text-[#1F7A8C]">Source</dt>
              <dd className="mt-1 font-semibold text-[#022B3A]">{result.source_name}</dd>
            </div>
            <div className="rounded-lg bg-[#E1E5F2]/60 p-3">
              <dt className="font-bold text-[#1F7A8C]">Collection</dt>
              <dd className="mt-1 font-mono font-semibold text-[#022B3A]">{result.collection}</dd>
            </div>
            <div className="rounded-lg bg-[#E1E5F2]/60 p-3">
              <dt className="font-bold text-[#1F7A8C]">Chunks Indexed</dt>
              <dd className="mt-1 text-base font-extrabold text-[#022B3A]">{result.chunks_indexed}</dd>
            </div>
            <div className="rounded-lg bg-[#E1E5F2]/60 p-3">
              <dt className="font-bold text-[#1F7A8C]">Embedding Model</dt>
              <dd className="mt-1 font-mono font-semibold text-[#022B3A]">{result.embedding_model}</dd>
            </div>
          </dl>
        </div>
      )}
    </div>
  );
};
