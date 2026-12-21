/**
 * Growth OS 4.0 Client API Service
 * Stores auth token strictly in memory (never in localStorage).
 */

import type {
  AuthUser,
  ActiveSessionInfo,
  Growth4DataBundle,
  ProductFeature,
  ExecutiveDecision,
  DelegatedTask,
  TerritoryBusiness,
  FieldVisit,
  OnboardingProject,
  CommissionPlanConfig,
  SubscriptionPayment,
  CommissionEntry,
  PartnerApplication,
  AcademyProgress,
  HiringCandidate,
  CityLaunchRecord,
  CountryResearchRecord,
  CompanyProfile6AI,
  StartupOpportunity,
  AdCampaign,
  ContentItem,
  ProductFeedbackItem,
  AutomationRule,
  IntegrationItem,
  UserInvite,
} from '../types/growth4';

import { handleLocalRequest } from './localBackendFallback';

let inMemoryToken: string | null = null;
let localFallbackActive = false;

export function isLocalFallbackMode(): boolean {
  return localFallbackActive;
}

export function setApiToken(token: string | null) {
  inMemoryToken = token;
}

export function getApiToken(): string | null {
  return inMemoryToken;
}

export class ApiError extends Error {
  status: number;
  data: any;
  constructor(message: string, status: number, data?: any) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

function shouldFallbackToLocal(path: string, status: number): boolean {
  return (
    status === 404 &&
    (path === '/api/auth/auto-enter' ||
      path === '/api/auth/status' ||
      path.startsWith('/api/public/'))
  );
}

async function request<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  if (localFallbackActive) {
    return handleLocalRequest<T>(path, options);
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (inMemoryToken) {
    headers['Authorization'] = `Bearer ${inMemoryToken}`;
  }

  let resp: Response;
  try {
    resp = await fetch(path, {
      ...options,
      headers,
    });
  } catch (err) {
    if (
      path === '/api/auth/auto-enter' ||
      path === '/api/auth/status' ||
      path.startsWith('/api/public/')
    ) {
      localFallbackActive = true;
      return handleLocalRequest<T>(path, options);
    }
    throw err;
  }

  if (shouldFallbackToLocal(path, resp.status)) {
    localFallbackActive = true;
    return handleLocalRequest<T>(path, options);
  }

  let data: any = null;
  const text = await resp.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }

  if (!resp.ok) {
    throw new ApiError(data?.error || `Ошибка запроса (HTTP ${resp.status})`, resp.status, data);
  }
  return data as T;
}

