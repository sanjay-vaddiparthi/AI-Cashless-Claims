import React, { useEffect, useState } from 'react';
import { Plus, RefreshCw, Stethoscope, X } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { extractErrorMessage, referenceApi } from '../services/api';
import type { ClinicalGuideline } from '../types/api';

export const GuidelinesPage: React.FC = () => {
  const [guidelines, setGuidelines] = useState<ClinicalGuideline[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    condition_code: '',
    condition_name: '',
    keywords: '',
    expected_los_min_days: '2',
    expected_los_typical_days: '3',
    expected_los_max_days: '5',
    max_icu_days: '1',
    inpatient_necessity_criteria: '',
    required_evidence: '',
    guideline_source: 'ICMR Standard Treatment Guidelines',
    guideline_clause: 'STG-CUSTOM',
    notes: '',
  });

  const loadGuidelines = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await referenceApi.listGuidelines();
      setGuidelines(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGuidelines();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await referenceApi.createGuideline({
        condition_code: form.condition_code.trim().toUpperCase(),
        condition_name: form.condition_name.trim(),
        keywords: form.keywords.split(',').map((s) => s.trim()).filter(Boolean),
        expected_los_min_days: Number(form.expected_los_min_days),
        expected_los_typical_days: Number(form.expected_los_typical_days),
        expected_los_max_days: Number(form.expected_los_max_days),
        max_icu_days: Number(form.max_icu_days),
        inpatient_necessity_criteria: form.inpatient_necessity_criteria
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        required_evidence: form.required_evidence.split(',').map((s) => s.trim()).filter(Boolean),
        guideline_source: form.guideline_source.trim(),
        guideline_clause: form.guideline_clause.trim(),
        notes: form.notes.trim(),
      });
      setShowForm(false);
      setForm((p) => ({
        ...p,
        condition_code: '',
        condition_name: '',
        keywords: '',
        inpatient_necessity_criteria: '',
        required_evidence: '',
        notes: '',
      }));
      await loadGuidelines();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Clinical Necessity & LOS Guidelines"
        subtitle="ICMR & specialty length-of-stay benchmarks, ICU caps, inpatient criteria, and required diagnostic evidence."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Reference Rules' },
          { label: 'Clinical Guidelines' },
        ]}
        actions={
          <>
            <button type="button" onClick={loadGuidelines} disabled={loading} className="btn-secondary">
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button type="button" onClick={() => setShowForm((s) => !s)} className="btn-primary">
              {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {showForm ? 'Close Form' : 'Add Clinical Guideline'}
            </button>
          </>
        }
      />

      {error && <div className="mb-5 rounded-xl bg-[#022B3A] p-4 text-sm text-[#FFFFFF]">{error}</div>}

      {showForm && (
        <form onSubmit={handleCreate} className="card mb-6 space-y-4 p-6">
          <h2 className="text-base font-bold text-[#022B3A]">Add New Clinical LOS Guideline</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="label-field">ICD-10 Condition Code *</label>
              <input
                required
                minLength={2}
                placeholder="N20"
                value={form.condition_code}
                onChange={(e) => setForm({ ...form, condition_code: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label-field">Condition Name *</label>
              <input
                required
                placeholder="Renal Calculi / Ureteroscopy"
                value={form.condition_name}
                onChange={(e) => setForm({ ...form, condition_name: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Guideline Clause</label>
              <input
                value={form.guideline_clause}
                onChange={(e) => setForm({ ...form, guideline_clause: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Min LOS (days)</label>
              <input
                type="number"
                min={0}
                value={form.expected_los_min_days}
                onChange={(e) => setForm({ ...form, expected_los_min_days: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Typical LOS (days)</label>
              <input
                type="number"
                min={0}
                value={form.expected_los_typical_days}
                onChange={(e) => setForm({ ...form, expected_los_typical_days: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Max LOS (days)</label>
              <input
                type="number"
                min={0}
                value={form.expected_los_max_days}
                onChange={(e) => setForm({ ...form, expected_los_max_days: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Max ICU Days</label>
              <input
                type="number"
                min={0}
                value={form.max_icu_days}
                onChange={(e) => setForm({ ...form, max_icu_days: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label-field">Keywords (comma-separated)</label>
              <input
                placeholder="kidney stone, ureteroscopy, calculi"
                value={form.keywords}
                onChange={(e) => setForm({ ...form, keywords: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label-field">Required Evidence (comma-separated)</label>
              <input
                placeholder="CT KUB, Urine Culture, Operative Notes"
                value={form.required_evidence}
                onChange={(e) => setForm({ ...form, required_evidence: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label-field">Inpatient Criteria (one per line)</label>
              <textarea
                rows={3}
                value={form.inpatient_necessity_criteria}
                onChange={(e) => setForm({ ...form, inpatient_necessity_criteria: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label-field">Guideline Source & Notes</label>
              <input
                value={form.guideline_source}
                onChange={(e) => setForm({ ...form, guideline_source: e.target.value })}
                className="input-field mb-2"
              />
              <textarea
                rows={2}
                placeholder="Additional clinical guidance…"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Saving…' : 'Save Clinical Guideline'}
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {guidelines.map((g) => (
          <div key={g.id} className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#022B3A] font-mono text-xs font-extrabold text-[#BFDBF7]">
                  {g.condition_code}
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#022B3A]">{g.condition_name}</h3>
                  <p className="text-xs text-[#1F7A8C]">
                    {g.guideline_source} · <span className="font-mono font-bold">{g.guideline_clause}</span>
                  </p>
                </div>
              </div>
              <Stethoscope className="h-5 w-5 shrink-0 text-[#1F7A8C]" />
            </div>

            <div className="mt-4 grid grid-cols-4 gap-2 text-center text-xs">
              <div className="rounded-lg bg-[#E1E5F2]/60 p-2">
                <p className="text-[#022B3A]/60">Min LOS</p>
                <p className="font-extrabold text-[#022B3A]">{g.expected_los_min_days}d</p>
              </div>
              <div className="rounded-lg bg-[#BFDBF7]/55 p-2">
                <p className="text-[#022B3A]/70">Typical</p>
                <p className="font-extrabold text-[#022B3A]">{g.expected_los_typical_days}d</p>
              </div>
              <div className="rounded-lg bg-[#1F7A8C] p-2 text-[#FFFFFF]">
                <p className="text-[#BFDBF7]">Max LOS</p>
                <p className="font-extrabold">{g.expected_los_max_days}d</p>
              </div>
              <div className="rounded-lg bg-[#022B3A] p-2 text-[#FFFFFF]">
                <p className="text-[#BFDBF7]">Max ICU</p>
                <p className="font-extrabold">{g.max_icu_days}d</p>
              </div>
            </div>

            <div className="mt-4 space-y-2.5 text-xs">
              <div>
                <p className="font-bold text-[#1F7A8C]">Required Evidence:</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {g.required_evidence.map((ev) => (
                    <span key={ev} className="rounded-md bg-[#E1E5F2] px-2 py-0.5 font-semibold text-[#022B3A]">
                      {ev}
                    </span>
                  ))}
                </div>
              </div>
              {g.inpatient_necessity_criteria.length > 0 && (
                <div>
                  <p className="font-bold text-[#1F7A8C]">Inpatient Necessity Criteria:</p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[#022B3A]/80">
                    {g.inpatient_necessity_criteria.map((c, idx) => (
                      <li key={idx}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}
              {g.notes && <p className="text-[#022B3A]/70 italic">{g.notes}</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
