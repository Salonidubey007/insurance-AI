import axios from 'axios';
import {
  FamilyImpactResult,
  FraudCheckResult,
  InsuranceHealthResult,
  LoginResponse,
  PolicyAuthenticityResult,
  Token,
} from '../types';

const API_BASE = process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000';

const client = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

// Attach JWT token to every request
client.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 → redirect to login
client.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url;
    const isAuthSubmission = [
      '/api/auth/login',
      '/api/auth/verify-otp',
      '/api/auth/register',
    ].includes(url || '');
    if (error.response?.status === 401 && !isAuthSubmission) {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ── Auth ─────────────────────────────────────────────────────────────────────
export const authApi = {
  register: (data: { email: string; password: string; full_name?: string; user_type?: string }) =>
    client.post('/api/auth/register', data),
  login: (data: { email: string; password: string }) =>
    client.post<LoginResponse>('/api/auth/login', data),
  verifyOtp: (data: { email: string; code: string }) =>
    client.post<Token>('/api/auth/verify-otp', data),
};

export const insuranceHealthApi = {
  get: (retirementGap?: number) =>
    client.get<InsuranceHealthResult>('/api/insurance-health', {
      params: retirementGap == null ? undefined : { retirement_gap: retirementGap },
    }),
};

export const reportsApi = {
  downloadInsuranceDna: () =>
    client.get<Blob>('/api/reports/insurance-dna', { responseType: 'blob' }),
};

export const fraudApi = {
  check: (data: {
    agent_name: string;
    phone: string;
    email: string;
    message: string;
    whatsapp_content: string;
    policy_information: string;
  }) => client.post<FraudCheckResult>('/api/fraud/check', data),
  verifyPolicy: (data: {
    policy_number: string;
    provider: string;
    coverage: number | null;
    premium: number | null;
    description: string;
  }) => client.post<PolicyAuthenticityResult>('/api/fraud/verify-policy', data),
  education: () => client.get<{ guidance_keys: string[] }>('/api/fraud/education'),
  scanPolicy: (document_text: string) =>
    client.post('/api/fraud/scan-policy', { document_text }),
  claimRisk: (data: object) =>
    client.post('/api/fraud/claim-risk', data),
  misSelling: (data: object) =>
    client.post('/api/fraud/mis-selling', data),
  renewalCheck: (message_text: string) =>
    client.post('/api/fraud/renewal-check', { message_text }),
};

export const simulationApi = {
  familyImpact: (scenario_b_total_coverage?: number) =>
    client.post<FamilyImpactResult>('/api/simulations/family-impact', {
      scenario_b_total_coverage,
    }),
  lifeEvents: (event_type: string, parameters: object = {}) =>
    client.post('/api/simulations/life-events', { event_type, parameters }),
  digitalTwin: () =>
    client.get('/api/simulations/digital-twin'),
  roadmap: () =>
    client.get('/api/journeys/roadmap'),
};

// ── Users ─────────────────────────────────────────────────────────────────────
export const userApi = {
  getMe: () => client.get('/api/users/me'),
  updateProfile: (data: object) => client.post('/api/users/profile', data),
};

// ── Policies ──────────────────────────────────────────────────────────────────
export const policyApi = {
  list: (params?: object) => client.get('/api/policies', { params }),
  getById: (id: number) => client.get(`/api/policies/${id}`),
  search: (query: string, top_k = 10) =>
    client.get('/api/search', { params: { query, top_k } }),
  analyzeDocument: (document_text: string, policy_name?: string) =>
    client.post('/api/policies/analyze', { document_text, policy_name }),
  analyzePdf: (file: File, policy_name?: string) => {
    const formData = new FormData();
    formData.append('file', file);
    if (policy_name) formData.append('policy_name', policy_name);
    return client.post('/api/policies/analyze-pdf', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  askDocument: (document_text: string, question: string) =>
    client.post('/api/policies/ask-pdf', { document_text, question }),
};

// ── Recommendations ───────────────────────────────────────────────────────────
export const recommendationApi = {
  get: (params?: { top_k?: number }) =>
    client.post('/api/recommendations', params || {}),
  estimateLife: (data: object) =>
    client.post('/api/recommendations/estimate/life', data),
  journey: (category: string, data: object) =>
    client.post(`/api/journeys/${category}`, data),
};

// ── Feedback ──────────────────────────────────────────────────────────────────
export const feedbackApi = {
  submit: (data: { policy_id: number; feedback_type: string; comment?: string }) =>
    client.post('/api/feedback', data),
  getAll: () => client.get('/api/feedback'),
};

// ── Chat ──────────────────────────────────────────────────────────────────────
export const chatApi = {
  send: (message: string, conversation_id?: string, language: 'en' | 'hi' = 'en') =>
    client.post('/api/chat', { message, conversation_id, language }),
  copilot: (message: string) =>
    client.post('/api/chat/copilot', { message }),
};

// ── Risk Assessment ───────────────────────────────────────────────────────────
export const riskApi = {
  assess: (policy_id: number) =>
    client.post('/api/risk/assess', { policy_id }),
  assessProfile: () => client.get('/api/risk/profile'),
  assessAffordability: (policy_id: number) =>
    client.get(`/api/risk/affordability/${policy_id}`),
};

// ── Policy Comparison ─────────────────────────────────────────────────────────
export const compareApi = {
  compare: (policy_ids: number[]) =>
    client.post('/api/compare', { policy_ids }),
};

// ── Companies ─────────────────────────────────────────────────────────────────
export const companiesApi = {
  list: () => client.get('/api/companies'),
  getById: (id: number) => client.get(`/api/companies/${id}`),
  create: (data: { name: string; email?: string; website?: string; description?: string }) =>
    client.post('/api/companies', data),
  update: (id: number, data: object) => client.put(`/api/companies/${id}`, data),
  policies: (id: number) => client.get(`/api/companies/${id}/policies`),
};

// ── Admin: policy management ──────────────────────────────────────────────────
export const adminPolicyApi = {
  create: (data: object) => client.post('/api/policies', data),
  update: (id: number, data: object) => client.put(`/api/policies/${id}`, data),
  remove: (id: number) => client.delete(`/api/policies/${id}`),
};

export const insurerApi = {
  submissions: (params?: object) => client.get('/api/insurer/submissions', { params }),
  submitPolicy: (data: object) => client.post('/api/insurer/submissions', data),
  reviewSubmission: (id: number, status: 'approved' | 'rejected', review_notes?: string) =>
    client.patch(`/api/insurer/submissions/${id}/review`, { status, review_notes }),
  insights: () => client.get('/api/insurer/insights'),
};

export const adminApi = {
  users: () => client.get('/api/admin/users'),
  updateUserRole: (id: number, role: string, company_id?: number) =>
    client.patch(`/api/admin/users/${id}/role`, { role, company_id }),
  analytics: () => client.get('/api/admin/analytics'),
  uploadPolicies: (csv: string) =>
    client.post('/api/admin/policies/upload', csv, { headers: { 'Content-Type': 'text/csv' } }),
};

export default client;
