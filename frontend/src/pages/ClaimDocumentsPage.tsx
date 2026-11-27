import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  FileCode2,
  FileText,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { claimsApi, extractErrorMessage } from '../services/api';
import type { ClaimDetail } from '../types/api';
import { DOC_TYPES, formatDateTime, formatPercent } from '../utils/format';

export const ClaimDocumentsPage: React.FC = () => {
  const { claimNumber = '' } = useParams();
  const [claim, setClaim] = useState<ClaimDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // File upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileDocType, setFileDocType] = useState('BILL');
  const [fileScanned, setFileScanned] = useState(false);
  const [fileUseLlm, setFileUseLlm] = useState(true);
  const [uploadingFile, setUploadingFile] = useState(false);

  // Raw text ingestion state
  const [textDocType, setTextDocType] = useState('DISCHARGE_SUMMARY');
  const [textFilename, setTextFilename] = useState('document.txt');
  const [rawText, setRawText] = useState('');
  const [textScanned, setTextScanned] = useState(false);
  const [textUseLlm, setTextUseLlm] = useState(true);
  const [uploadingText, setUploadingText] = useState(false);

  const loadClaim = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await claimsApi.getDetail(claimNumber);
      setClaim(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClaim();
  }, [claimNumber]);

  const handleFileUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;
    setUploadingFile(true);
    setError(null);
    setNotice(null);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('doc_type', fileDocType);
      formData.append('is_handwritten_or_scanned', String(fileScanned));
      formData.append('use_llm', String(fileUseLlm));
      const doc = await claimsApi.uploadFileDocument(claimNumber, formData);
      setSelectedFile(null);
      setNotice(`Uploaded & indexed '${doc.filename}' (confidence ${formatPercent(doc.extraction_confidence)}).`);
      await loadClaim();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setUploadingFile(false);
    }
  };

  const handleTextUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawText.trim()) return;
    setUploadingText(true);
    setError(null);
    setNotice(null);
    try {
      const doc = await claimsApi.ingestTextDocument(
        claimNumber,
        {
          doc_type: textDocType,
          filename: textFilename.trim() || 'document.txt',
          raw_text: rawText,
          is_handwritten_or_scanned: textScanned,
        },
        textUseLlm
      );
      setRawText('');
      setNotice(`Ingested raw text '${doc.filename}' into PostgreSQL + ChromaDB.`);
      await loadClaim();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setUploadingText(false);
    }
  };

  const handleDeleteDoc = async (docId: string, filename: string) => {
    if (!window.confirm(`Delete document '${filename}' from claim ${claimNumber}?`)) return;
    setError(null);
    try {
      await claimsApi.deleteDocument(claimNumber, docId);
      setNotice(`Removed '${filename}' and deleted its ChromaDB chunks.`);
      await loadClaim();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        title={`Claim Documents — ${claimNumber}`}
        subtitle="Upload PDFs, CSVs, JSONs, images, or paste raw text directly onto this claim packet."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Claims', to: '/claims' },
          { label: claimNumber, to: `/claims/${claimNumber}` },
          { label: 'Documents' },
        ]}
        actions={
          <Link to={`/claims/${claimNumber}`} className="btn-secondary">
            <ArrowLeft className="h-4 w-4" />
            Back to Workbench
          </Link>
        }
      />

      {error && <div className="mb-5 rounded-xl bg-[#022B3A] p-4 text-sm text-[#FFFFFF]">{error}</div>}
      {notice && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-[#1F7A8C] bg-[#BFDBF7]/50 p-4 text-sm font-semibold text-[#022B3A]">
          <CheckCircle2 className="h-4 w-4 text-[#1F7A8C]" />
          {notice}
        </div>
      )}

      {/* Upload Forms */}
      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        {/* Single File Upload */}
        <form onSubmit={handleFileUpload} className="card p-5 space-y-4">
          <div className="flex items-center gap-2">
            <UploadCloud className="h-5 w-5 text-[#1F7A8C]" />
            <h2 className="text-base font-bold text-[#022B3A]">Upload Document File</h2>
          </div>
          <div>
            <label className="label-field">Document Type</label>
            <select value={fileDocType} onChange={(e) => setFileDocType(e.target.value)} className="input-field">
              {DOC_TYPES.filter((d) => d !== 'AUTO').map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-field">Select File (.pdf, .txt, .csv, .json, image)</label>
            <input
              type="file"
              required
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              className="input-field file:mr-3 file:rounded-md file:border-0 file:bg-[#1F7A8C] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#FFFFFF]"
            />
          </div>
          <div className="flex flex-wrap gap-4 text-xs font-semibold text-[#022B3A]">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={fileScanned}
                onChange={(e) => setFileScanned(e.target.checked)}
              />
              Handwritten / Scanned
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={fileUseLlm}
                onChange={(e) => setFileUseLlm(e.target.checked)}
              />
              Use Xkiro LLM Extraction
            </label>
          </div>
          <button type="submit" disabled={uploadingFile || !selectedFile} className="btn-primary w-full">
            <UploadCloud className="h-4 w-4" />
            {uploadingFile ? 'Uploading & Indexing…' : 'Upload File to Claim'}
          </button>
        </form>

        {/* Raw Text / JSON Upload */}
        <form onSubmit={handleTextUpload} className="card p-5 space-y-4">
          <div className="flex items-center gap-2">
            <FileCode2 className="h-5 w-5 text-[#1F7A8C]" />
            <h2 className="text-base font-bold text-[#022B3A]">Ingest Raw Text / JSON</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label-field">Document Type</label>
              <select value={textDocType} onChange={(e) => setTextDocType(e.target.value)} className="input-field">
                {DOC_TYPES.filter((d) => d !== 'AUTO').map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-field">Filename</label>
              <input
                type="text"
                value={textFilename}
                onChange={(e) => setTextFilename(e.target.value)}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="label-field">Document Content *</label>
            <textarea
              required
              rows={5}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste discharge summary, itemized bill, lab report, or policy schedule text…"
              className="input-field font-mono text-xs"
            />
          </div>
          <div className="flex flex-wrap gap-4 text-xs font-semibold text-[#022B3A]">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={textScanned}
                onChange={(e) => setTextScanned(e.target.checked)}
              />
              Handwritten / Scanned
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={textUseLlm}
                onChange={(e) => setTextUseLlm(e.target.checked)}
              />
              Use Xkiro LLM Extraction
            </label>
          </div>
          <button type="submit" disabled={uploadingText || !rawText.trim()} className="btn-navy w-full">
            <FileText className="h-4 w-4" />
            {uploadingText ? 'Extracting & Indexing…' : 'Ingest Raw Text'}
          </button>
        </form>
      </div>

      {/* Existing Documents List */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-[#022B3A]">
          Attached Documents ({claim?.documents.length ?? 0})
        </h2>
        {loading && !claim && <div className="card p-6 text-sm text-[#022B3A]/60">Loading documents…</div>}
        {claim?.documents.map((doc) => (
          <div key={doc.id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-[#022B3A]">{doc.filename}</span>
                  <StatusBadge value={doc.doc_type} variant="owner" />
                  <span className="rounded-full bg-[#BFDBF7]/60 px-2.5 py-0.5 text-xs font-semibold text-[#022B3A]">
                    Confidence: {formatPercent(doc.extraction_confidence)}
                  </span>
                  {doc.is_handwritten_or_scanned && (
                    <span className="rounded-full bg-[#022B3A] px-2.5 py-0.5 text-xs font-semibold text-[#FFFFFF]">
                      Scanned
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-[#022B3A]/60">
                  {doc.content_type} · Uploaded {formatDateTime(doc.uploaded_at)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteDoc(doc.id, doc.filename)}
                className="btn-danger py-1.5 text-xs"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            </div>

            {doc.extraction_warnings?.length > 0 && (
              <div className="mt-3 rounded-lg bg-[#BFDBF7]/45 p-3 text-xs text-[#022B3A]">
                <strong>Warnings:</strong> {doc.extraction_warnings.join(' · ')}
              </div>
            )}

            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <div>
                <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-[#1F7A8C]">Extracted Structured Fields</p>
                <pre className="max-h-56 overflow-auto rounded-lg bg-[#022B3A] p-3 font-mono text-xs text-[#BFDBF7]">
                  {JSON.stringify(doc.extracted_data, null, 2)}
                </pre>
              </div>
              <div>
                <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-[#1F7A8C]">Raw Document Text</p>
                <pre className="max-h-56 overflow-auto whitespace-pre-wrap rounded-lg border border-[#BFDBF7] bg-[#E1E5F2]/50 p-3 font-mono text-xs text-[#022B3A]">
                  {doc.raw_text || '—'}
                </pre>
              </div>
            </div>
          </div>
        ))}
        {!loading && claim && claim.documents.length === 0 && (
          <div className="card p-8 text-center text-sm text-[#022B3A]/60">
            No documents attached yet. Use either form above to upload files or paste document text.
          </div>
        )}
      </div>
    </div>
  );
};
