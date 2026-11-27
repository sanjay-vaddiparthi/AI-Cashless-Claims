export function formatINR(amount: number | null | undefined): string {
  const val = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(val);
}

export function formatPercent(score: number | null | undefined): string {
  const val = Number(score || 0);
  return `${Math.round(val * 100)}%`;
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatLabel(raw: string | null | undefined): string {
  if (!raw) return '—';
  return raw
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English (EN)' },
  { code: 'hi', label: 'Hindi — हिन्दी (HI)' },
  { code: 'ta', label: 'Tamil — தமிழ் (TA)' },
  { code: 'te', label: 'Telugu — తెలుగు (TE)' },
  { code: 'kn', label: 'Kannada — ಕನ್ನಡ (KN)' },
  { code: 'mr', label: 'Marathi — मराठी (MR)' },
  { code: 'bn', label: 'Bengali — বাংলা (BN)' },
];

export const CLAIM_STAGES = [
  'PRE_AUTH_SUBMITTED',
  'DISCHARGE_SUBMITTED',
  'AI_TRIAGE',
  'QUERY_RAISED',
  'HUMAN_REVIEW',
  'PRE_AUTH_APPROVED',
  'DISCHARGE_APPROVED',
  'SETTLED',
  'REJECTED',
];

export const CLAIM_OWNERS = [
  'INSURER_AI_COPILOT',
  'CLAIMS_REVIEWER',
  'HOSPITAL_DESK',
  'PATIENT',
  'TPA_SETTLEMENT',
  'COMPLETED',
];

export const DOC_TYPES = [
  'AUTO',
  'DISCHARGE_SUMMARY',
  'BILL',
  'POLICY',
  'PRESCRIPTION',
  'LAB_REPORT',
  'PRE_AUTH_FORM',
  'ID_PROOF',
  'OTHER',
];
