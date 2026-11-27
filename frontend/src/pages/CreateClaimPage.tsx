import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, FilePlus2 } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { claimsApi, extractErrorMessage, referenceApi } from '../services/api';
import type { PolicyTemplate } from '../types/api';
import { SUPPORTED_LANGUAGES } from '../utils/format';

export const CreateClaimPage: React.FC = () => {
  const navigate = useNavigate();
  const [policies, setPolicies] = useState<PolicyTemplate[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    claim_type: 'PRE_AUTH',
    priority: 'NORMAL',
    preferred_language: 'en',
    patient_name: '',
    patient_age: '',
    patient_gender: 'Male',
    patient_phone: '',
    policy_number: '',
    hospital_name: '',
    hospital_id: '',
    admission_date: '',
    discharge_date: '',
    icu_days: '0',
    primary_diagnosis: '',
    icd_code: '',
    procedures: '',
    claimed_amount: '0',
  });

  useEffect(() => {
    referenceApi.listPolicies().then(setPolicies).catch(() => {});
  }, []);

  const handleChange = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const created = await claimsApi.create({
        claim_type: form.claim_type,
        priority: form.priority,
        preferred_language: form.preferred_language,
        patient_name: form.patient_name.trim() || undefined,
        patient_age: form.patient_age ? Number(form.patient_age) : null,
        patient_gender: form.patient_gender || undefined,
        patient_phone: form.patient_phone.trim() || undefined,
        policy_number: form.policy_number.trim() || undefined,
        hospital_name: form.hospital_name.trim() || undefined,
        hospital_id: form.hospital_id.trim() || undefined,
        admission_date: form.admission_date || null,
        discharge_date: form.discharge_date || null,
        icu_days: Number(form.icu_days || 0),
        primary_diagnosis: form.primary_diagnosis.trim() || undefined,
        icd_code: form.icd_code.trim() || undefined,
        procedures: form.procedures
          .split(',')
          .map((p) => p.trim())
          .filter(Boolean),
        claimed_amount: Number(form.claimed_amount || 0),
      });
      navigate(`/claims/${created.claim_number}`);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Initiate New Cashless Claim"
        subtitle="Create a pre-authorization, discharge, or settlement claim record and proceed to document ingestion & AI evaluation."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Claims', to: '/claims' },
          { label: 'New Claim' },
        ]}
        actions={
          <Link to="/claims" className="btn-secondary">
            <ArrowLeft className="h-4 w-4" />
            Back to Claims
          </Link>
        }
      />

      {error && (
        <div className="mb-5 rounded-xl bg-[#022B3A] p-4 text-sm text-[#FFFFFF]">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card p-6">
          <h2 className="mb-4 text-base font-bold text-[#022B3A]">1. Claim Type & Priority</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label-field">Claim Type</label>
              <select
                value={form.claim_type}
                onChange={(e) => handleChange('claim_type', e.target.value)}
                className="input-field"
              >
                <option value="PRE_AUTH">Pre-Authorization (PRE_AUTH)</option>
                <option value="DISCHARGE">Discharge Approval (DISCHARGE)</option>
                <option value="SETTLEMENT">Final Settlement (SETTLEMENT)</option>
              </select>
            </div>
            <div>
              <label className="label-field">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => handleChange('priority', e.target.value)}
                className="input-field"
              >
                <option value="LOW">Low</option>
                <option value="NORMAL">Normal</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
            <div>
              <label className="label-field">Patient Preferred Language</label>
              <select
                value={form.preferred_language}
                onChange={(e) => handleChange('preferred_language', e.target.value)}
                className="input-field"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="mb-4 text-base font-bold text-[#022B3A]">2. Patient & Policy Details</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="label-field">Patient Full Name</label>
              <input
                type="text"
                value={form.patient_name}
                onChange={(e) => handleChange('patient_name', e.target.value)}
                placeholder="e.g. Kavita Rao"
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Age</label>
              <input
                type="number"
                min={0}
                max={120}
                value={form.patient_age}
                onChange={(e) => handleChange('patient_age', e.target.value)}
                placeholder="38"
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Gender</label>
              <select
                value={form.patient_gender}
                onChange={(e) => handleChange('patient_gender', e.target.value)}
                className="input-field"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="label-field">Patient Phone</label>
              <input
                type="text"
                value={form.patient_phone}
                onChange={(e) => handleChange('patient_phone', e.target.value)}
                placeholder="+91-9845012345"
                className="input-field"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label-field">Policy Number</label>
              <input
                type="text"
                list="policy-options"
                value={form.policy_number}
                onChange={(e) => handleChange('policy_number', e.target.value)}
                placeholder="POL-STAR-2025-8891"
                className="input-field"
              />
              <datalist id="policy-options">
                {policies.map((p) => (
                  <option key={p.id} value={p.policy_number}>
                    {p.insurer_name} — {p.plan_name}
                  </option>
                ))}
              </datalist>
            </div>
            <div>
              <label className="label-field">Claimed Amount (INR)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={form.claimed_amount}
                onChange={(e) => handleChange('claimed_amount', e.target.value)}
                className="input-field"
              />
            </div>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="mb-4 text-base font-bold text-[#022B3A]">3. Hospital & Clinical Context</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="label-field">Hospital Name</label>
              <input
                type="text"
                value={form.hospital_name}
                onChange={(e) => handleChange('hospital_name', e.target.value)}
                placeholder="Apollo Specialty Hospital, Bengaluru"
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Hospital ID</label>
              <input
                type="text"
                value={form.hospital_id}
                onChange={(e) => handleChange('hospital_id', e.target.value)}
                placeholder="HOSP-BLR-001"
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">ICD-10 Code</label>
              <input
                type="text"
                value={form.icd_code}
                onChange={(e) => handleChange('icd_code', e.target.value)}
                placeholder="e.g. K35.8, J18.9, A97.1"
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Admission Date</label>
              <input
                type="date"
                value={form.admission_date}
                onChange={(e) => handleChange('admission_date', e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Discharge Date</label>
              <input
                type="date"
                value={form.discharge_date}
                onChange={(e) => handleChange('discharge_date', e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">ICU Days</label>
              <input
                type="number"
                min={0}
                value={form.icu_days}
                onChange={(e) => handleChange('icu_days', e.target.value)}
                className="input-field"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label-field">Primary Diagnosis</label>
              <input
                type="text"
                value={form.primary_diagnosis}
                onChange={(e) => handleChange('primary_diagnosis', e.target.value)}
                placeholder="e.g. Acute Appendicitis"
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Procedures (comma-separated)</label>
              <input
                type="text"
                value={form.procedures}
                onChange={(e) => handleChange('procedures', e.target.value)}
                placeholder="Laparoscopic Appendectomy"
                className="input-field"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Link to="/claims" className="btn-secondary">
            Cancel
          </Link>
          <button type="submit" disabled={submitting} className="btn-primary px-6">
            <FilePlus2 className="h-4 w-4" />
            {submitting ? 'Creating Claim…' : 'Create Cashless Claim'}
          </button>
        </div>
      </form>
    </div>
  );
};
