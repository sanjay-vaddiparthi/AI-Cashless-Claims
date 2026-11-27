import React, { useEffect, useState } from 'react';
import { Activity, CheckCircle2, Cpu, Database, Layers, RefreshCw, ShieldCheck } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage, healthApi, ingestionApi } from '../services/api';
import type { HealthResponse, VectorStoreStats } from '../types/api';

export const SystemHealthPage: React.FC = () => {
  const { user } = useAuth();
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [vectorStats, setVectorStats] = useState<VectorStoreStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHealth = async () => {
    setLoading(true);
    setError(null);
    try {
      const [h, v] = await Promise.all([healthApi.getHealth(), ingestionApi.getStats()]);
      setHealth(h);
      setVectorStats(v);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHealth();
  }, []);

  return (
    <div>
      <PageHeader
        title="System Health & Infrastructure Diagnostics"
        subtitle="Live connectivity telemetry for PostgreSQL/Supabase, Xkiro LLM reasoning, ChromaDB vector store, and JWT auth session."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'System Health' }]}
        actions={
          <button type="button" onClick={loadHealth} disabled={loading} className="btn-primary">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Run Live Check
          </button>
        }
      />

      {error && <div className="mb-5 rounded-xl bg-[#022B3A] p-4 text-sm text-[#FFFFFF]">{error}</div>}

      {health && (
        <div className="space-y-6">
          {/* Overall Hero */}
          <div className="card flex flex-wrap items-center justify-between gap-4 bg-[#022B3A] p-6 text-[#FFFFFF]">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#1F7A8C]">
                <Activity className="h-6 w-6 text-[#FFFFFF]" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold">{health.app}</h2>
                <p className="text-xs text-[#BFDBF7]">API Version v{health.version}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-full bg-[#1F7A8C] px-4 py-2 text-xs font-extrabold uppercase tracking-wider">
              <CheckCircle2 className="h-4 w-4" />
              Status: {health.status}
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            {/* Database */}
            <div className="card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Database className="h-5 w-5 text-[#1F7A8C]" />
                  <h3 className="text-base font-bold text-[#022B3A]">Relational Database</h3>
                </div>
                <StatusBadge value={health.database.connected ? 'APPROVED' : 'FAILED'} variant="decision" />
              </div>
              <dl className="space-y-2 text-xs">
                <div className="flex justify-between rounded-lg bg-[#E1E5F2]/60 px-3 py-2">
                  <dt className="font-semibold text-[#022B3A]/70">Connected</dt>
                  <dd className="font-bold text-[#022B3A]">{String(health.database.connected)}</dd>
                </div>
                <div className="flex justify-between rounded-lg bg-[#E1E5F2]/60 px-3 py-2">
                  <dt className="font-semibold text-[#022B3A]/70">Backend Mode</dt>
                  <dd className="font-mono font-bold text-[#1F7A8C]">{health.database.mode}</dd>
                </div>
                {health.database.primary_error && (
                  <div className="rounded-lg bg-[#BFDBF7]/45 p-2.5 text-[#022B3A]">
                    <strong>Fallback Note:</strong> {health.database.primary_error}
                  </div>
                )}
              </dl>
            </div>

            {/* AI Service */}
            <div className="card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Cpu className="h-5 w-5 text-[#1F7A8C]" />
                  <h3 className="text-base font-bold text-[#022B3A]">Xkiro LLM Engine</h3>
                </div>
                <StatusBadge value={health.ai_service.configured ? 'APPROVED' : 'WARNING'} variant="decision" />
              </div>
              <dl className="space-y-2 text-xs">
                <div className="flex justify-between rounded-lg bg-[#E1E5F2]/60 px-3 py-2">
                  <dt className="font-semibold text-[#022B3A]/70">Configured</dt>
                  <dd className="font-bold text-[#022B3A]">{String(health.ai_service.configured)}</dd>
                </div>
                <div className="flex justify-between rounded-lg bg-[#E1E5F2]/60 px-3 py-2">
                  <dt className="font-semibold text-[#022B3A]/70">Model</dt>
                  <dd className="font-mono font-bold text-[#1F7A8C]">{health.ai_service.model}</dd>
                </div>
                <div className="rounded-lg bg-[#E1E5F2]/60 px-3 py-2">
                  <dt className="font-semibold text-[#022B3A]/70">Endpoint</dt>
                  <dd className="mt-0.5 truncate font-mono text-[#022B3A]">{health.ai_service.base_url}</dd>
                </div>
              </dl>
            </div>

            {/* Vector Store */}
            <div className="card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layers className="h-5 w-5 text-[#1F7A8C]" />
                  <h3 className="text-base font-bold text-[#022B3A]">ChromaDB & Jina</h3>
                </div>
                <StatusBadge
                  value={(vectorStats || health.vector_store).connected ? 'APPROVED' : 'FAILED'}
                  variant="decision"
                />
              </div>
              <dl className="space-y-2 text-xs">
                <div className="flex justify-between rounded-lg bg-[#E1E5F2]/60 px-3 py-2">
                  <dt className="font-semibold text-[#022B3A]/70">Embedding Model</dt>
                  <dd className="font-mono font-bold text-[#1F7A8C]">
                    {(vectorStats || health.vector_store).embedding_model}
                  </dd>
                </div>
                <div className="flex justify-between rounded-lg bg-[#E1E5F2]/60 px-3 py-2">
                  <dt className="font-semibold text-[#022B3A]/70">Claim Doc Chunks</dt>
                  <dd className="font-bold text-[#022B3A]">
                    {(vectorStats || health.vector_store).claim_documents_chunks}
                  </dd>
                </div>
                <div className="flex justify-between rounded-lg bg-[#E1E5F2]/60 px-3 py-2">
                  <dt className="font-semibold text-[#022B3A]/70">Knowledge Base Chunks</dt>
                  <dd className="font-bold text-[#022B3A]">
                    {(vectorStats || health.vector_store).knowledge_base_chunks}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Authenticated JWT Session Card */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-3">
              <ShieldCheck className="h-5 w-5 text-[#1F7A8C]" />
              <h3 className="text-base font-bold text-[#022B3A]">Active JWT Authenticated Session</h3>
            </div>
            <div className="grid gap-3 text-xs sm:grid-cols-4">
              <div className="rounded-lg bg-[#E1E5F2]/60 p-3">
                <p className="font-bold text-[#1F7A8C]">User</p>
                <p className="mt-1 font-bold text-[#022B3A]">{user?.full_name}</p>
              </div>
              <div className="rounded-lg bg-[#E1E5F2]/60 p-3">
                <p className="font-bold text-[#1F7A8C]">Email</p>
                <p className="mt-1 font-semibold text-[#022B3A]">{user?.email}</p>
              </div>
              <div className="rounded-lg bg-[#E1E5F2]/60 p-3">
                <p className="font-bold text-[#1F7A8C]">Role</p>
                <p className="mt-1 font-mono font-bold text-[#022B3A]">{user?.role}</p>
              </div>
              <div className="rounded-lg bg-[#E1E5F2]/60 p-3">
                <p className="font-bold text-[#1F7A8C]">Security</p>
                <p className="mt-1 font-semibold text-[#022B3A]">HS256 JWT + Bcrypt-12</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
