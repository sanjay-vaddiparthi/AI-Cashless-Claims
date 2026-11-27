import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Bot,
  Globe2,
  Mic,
  Send,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { assistantApi, claimsApi, extractErrorMessage } from '../services/api';
import type { AssistantQueryResponse, ClaimSummary } from '../types/api';
import { SUPPORTED_LANGUAGES, formatINR } from '../utils/format';

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  language: string;
  isVoice?: boolean;
  response?: AssistantQueryResponse;
}

const SUGGESTED_QUESTIONS = [
  'What is my current claim status and why is it delayed?',
  'How much is covered by insurance and how much do I need to pay?',
  'Which documents are still missing from my claim?',
  'What policy clauses or deductions were applied?',
];

export const AssistantPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [claims, setClaims] = useState<ClaimSummary[]>([]);
  const [selectedClaim, setSelectedClaim] = useState(searchParams.get('claim') || '');
  const [language, setLanguage] = useState(searchParams.get('lang') || 'en');
  const [isVoiceTranscript, setIsVoiceTranscript] = useState(false);
  const [question, setQuestion] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatTurn[]>([]);
  const [latestResponse, setLatestResponse] = useState<AssistantQueryResponse | null>(null);

  useEffect(() => {
    claimsApi
      .list()
      .then((list) => {
        setClaims(list);
        if (!selectedClaim && list.length > 0) {
          setSelectedClaim(list[0].claim_number);
        }
      })
      .catch(() => {});
  }, []);

  const syncParams = (claimVal: string, langVal: string) => {
    const next = new URLSearchParams();
    if (claimVal) next.set('claim', claimVal);
    if (langVal) next.set('lang', langVal);
    setSearchParams(next);
  };

  const askAssistant = async (textToAsk: string) => {
    if (!selectedClaim || !textToAsk.trim()) return;
    setSending(true);
    setError(null);

    const userTurn: ChatTurn = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: textToAsk.trim(),
      language,
      isVoice: isVoiceTranscript,
    };
    setMessages((prev) => [...prev, userTurn]);
    setQuestion('');

    try {
      const res = await assistantApi.query({
        claim_number_or_id: selectedClaim,
        question: textToAsk.trim(),
        language,
        is_voice_transcript: isVoiceTranscript,
      });
      setLatestResponse(res);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res.answer,
          language: res.language,
          response: res,
        },
      ]);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    askAssistant(question);
  };

  return (
    <div>
      <PageHeader
        title="Multilingual Voice & Chat Status Assistant"
        subtitle="RAG-powered claim status assistant backed by ChromaDB, Jina embeddings, and Xkiro LLM across 7 Indian languages."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Multilingual Assistant' }]}
        actions={
          selectedClaim ? (
            <Link to={`/claims/${selectedClaim}`} className="btn-secondary">
              Inspect {selectedClaim}
            </Link>
          ) : undefined
        }
      />

      {/* Config Bar */}
      <div className="card mb-6 grid gap-4 p-4 sm:grid-cols-3">
        <div>
          <label className="label-field">Select Claim</label>
          <select
            value={selectedClaim}
            onChange={(e) => {
              setSelectedClaim(e.target.value);
              syncParams(e.target.value, language);
            }}
            className="input-field"
          >
            {claims.map((c) => (
              <option key={c.id} value={c.claim_number}>
                {c.claim_number} — {c.patient_name} ({c.stage})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="label-field">Response Language</label>
          <div className="relative">
            <Globe2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1F7A8C]" />
            <select
              value={language}
              onChange={(e) => {
                setLanguage(e.target.value);
                syncParams(selectedClaim, e.target.value);
              }}
              className="input-field pl-9"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-end">
          <button
            type="button"
            onClick={() => setIsVoiceTranscript((prev) => !prev)}
            className={`w-full ${isVoiceTranscript ? 'btn-navy' : 'btn-secondary'}`}
          >
            <Mic className="h-4 w-4" />
            {isVoiceTranscript ? 'Voice Transcript Mode: ON' : 'Voice Transcript Mode: OFF'}
          </button>
        </div>
      </div>

      {error && <div className="mb-5 rounded-xl bg-[#022B3A] p-4 text-sm text-[#FFFFFF]">{error}</div>}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Chat Thread (7 cols) */}
        <div className="card flex h-[560px] flex-col overflow-hidden lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#E1E5F2] bg-[#022B3A] px-5 py-3.5 text-[#FFFFFF]">
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-[#BFDBF7]" />
              <span className="text-sm font-bold">ClaimsCopilot RAG Assistant</span>
            </div>
            <span className="rounded-full bg-[#1F7A8C] px-2.5 py-0.5 text-[11px] font-bold uppercase">
              {language}
            </span>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {messages.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <Sparkles className="h-9 w-9 text-[#1F7A8C]" />
                <p className="mt-3 text-sm font-bold text-[#022B3A]">
                  Ask anything about {selectedClaim || 'a claim'} in {language.toUpperCase()}
                </p>
                <p className="mt-1 max-w-md text-xs text-[#022B3A]/65">
                  Answers are grounded directly in PostgreSQL claim data and retrieved ChromaDB policy/document chunks.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => askAssistant(q)}
                      disabled={sending}
                      className="rounded-lg border border-[#BFDBF7] bg-[#E1E5F2]/60 px-3 py-1.5 text-xs font-semibold text-[#022B3A] hover:bg-[#BFDBF7]"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {m.role === 'assistant' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1F7A8C] text-[#FFFFFF]">
                    <Bot className="h-4 w-4" />
                  </div>
                )}
                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#022B3A] text-[#FFFFFF]'
                      : 'border border-[#BFDBF7] bg-[#E1E5F2]/60 text-[#022B3A]'
                  }`}
                >
                  <p className="whitespace-pre-line">{m.text}</p>
                  {m.role === 'assistant' && m.response && (
                    <p className="mt-2 text-[10px] font-semibold uppercase tracking-wider text-[#1F7A8C]">
                      {m.response.used_llm ? 'Xkiro LLM + ChromaDB RAG' : 'Deterministic Fallback'} ·{' '}
                      {m.response.structured_status.retrieved_rag_chunks?.length || 0} chunks retrieved
                    </p>
                  )}
                </div>
                {m.role === 'user' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#BFDBF7] text-[#022B3A]">
                    <UserIcon className="h-4 w-4" />
                  </div>
                )}
              </div>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex gap-2 border-t border-[#E1E5F2] bg-[#FFFFFF] p-4">
            <input
              type="text"
              required
              minLength={2}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about claim status, deductions, missing labs, or coverage clauses…"
              className="input-field"
            />
            <button type="submit" disabled={sending || !selectedClaim} className="btn-primary shrink-0 px-5">
              <Send className="h-4 w-4" />
              {sending ? 'Thinking…' : 'Send'}
            </button>
          </form>
        </div>

        {/* Grounded Status & Retrieved Chunks Panel (5 cols) */}
        <div className="space-y-4 lg:col-span-5">
          <div className="card p-5">
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-[#1F7A8C]">
              Grounded Claim Context
            </h3>
            {latestResponse ? (
              <div className="space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#022B3A]">
                    {latestResponse.structured_status.claim_number} — {latestResponse.structured_status.patient_name}
                  </span>
                  <StatusBadge value={latestResponse.structured_status.stage} />
                </div>
                <p className="text-[#022B3A]/80">
                  <strong>Owner:</strong> {latestResponse.structured_status.current_owner}
                </p>
                <p className="text-[#022B3A]/80">
                  <strong>Pending Action:</strong> {latestResponse.structured_status.pending_action}
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="rounded-lg bg-[#E1E5F2]/60 p-2.5">
                    <p className="text-[#1F7A8C] font-bold">Claimed</p>
                    <p className="text-sm font-extrabold text-[#022B3A]">
                      {formatINR(latestResponse.structured_status.claimed_amount)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#BFDBF7]/50 p-2.5">
                    <p className="text-[#1F7A8C] font-bold">Patient Payable</p>
                    <p className="text-sm font-extrabold text-[#022B3A]">
                      {formatINR(latestResponse.structured_status.patient_payable_amount)}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#022B3A]/60">
                Send a question to inspect the live structured claim snapshot and RAG chunks retrieved for the answer.
              </p>
            )}
          </div>

          <div className="card p-5">
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-[#1F7A8C]">
              Retrieved ChromaDB RAG Chunks
            </h3>
            {latestResponse?.structured_status.retrieved_rag_chunks?.length ? (
              <div className="space-y-2.5">
                {latestResponse.structured_status.retrieved_rag_chunks.map((ch, idx) => (
                  <div key={idx} className="rounded-lg border border-[#BFDBF7] bg-[#E1E5F2]/40 p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-[#022B3A]">{ch.collection}</span>
                      <span className="rounded-full bg-[#1F7A8C] px-2 py-0.5 text-[10px] font-bold text-[#FFFFFF]">
                        Sim: {(ch.similarity_score * 100).toFixed(1)}%
                      </span>
                    </div>
                    <pre className="mt-1.5 overflow-x-auto font-mono text-[11px] text-[#022B3A]/75">
                      {JSON.stringify(ch.metadata)}
                    </pre>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#022B3A]/60">No RAG chunks retrieved yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
