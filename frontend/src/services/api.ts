import axios from 'axios';
import type {
  AssistantQueryPayload,
  AssistantQueryResponse,
  AuditLog,
  BatchIngestionResponse,
  ClaimCreatePayload,
  ClaimDetail,
  ClaimDocument,
  ClaimStatusJourney,
  ClaimSummary,
  ClaimUpdatePayload,
  ClinicalGuideline,
  ClinicalGuidelineCreatePayload,
  DashboardSummary,
  HealthResponse,
  KnowledgeBaseIngestResponse,
  LoginPayload,
  PatientUpdate,
  PolicyTemplate,
  PolicyTemplateCreatePayload,
  RegisterPayload,
  ReviewerActionPayload,
  ReviewerQueueItem,
  RootResponse,
  StructuredIngestionPayload,
  TariffBenchmark,
  TariffBenchmarkCreatePayload,
  TokenResponse,
  User,
  VectorSearchPayload,
  VectorSearchResponse,
  VectorStoreStats,
} from '../types/api';

const TOKEN_KEY = 'claims_copilot_jwt';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401 && !error?.config?.url?.includes('/auth/login')) {
      localStorage.removeItem(TOKEN_KEY);
      if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function extractErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const detail = err.response?.data?.detail;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail)) {
      return detail.map((d) => d.msg || JSON.stringify(d)).join('; ');
    }
    return err.message || 'Network request failed';
  }
  if (err instanceof Error) return err.message;
  return 'An unexpected error occurred';
}

// ==================== Auth ====================
export const authApi = {
  login: async (payload: LoginPayload): Promise<TokenResponse> => {
    const { data } = await apiClient.post<TokenResponse>('/api/v1/auth/login', payload);
    return data;
  },
  register: async (payload: RegisterPayload): Promise<TokenResponse> => {
    const { data } = await apiClient.post<TokenResponse>('/api/v1/auth/register', payload);
    return data;
  },
  me: async (): Promise<User> => {
    const { data } = await apiClient.get<User>('/api/v1/auth/me');
    return data;
  },
  logout: async (): Promise<{ logged_out: boolean }> => {
    const { data } = await apiClient.post('/api/v1/auth/logout');
    return data;
  },
};

// ==================== Health & Root ====================
export const healthApi = {
  getRoot: async (): Promise<RootResponse> => {
    const { data } = await apiClient.get<RootResponse>('/');
    return data;
  },
  getHealth: async (): Promise<HealthResponse> => {
    const { data } = await apiClient.get<HealthResponse>('/health');
    return data;
  },
};

