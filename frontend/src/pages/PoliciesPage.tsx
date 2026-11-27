import React, { useEffect, useState } from 'react';
import { BookOpen, Plus, RefreshCw, X } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { extractErrorMessage, referenceApi } from '../services/api';
import type { PolicyTemplate } from '../types/api';
import { formatDate, formatINR } from '../utils/format';

export const PoliciesPage: React.FC = () => {
  const [policies, setPolicies] = useState<PolicyTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    policy_number: '',
    insurer_name: '',
    plan_name: '',
    holder_name: '',
    policy_start_date: '2025-01-01',
    policy_end_date: '2027-12-31',
    sum_insured: '500000',
    available_balance: '500000',
    room_rent_daily_cap: '5000',
    icu_daily_cap: '10000',
    copay_pct: '0',
    initial_waiting_days: '30',
    ped_waiting_days: '1095',
    declared_peds: '',
  });

  const loadPolicies = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await referenceApi.listPolicies();
      setPolicies(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPolicies();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await referenceApi.createPolicy({
        policy_number: form.policy_number.trim(),
        insurer_name: form.insurer_name.trim(),
        plan_name: form.plan_name.trim(),
        holder_name: form.holder_name.trim(),
        policy_start_date: form.policy_start_date,
        policy_end_date: form.policy_end_date,
        sum_insured: Number(form.sum_insured),
        available_balance: form.available_balance ? Number(form.available_balance) : null,
        room_rent_daily_cap: Number(form.room_rent_daily_cap),
        icu_daily_cap: Number(form.icu_daily_cap),
        copay_pct: Number(form.copay_pct),
        initial_waiting_days: Number(form.initial_waiting_days),
        ped_waiting_days: Number(form.ped_waiting_days),
        declared_peds: form.declared_peds
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        specific_waiting_periods: { cataract: 730, hernia: 730, cholecystectomy: 730 },
        sub_limits: [],
        exclusions: [],
        network_hospitals: [],
        clauses: {
          'CL-2.1': { title: 'Inpatient Hospitalization', text: 'Covers medically necessary inpatient admission >= 24 hours.' },
          'CL-4.1': { title: 'Room Rent Cap', text: `Room rent capped at INR ${form.room_rent_daily_cap}/day.` },
        },
      });
      setShowForm(false);
      setForm((p) => ({ ...p, policy_number: '', insurer_name: '', plan_name: '', holder_name: '' }));
      await loadPolicies();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Policy Templates & Coverage Rules"
        subtitle="Health insurance policies, waiting periods, room/ICU caps, sub-limits, exclusions, and empanelled hospital networks."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Reference Rules' },
          { label: 'Policies' },
        ]}
        actions={
          <>
            <button type="button" onClick={loadPolicies} disabled={loading} className="btn-secondary">
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button type="button" onClick={() => setShowForm((s) => !s)} className="btn-primary">
              {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {showForm ? 'Close Form' : 'Add Policy Template'}
            </button>
          </>
        }
      />

      {error && <div className="mb-5 rounded-xl bg-[#022B3A] p-4 text-sm text-[#FFFFFF]">{error}</div>}

      {showForm && (
        <form onSubmit={handleCreate} className="card mb-6 space-y-4 p-6">
          <h2 className="text-base font-bold text-[#022B3A]">Create New Policy Template</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="label-field">Policy Number *</label>
              <input
                required
                minLength={3}
                placeholder="POL-ICICI-2026-1001"
                value={form.policy_number}
                onChange={(e) => setForm({ ...form, policy_number: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Insurer Name *</label>
              <input
                required
                placeholder="ICICI Lombard Health"
                value={form.insurer_name}
                onChange={(e) => setForm({ ...form, insurer_name: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Plan Name *</label>
              <input
                required
                placeholder="Complete Health Shield"
                value={form.plan_name}
                onChange={(e) => setForm({ ...form, plan_name: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Policyholder Name *</label>
              <input
                required
                placeholder="Neha Kapoor"
                value={form.holder_name}
                onChange={(e) => setForm({ ...form, holder_name: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Start Date *</label>
              <input
                type="date"
                required
                value={form.policy_start_date}
                onChange={(e) => setForm({ ...form, policy_start_date: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">End Date *</label>
              <input
                type="date"
                required
                value={form.policy_end_date}
                onChange={(e) => setForm({ ...form, policy_end_date: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Sum Insured (INR)</label>
              <input
                type="number"
                value={form.sum_insured}
                onChange={(e) => setForm({ ...form, sum_insured: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Available Balance (INR)</label>
              <input
                type="number"
                value={form.available_balance}
                onChange={(e) => setForm({ ...form, available_balance: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Room Rent Daily Cap</label>
              <input
                type="number"
                value={form.room_rent_daily_cap}
                onChange={(e) => setForm({ ...form, room_rent_daily_cap: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">ICU Daily Cap</label>
              <input
                type="number"
                value={form.icu_daily_cap}
                onChange={(e) => setForm({ ...form, icu_daily_cap: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Co-Pay (%)</label>
              <input
                type="number"
                step="0.1"
                value={form.copay_pct}
                onChange={(e) => setForm({ ...form, copay_pct: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Declared PEDs (comma-sep)</label>
              <input
                placeholder="Hypertension, Diabetes"
                value={form.declared_peds}
                onChange={(e) => setForm({ ...form, declared_peds: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Creating…' : 'Save Policy Template'}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-5">
        {policies.map((p) => (
          <div key={p.id} className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#022B3A] px-6 py-4 text-[#FFFFFF]">
              <div className="flex items-center gap-3">
                <BookOpen className="h-5 w-5 text-[#BFDBF7]" />
                <div>
                  <h3 className="text-base font-bold">
                    {p.insurer_name} — {p.plan_name}
                  </h3>
                  <p className="font-mono text-xs text-[#BFDBF7]">
                    {p.policy_number} · Holder: {p.holder_name} · Valid {formatDate(p.policy_start_date)} to {formatDate(p.policy_end_date)}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-[#BFDBF7]">Sum Insured / Available</p>
                <p className="text-sm font-extrabold">
                  {formatINR(p.sum_insured)} / {formatINR(p.available_balance)}
                </p>
              </div>
            </div>

            <div className="space-y-4 p-6">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 text-xs">
                <div className="rounded-lg bg-[#E1E5F2]/60 p-3">
                  <p className="font-bold text-[#1F7A8C]">Room Cap / Day</p>
                  <p className="mt-1 text-sm font-extrabold">{formatINR(p.room_rent_daily_cap)}</p>
                </div>
                <div className="rounded-lg bg-[#E1E5F2]/60 p-3">
                  <p className="font-bold text-[#1F7A8C]">ICU Cap / Day</p>
                  <p className="mt-1 text-sm font-extrabold">{formatINR(p.icu_daily_cap)}</p>
                </div>
                <div className="rounded-lg bg-[#E1E5F2]/60 p-3">
                  <p className="font-bold text-[#1F7A8C]">Co-Pay</p>
                  <p className="mt-1 text-sm font-extrabold">{p.copay_pct}%</p>
                </div>
                <div className="rounded-lg bg-[#E1E5F2]/60 p-3">
                  <p className="font-bold text-[#1F7A8C]">Initial Wait</p>
                  <p className="mt-1 text-sm font-extrabold">{p.initial_waiting_days} days</p>
                </div>
                <div className="rounded-lg bg-[#E1E5F2]/60 p-3">
                  <p className="font-bold text-[#1F7A8C]">PED Wait</p>
                  <p className="mt-1 text-sm font-extrabold">{p.ped_waiting_days} days</p>
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#1F7A8C]">
                    Key Clauses ({Object.keys(p.clauses || {}).length})
                  </p>
                  <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1 text-xs">
                    {Object.entries(p.clauses || {}).map(([cid, cval]) => (
                      <div key={cid} className="rounded-lg bg-[#E1E5F2]/40 p-2.5">
                        <span className="font-mono font-bold text-[#1F7A8C]">{cid}</span>{' '}
                        <span className="font-bold text-[#022B3A]">
                          {typeof cval === 'object' ? cval.title : ''}
                        </span>
                        <p className="mt-0.5 text-[#022B3A]/75">
                          {typeof cval === 'object' ? cval.text : String(cval)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#1F7A8C]">
                    Network Hospitals ({p.network_hospitals.length}) & PEDs
                  </p>
                  <div className="space-y-1.5 text-xs">
                    {p.network_hospitals.map((h, idx) => (
                      <div key={idx} className="rounded-lg border border-[#BFDBF7] bg-[#FFFFFF] px-3 py-2">
                        <span className="font-bold text-[#022B3A]">{String(h.hospital_name || '')}</span>{' '}
                        <span className="text-[#1F7A8C]">({String(h.city || '')})</span>
                      </div>
                    ))}
                    {p.declared_peds.length > 0 && (
                      <p className="pt-2 text-[#022B3A]">
                        <strong>Declared PEDs:</strong> {p.declared_peds.join(', ')}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