export const api = {
  // Public
  publicCommissionPreview: () => request<{ plan: Partial<CommissionPlanConfig> }>('/api/public/commission-preview'),
  publicPartnerApply: (payload: Record<string, any>) =>
    request<{ ok: boolean; applicationId: string; message: string }>('/api/public/partner-apply', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  publicTrackRef: (payload: { refCode: string; niche: string; campaign?: string }) =>
    request<{ ok: boolean; tracked: boolean }>('/api/public/track-ref', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  publicDemoLead: (payload: { businessName: string; contact: string; niche: string; refCode?: string; consentGiven: boolean }) =>
    request<{ ok: boolean; message: string }>('/api/public/demo-lead', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Auth
  authStatus: () =>
    request<{ needsSetup: boolean; hasEnvPasscode: boolean; authenticated: boolean; user: AuthUser | null }>('/api/auth/status'),
  autoEnter: (role: 'founder' | 'operations' = 'founder') =>
    request<{ token: string; user: AuthUser }>('/api/auth/auto-enter', {
      method: 'POST',
      body: JSON.stringify({ role }),
    }),
  setupFounder: (payload: { fullName: string; email: string; password: string }) =>
    request<{ token: string; user: AuthUser }>('/api/auth/setup-founder', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    request<{ token: string; user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  registerInvite: (payload: { code: string; fullName: string; email: string; password: string }) =>
    request<{ token: string; user: AuthUser }>('/api/auth/register-invite', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  getSessions: () => request<{ sessions: ActiveSessionInfo[] }>('/api/auth/sessions'),
  revokeSession: (id: string) => request(`/api/auth/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Full State
  getState: () => request<{ user: AuthUser; data: Growth4DataBundle }>('/api/state'),
  syncLegacy: (payload: Record<string, any>) =>
    request<{ ok: boolean; added: Record<string, number>; data: Growth4DataBundle }>('/api/legacy/sync', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Users & Invites
  inviteUser: (payload: { email: string; fullName: string; role: string; cityId: string; countryId?: string }) =>
    request<{ invite: UserInvite }>('/api/users/invite', { method: 'POST', body: JSON.stringify(payload) }),
  updateUser: (id: string, payload: Partial<AuthUser>) =>
    request<{ user: AuthUser }>(`/api/users/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(payload) }),

  // Product Readiness
  updateFeature: (id: string, payload: Partial<ProductFeature>) =>
    request<{ feature: ProductFeature }>(`/api/product-features/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Decisions
  createDecision: (payload: Partial<ExecutiveDecision>) =>
    request<{ decision: ExecutiveDecision }>('/api/decisions', { method: 'POST', body: JSON.stringify(payload) }),
  resolveDecision: (id: string, payload: { status: ExecutiveDecision['status']; decisionNote?: string; delegateTo?: string; deferredUntil?: string }) =>
    request<{ decision: ExecutiveDecision }>(`/api/decisions/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Delegated Tasks
  createDelegatedTask: (payload: Partial<DelegatedTask>) =>
    request<{ task: DelegatedTask }>('/api/delegated-tasks', { method: 'POST', body: JSON.stringify(payload) }),
  updateDelegatedTask: (id: string, payload: Partial<DelegatedTask>) =>
    request<{ task: DelegatedTask }>(`/api/delegated-tasks/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Field Sales & Territories
  createBusiness: (payload: Partial<TerritoryBusiness>) =>
    request<{ business: TerritoryBusiness }>('/api/businesses', { method: 'POST', body: JSON.stringify(payload) }),
  importBusinessesCsv: (cityId: string, rows: any[]) =>
    request<{ ok: boolean; added: number; skippedDuplicates: number }>('/api/businesses/import-csv', {
      method: 'POST',
      body: JSON.stringify({ cityId, rows }),
    }),
  updateBusiness: (id: string, payload: Partial<TerritoryBusiness>) =>
    request<{ business: TerritoryBusiness }>(`/api/businesses/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  createVisit: (payload: { businessId: string; outcome: FieldVisit['outcome']; note: string; nextStepDate?: string; refusalReason?: string; tariffName?: string }) =>
    request<{ visit: FieldVisit; business: TerritoryBusiness }>('/api/visits', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  confirmAttribution: (payload: { businessName: string; refCode?: string; niche?: string }) =>
    request('/api/attributions/confirm', { method: 'POST', body: JSON.stringify(payload) }),

  // Onboarding
  createOnboarding: (payload: Partial<OnboardingProject>) =>
    request<{ project: OnboardingProject }>('/api/onboarding', { method: 'POST', body: JSON.stringify(payload) }),
  updateOnboarding: (id: string, payload: Partial<OnboardingProject>) =>
    request<{ project: OnboardingProject }>(`/api/onboarding/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Commissions & Payments
  updateCommissionPlan: (payload: Partial<CommissionPlanConfig>) =>
    request<{ commissionPlan: CommissionPlanConfig }>('/api/commission-plan', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  createPayment: (payload: Record<string, any>) =>
    request<{ payment: SubscriptionPayment; entries: CommissionEntry[] }>('/api/payments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  refundPayment: (id: string, payload: { refundAmountKZT: number; reason: string }) =>
    request<{ payment: SubscriptionPayment; adjustments: CommissionEntry[] }>(`/api/payments/${encodeURIComponent(id)}/refund`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateCommission: (id: string, payload: { status: CommissionEntry['status']; note?: string; disputeReason?: string }) =>
    request<{ entry: CommissionEntry }>(`/api/commissions/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  createDispute: (payload: { entryId?: string; businessName: string; reason: string }) =>
    request('/api/disputes', { method: 'POST', body: JSON.stringify(payload) }),
  resolveDispute: (id: string, payload: { status: 'resolved' | 'rejected'; resolution: string }) =>
    request(`/api/disputes/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(payload) }),

  // Partners & Academy
  updatePartnerApplication: (id: string, payload: { status?: PartnerApplication['status']; notes?: string; assigneeName?: string; generateInvite?: boolean }) =>
    request<{ application: PartnerApplication; invite?: UserInvite }>(`/api/partner-applications/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  updateAcademyProgress: (payload: Partial<AcademyProgress> & { userId?: string }) =>
    request<{ progress: AcademyProgress }>('/api/academy/progress', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Hiring, Cities & Countries
  createCandidate: (payload: Partial<HiringCandidate>) =>
    request<{ candidate: HiringCandidate }>('/api/candidates', { method: 'POST', body: JSON.stringify(payload) }),
  updateCandidate: (id: string, payload: Partial<HiringCandidate>) =>
    request<{ candidate: HiringCandidate }>(`/api/candidates/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  createCity: (payload: Partial<CityLaunchRecord>) =>
    request<{ city: CityLaunchRecord }>('/api/cities', { method: 'POST', body: JSON.stringify(payload) }),
  updateCity: (id: string, payload: Partial<CityLaunchRecord>) =>
    request<{ city: CityLaunchRecord }>(`/api/cities/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  updateCountry: (id: string, payload: Partial<CountryResearchRecord>) =>
    request<{ country: CountryResearchRecord }>(`/api/countries/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Opportunities
  updateCompanyProfile: (payload: Partial<CompanyProfile6AI>) =>
    request<{ companyProfile: CompanyProfile6AI }>('/api/company-profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  createOpportunity: (payload: Partial<StartupOpportunity>) =>
    request<{ opportunity: StartupOpportunity }>('/api/opportunities', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateOpportunity: (id: string, payload: Partial<StartupOpportunity>) =>
    request<{ opportunity: StartupOpportunity }>(`/api/opportunities/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  checkOpportunitiesNow: () =>
    request<{ ok: boolean; checked: number; found: number; errors: number; manual: number; opportunitySources: any[]; opportunities: any[]; opportunityLogs: any[] }>('/api/opportunities/check', {
      method: 'POST',
    }),

  // Marketing, Content, Feedback, Automations, Integrations
  createCampaign: (payload: Partial<AdCampaign>) =>
    request<{ campaign: AdCampaign }>('/api/campaigns', { method: 'POST', body: JSON.stringify(payload) }),
  updateCampaign: (id: string, payload: Partial<AdCampaign>) =>
    request<{ campaign: AdCampaign }>(`/api/campaigns/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  createContent: (payload: Partial<ContentItem>) =>
    request<{ item: ContentItem }>('/api/content', { method: 'POST', body: JSON.stringify(payload) }),
  updateContent: (id: string, payload: Partial<ContentItem>) =>
    request<{ item: ContentItem }>(`/api/content/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  createFeedback: (payload: Partial<ProductFeedbackItem>) =>
    request<{ item: ProductFeedbackItem }>('/api/feedback', { method: 'POST', body: JSON.stringify(payload) }),
  updateFeedback: (id: string, payload: Partial<ProductFeedbackItem>) =>
    request<{ item: ProductFeedbackItem }>(`/api/feedback/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  toggleAutomation: (id: string, enabled: boolean) =>
    request<{ automation: AutomationRule }>(`/api/automations/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ enabled }),
    }),
  runAutomation: (id: string) =>
    request<{ ok: boolean; automation: AutomationRule }>(`/api/automations/${encodeURIComponent(id)}/run`, {
      method: 'POST',
    }),
  updateIntegration: (id: string, payload: Partial<IntegrationItem>) =>
    request<{ integration: IntegrationItem }>(`/api/integrations/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  markNotificationRead: (id: string) =>
    request(`/api/notifications/${encodeURIComponent(id)}`, { method: 'PATCH' }),

  // AI Assistant
  askAi: (prompt: string) =>
    request<{ ok: boolean; answer: string; model: string }>('/api/ai/assistant', {
      method: 'POST',
      body: JSON.stringify({ prompt }),
    }),

  // Backup & Audit
  exportServerBackup: () => request<Record<string, any>>('/api/backup/export'),
  getAuditLogs: () => request<{ logs: any[] }>('/api/audit-logs'),
};