// ==================== Claims & Lifecycle ====================
export const claimsApi = {
  list: async (params?: {
    stage?: string;
    current_owner?: string;
    claim_type?: string;
    priority?: string;
  }): Promise<ClaimSummary[]> => {
    const cleanParams = Object.fromEntries(
      Object.entries(params || {}).filter(([, v]) => v !== undefined && v !== '')
    );
    const { data } = await apiClient.get<ClaimSummary[]>('/api/v1/claims', { params: cleanParams });
    return data;
  },
  create: async (payload: ClaimCreatePayload): Promise<ClaimDetail> => {
    const { data } = await apiClient.post<ClaimDetail>('/api/v1/claims', payload);
    return data;
  },
  getDashboard: async (): Promise<DashboardSummary> => {
    const { data } = await apiClient.get<DashboardSummary>('/api/v1/claims/analytics/dashboard');
    return data;
  },
  getDetail: async (claimIdOrNumber: string): Promise<ClaimDetail> => {
    const { data } = await apiClient.get<ClaimDetail>(`/api/v1/claims/${encodeURIComponent(claimIdOrNumber)}`);
    return data;
  },
  update: async (claimIdOrNumber: string, payload: ClaimUpdatePayload): Promise<ClaimDetail> => {
    const { data } = await apiClient.patch<ClaimDetail>(
      `/api/v1/claims/${encodeURIComponent(claimIdOrNumber)}`,
      payload
    );
    return data;
  },
  remove: async (claimIdOrNumber: string): Promise<{ deleted: boolean; claim_number: string }> => {
    const { data } = await apiClient.delete(`/api/v1/claims/${encodeURIComponent(claimIdOrNumber)}`);
    return data;
  },
  ingestTextDocument: async (
    claimIdOrNumber: string,
    payload: {
      doc_type: string;
      filename: string;
      raw_text: string;
      is_handwritten_or_scanned: boolean;
    },
    useLlm = true
  ): Promise<ClaimDocument> => {
    const { data } = await apiClient.post<ClaimDocument>(
      `/api/v1/claims/${encodeURIComponent(claimIdOrNumber)}/documents/text`,
      payload,
      { params: { use_llm: useLlm } }
    );
    return data;
  },
  uploadFileDocument: async (
    claimIdOrNumber: string,
    formData: FormData
  ): Promise<ClaimDocument> => {
    const { data } = await apiClient.post<ClaimDocument>(
      `/api/v1/claims/${encodeURIComponent(claimIdOrNumber)}/documents/upload`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return data;
  },
  deleteDocument: async (
    claimIdOrNumber: string,
    docId: string
  ): Promise<{ deleted: boolean; document_id: string; filename: string }> => {
    const { data } = await apiClient.delete(
      `/api/v1/claims/${encodeURIComponent(claimIdOrNumber)}/documents/${encodeURIComponent(docId)}`
    );
    return data;
  },
  evaluate: async (
    claimIdOrNumber: string,
    payload: { use_llm: boolean; target_language?: string | null }
  ): Promise<ClaimDetail> => {
    const { data } = await apiClient.post<ClaimDetail>(
      `/api/v1/claims/${encodeURIComponent(claimIdOrNumber)}/evaluate`,
      payload
    );
    return data;
  },
  submitDischarge: async (
    claimIdOrNumber: string,
    payload: {
      discharge_date: string;
      icu_days?: number | null;
      final_bill_amount?: number | null;
      submitted_by: string;
      notes: string;
    }
  ): Promise<ClaimDetail> => {
    const { data } = await apiClient.post<ClaimDetail>(
      `/api/v1/claims/${encodeURIComponent(claimIdOrNumber)}/submit-discharge`,
      payload
    );
    return data;
  },
  respondQuery: async (
    claimIdOrNumber: string,
    payload: {
      responder_type: 'HOSPITAL' | 'PATIENT';
      responder_name: string;
      response_notes: string;
      auto_reevaluate: boolean;
      use_llm: boolean;
    }
  ): Promise<ClaimDetail> => {
    const { data } = await apiClient.post<ClaimDetail>(
      `/api/v1/claims/${encodeURIComponent(claimIdOrNumber)}/respond-query`,
      payload
    );
    return data;
  },
  settle: async (
    claimIdOrNumber: string,
    payload: {
      settled_by: string;
      utr_reference: string;
      settled_amount?: number | null;
      notes: string;
    }
  ): Promise<ClaimDetail> => {
    const { data } = await apiClient.post<ClaimDetail>(
      `/api/v1/claims/${encodeURIComponent(claimIdOrNumber)}/settle`,
      payload
    );
    return data;
  },
  getStatus: async (claimIdOrNumber: string): Promise<ClaimStatusJourney> => {
    const { data } = await apiClient.get<ClaimStatusJourney>(
      `/api/v1/claims/${encodeURIComponent(claimIdOrNumber)}/status`
    );
    return data;
  },
  getPatientUpdate: async (claimIdOrNumber: string, language?: string): Promise<PatientUpdate> => {
    const { data } = await apiClient.get<PatientUpdate>(
      `/api/v1/claims/${encodeURIComponent(claimIdOrNumber)}/patient-update`,
      { params: language ? { language } : undefined }
    );
    return data;
  },
};

// ==================== Reviewer Workflow ====================
export const reviewerApi = {
  getQueue: async (includeAllOpen = false): Promise<ReviewerQueueItem[]> => {
    const { data } = await apiClient.get<ReviewerQueueItem[]>('/api/v1/reviewer/queue', {
      params: { include_all_open: includeAllOpen },
    });
    return data;
  },
  getClaimPacket: async (claimIdOrNumber: string): Promise<ClaimDetail> => {
    const { data } = await apiClient.get<ClaimDetail>(
      `/api/v1/reviewer/claims/${encodeURIComponent(claimIdOrNumber)}`
    );
    return data;
  },
  decide: async (claimIdOrNumber: string, payload: ReviewerActionPayload): Promise<ClaimDetail> => {
    const { data } = await apiClient.post<ClaimDetail>(
      `/api/v1/reviewer/claims/${encodeURIComponent(claimIdOrNumber)}/decide`,
      payload
    );
    return data;
  },
  getAuditTrail: async (claimIdOrNumber: string): Promise<AuditLog[]> => {
    const { data } = await apiClient.get<AuditLog[]>(
      `/api/v1/reviewer/claims/${encodeURIComponent(claimIdOrNumber)}/audit-trail`
    );
    return data;
  },
};

// ==================== Ingestion & Vector Search ====================
export const ingestionApi = {
  uploadBatch: async (formData: FormData): Promise<BatchIngestionResponse> => {
    const { data } = await apiClient.post<BatchIngestionResponse>(
      '/api/v1/ingestion/upload',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return data;
  },
  ingestStructured: async (payload: StructuredIngestionPayload): Promise<BatchIngestionResponse> => {
    const { data } = await apiClient.post<BatchIngestionResponse>(
      '/api/v1/ingestion/structured',
      payload
    );
    return data;
  },
  uploadKnowledgeBase: async (formData: FormData): Promise<KnowledgeBaseIngestResponse> => {
    const { data } = await apiClient.post<KnowledgeBaseIngestResponse>(
      '/api/v1/ingestion/knowledge-base/upload',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return data;
  },
  search: async (payload: VectorSearchPayload): Promise<VectorSearchResponse> => {
    const { data } = await apiClient.post<VectorSearchResponse>('/api/v1/ingestion/search', payload);
    return data;
  },
  getStats: async (): Promise<VectorStoreStats> => {
    const { data } = await apiClient.get<VectorStoreStats>('/api/v1/ingestion/stats');
    return data;
  },
};

// ==================== Reference Rules & Guidelines ====================
export const referenceApi = {
  listPolicies: async (): Promise<PolicyTemplate[]> => {
    const { data } = await apiClient.get<PolicyTemplate[]>('/api/v1/reference/policies');
    return data;
  },
  createPolicy: async (payload: PolicyTemplateCreatePayload): Promise<PolicyTemplate> => {
    const { data } = await apiClient.post<PolicyTemplate>('/api/v1/reference/policies', payload);
    return data;
  },
  listGuidelines: async (): Promise<ClinicalGuideline[]> => {
    const { data } = await apiClient.get<ClinicalGuideline[]>('/api/v1/reference/guidelines');
    return data;
  },
  createGuideline: async (payload: ClinicalGuidelineCreatePayload): Promise<ClinicalGuideline> => {
    const { data } = await apiClient.post<ClinicalGuideline>('/api/v1/reference/guidelines', payload);
    return data;
  },
  listTariffs: async (): Promise<TariffBenchmark[]> => {
    const { data } = await apiClient.get<TariffBenchmark[]>('/api/v1/reference/tariffs');
    return data;
  },
  createTariff: async (payload: TariffBenchmarkCreatePayload): Promise<TariffBenchmark> => {
    const { data } = await apiClient.post<TariffBenchmark>('/api/v1/reference/tariffs', payload);
    return data;
  },
};

// ==================== Multilingual Voice / Chat Assistant ====================
export const assistantApi = {
  query: async (payload: AssistantQueryPayload): Promise<AssistantQueryResponse> => {
    const { data } = await apiClient.post<AssistantQueryResponse>('/api/v1/assistant/query', payload);
    return data;
  },
};
