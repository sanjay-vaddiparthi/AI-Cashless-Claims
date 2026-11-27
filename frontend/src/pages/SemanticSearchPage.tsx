import React, { useEffect, useState } from 'react';
import { Database, Search, Sparkles } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { claimsApi, extractErrorMessage, ingestionApi } from '../services/api';
import type { ClaimSummary, VectorSearchResponse, VectorStoreStats } from '../types/api';
import { DOC_TYPES } from '../utils/format';

export const SemanticSearchPage: React.FC = () => {
  const [claims, setClaims] = useState<ClaimSummary[]>([]);
  const [stats, setStats] = useState<VectorStoreStats | null>(null);

  const [query, setQuery] = useState('room rent cap proportionate deduction waiting period');
  const [collection, setCollection] = useState<'all' | 'claims' | 'knowledge_base'>('all');
  const [claimFilter, setClaimFilter] = useState('');
  const [docTypeFilter, setDocTypeFilter] = useState('');
  const [topK, setTopK] = useState(5);

  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<VectorSearchResponse | null>(null);

  useEffect(() => {
    Promise.all([claimsApi.list(), ingestionApi.getStats()])
      .then(([c, s]) => {
        setClaims(c);
        setStats(s);
      })
      .catch(() => {});
  }, []);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    setError(null);
    try {
      const data = await ingestionApi.search({
        query: query.trim(),
        collection,
        claim_id_or_number: claimFilter || null,
        doc_type: docTypeFilter || null,
        top_k: topK,
      });
      setResponse(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSearching(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Semantic Vector Search (RAG Explorer)"
        subtitle="Query ChromaDB across indexed claim documents and policy/clinical knowledge bases using Jina retrieval.query embeddings."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Semantic Search' }]}
      />

      {stats && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-xl bg-[#022B3A] px-5 py-3 text-xs text-[#E1E5F2]">
          <Database className="h-4 w-4 text-[#BFDBF7]" />
          <span>
            <strong className="text-[#FFFFFF]">ChromaDB:</strong> {stats.connected ? 'Online' : 'Offline'}
          </span>
          <span>·</span>
          <span>
            <strong className="text-[#FFFFFF]">Model:</strong> {stats.embedding_model}
          </span>
          <span>·</span>
          <span>
            <strong className="text-[#FFFFFF]">Claim Chunks:</strong> {stats.claim_documents_chunks}
          </span>
          <span>·</span>
          <span>
            <strong className="text-[#FFFFFF]">KB Chunks:</strong> {stats.knowledge_base_chunks}
          </span>
        </div>
      )}

      <form onSubmit={handleSearch} className="card mb-6 space-y-4 p-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1F7A8C]" />
            <input
              type="text"
              required
              minLength={2}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search clauses, diagnoses, bills, exclusions, or clinical criteria…"
              className="input-field pl-10"
            />
          </div>
          <button type="submit" disabled={searching} className="btn-primary px-6">
            <Sparkles className="h-4 w-4" />
            {searching ? 'Searching…' : 'Run Vector Search'}
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="label-field">Collection</label>
            <select
              value={collection}
              onChange={(e) => setCollection(e.target.value as 'all' | 'claims' | 'knowledge_base')}
              className="input-field"
            >
              <option value="all">All Collections</option>
              <option value="claims">Claim Documents Index</option>
              <option value="knowledge_base">Policy Knowledge Base</option>
            </select>
          </div>
          <div>
            <label className="label-field">Filter by Claim (Optional)</label>
            <select
              value={claimFilter}
              onChange={(e) => setClaimFilter(e.target.value)}
              className="input-field"
            >
              <option value="">All Claims</option>
              {claims.map((c) => (
                <option key={c.id} value={c.claim_number}>
                  {c.claim_number} — {c.patient_name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-field">Document Type (Optional)</label>
            <select
              value={docTypeFilter}
              onChange={(e) => setDocTypeFilter(e.target.value)}
              className="input-field"
            >
              <option value="">Any Type</option>
              {DOC_TYPES.filter((d) => d !== 'AUTO').map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-field">Top-K Results ({topK})</label>
            <input
              type="range"
              min={1}
              max={20}
              value={topK}
              onChange={(e) => setTopK(Number(e.target.value))}
              className="mt-2.5 w-full accent-[#1F7A8C]"
            />
          </div>
        </div>
      </form>

      {error && <div className="mb-5 rounded-xl bg-[#022B3A] p-4 text-sm text-[#FFFFFF]">{error}</div>}

      {response && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#022B3A]">
            <span>
              Found <strong>{response.total_hits}</strong> semantic matches using{' '}
              <span className="font-mono text-[#1F7A8C]">{response.embedding_model}</span>
            </span>
            <span className="rounded-full bg-[#BFDBF7] px-2.5 py-0.5 font-bold">
              {response.used_jina_embeddings ? 'Jina Live Embeddings' : 'Fallback Embeddings'}
            </span>
          </div>

          {response.hits.map((hit, idx) => (
            <div key={`${hit.chunk_id}-${idx}`} className="card p-5">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-[#022B3A] px-2.5 py-0.5 font-mono text-xs font-bold text-[#FFFFFF]">
                    #{idx + 1}
                  </span>
                  <span className="rounded-md bg-[#BFDBF7]/70 px-2.5 py-0.5 font-mono text-xs font-bold text-[#022B3A]">
                    {hit.collection}
                  </span>
                  <span className="font-mono text-xs text-[#1F7A8C]">{hit.chunk_id}</span>
                </div>
                <span className="rounded-full bg-[#1F7A8C] px-3 py-0.5 text-xs font-bold text-[#FFFFFF]">
                  Cosine Similarity: {(hit.similarity_score * 100).toFixed(1)}%
                </span>
              </div>
              <p className="whitespace-pre-wrap rounded-lg bg-[#E1E5F2]/55 p-3.5 text-sm leading-relaxed text-[#022B3A]">
                {hit.text}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {Object.entries(hit.metadata || {}).map(([k, v]) => (
                  <span
                    key={k}
                    className="rounded-md border border-[#BFDBF7] bg-[#FFFFFF] px-2 py-0.5 font-mono text-[11px] text-[#022B3A]/80"
                  >
                    {k}: {String(v)}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
