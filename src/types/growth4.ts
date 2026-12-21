/**
 * Growth OS 4.0 — 6AI Business Growth System
 * Extended domain types for multi-user RBAC, field sales, commissions,
 * onboarding, city/country scaling, startup opportunities, hiring & automations.
 * Preserves full compatibility with existing src/types/index.ts entities.
 */

export type SystemRole =
  | 'founder'
  | 'operations'
  | 'sales_rep'
  | 'referral_partner'
  | 'implementer'
  | 'city_partner'
  | 'country_partner'
  | 'marketer'
  | 'grants_specialist'
  | 'finance'
  | 'contractor';

export const ROLE_LABELS: Record<SystemRole, string> = {
  founder: 'Основатель (CEO)',
  operations: 'Операционный директор / Координатор',
  sales_rep: 'Торговый представитель',
  referral_partner: 'Реферальный партнёр',
  implementer: 'Партнёр по внедрению',
  city_partner: 'Руководитель города',
  country_partner: 'Руководитель страны',
  marketer: 'Маркетолог / SMM / Таргетолог',
  grants_specialist: 'Специалист по грантам',
  finance: 'Финансист / Бухгалтер',
  contractor: 'Подрядчик'
};

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: SystemRole;
  secondaryRoles?: SystemRole[];
  countryId: string;
  cityId: string;
  active: boolean;
  referralCode?: string;
  phone?: string;
  createdAt: string;
  lastLoginAt?: string;
  trainingPassed?: boolean;
  trainingScore?: number; // out of 8
  weeklyCapacityHours: number;
  isDemo?: boolean;
}

export interface UserInvite {
  id: string;
  code: string;
  email: string;
  fullName: string;
  role: SystemRole;
  countryId: string;
  cityId: string;
  createdBy: string;
  createdAt: string;
  expiresAt: string;
  usedAt?: string;
  usedByUserId?: string;
}

export interface ActiveSessionInfo {
  id: string;
  userId: string;
  userName: string;
  role: SystemRole;
  createdAt: string;
  expiresAt: string;
  userAgent: string;
  isCurrent?: boolean;
}

// Product Feature Readiness (Section 2.5)
export type FeatureReadinessStatus =
  | 'verified'
  | 'limited'
  | 'config_specific'
  | 'demo_only'
  | 'needs_check'
  | 'in_development'
  | 'planned';

export interface ProductFeature {
  id: string;
  group: 'AI-администратор' | 'AI-продавец' | 'Интернет-витрина' | 'CRM' | 'Дополнительно';
  name: string;
  description: string;
  status: FeatureReadinessStatus;
  allowedToSell: boolean;
  limitationNote?: string;
  lastCheckedAt: string;
  checkedBy?: string;
}

// Founder Decisions Inbox (Section 9)
export type DecisionStatus = 'pending' | 'approved' | 'delegated' | 'clarify' | 'modified' | 'deferred' | 'rejected';

export interface ExecutiveDecision {
  id: string;
  title: string;
  summary: string;
  reason: string;
  facts: string;
  financialImpact: string;
  inactionConsequence: string;
  options: string[];
  recommendedOption: string;
  ownerName: string;
  ownerRole: SystemRole;
  dueDate: string;
  priority: 'critical' | 'high' | 'medium';
  status: DecisionStatus;
  category: 'partner' | 'pricing' | 'hiring' | 'grant' | 'marketing' | 'dispute' | 'product' | 'city';
  decisionNote?: string;
  resolvedAt?: string;
  resolvedBy?: string;
  deferredUntil?: string;
  linkedTaskId?: string;
  isDemo?: boolean;
  createdAt: string;
}

// Delegated Task Extensions (Section 11)
export type ExtendedTaskStatus =
  | 'planned'
  | 'assigned'
  | 'accepted'
  | 'in_progress'
  | 'waiting_external'
  | 'blocked'
  | 'transferred'
  | 'in_review'
  | 'done'
  | 'cancelled';

export interface DelegatedTask {
  id: string;
  title: string;
  goal: string;
  expectedResult: string;
  direction: string;
  assigneeId?: string;
  assigneeName: string;
  assigneeRole: SystemRole;
  backupAssigneeName?: string;
  managerName: string;
  priority: 'P0' | 'P1' | 'P2' | 'P3';
  dueDate: string;
  estimateMinutes: number;
  status: ExtendedTaskStatus;
  instructions: string;
  checklist: Array<{ id: string; title: string; done: boolean }>;
  acceptanceCriteria: string;
  evidenceNote?: string;
  nextCheckDate?: string; // for waiting_external auto follow-up
  delayReason?: string;
  history: Array<{ timestamp: string; actor: string; action: string }>;
  acceptedByAssignee: boolean;
  cityId?: string;
  isDemo?: boolean;
  createdAt: string;
}

// Territories & Field Sales (Sections 12-16)
export type BusinessStatus =
  | 'prospect'
  | 'assigned'
  | 'visited'
  | 'owner_talk'
  | 'demo_done'
  | 'interested'
  | 'pilot'
  | 'paid'
  | 'refused'
  | 'followup';

export interface TerritoryBusiness {
  id: string;
  code: string; // e.g. ATY-B001
  name: string;
  countryId: string;
  regionId: string;
  cityId: string;
  district: string;
  microdistrict?: string;
  niche: string;
  branchesCount: number;
  address: string;
  publicSource: string;
  verifiedAt: string;
  status: BusinessStatus;
  assignedRepId?: string;
  assignedRepName?: string;
  lastVisitAt?: string;
  nextContactDate?: string;
  refusalReason?: string;
  notes: string;
  isDemo?: boolean;
}

export interface FieldVisit {
  id: string;
  businessId: string;
  businessName: string;
  repId: string;
  repName: string;
  date: string;
  outcome:
    | 'owner_absent'
    | 'meeting_done'
    | 'interested'
    | 'demo_scheduled'
    | 'demo_done'
    | 'pilot_requested'
    | 'handoff_implementer'
    | 'refused'
    | 'return_later';
  nextStepDate?: string;
  note: string;
  refusalReason?: string;
  isDemo?: boolean;
  createdAt: string;
}

// QR Attribution & Deals (Sections 17-18)
export interface AttributionRecord {
  id: string;
  refCode: string;
  niche: string;
  ownerUserId?: string;
  ownerName: string;
  cityId: string;
  campaign: string;
  businessName?: string;
  clickedAt: string;
  confirmedLeadAt?: string;
  protectionExpiresAt?: string;
  status: 'clicked' | 'lead_confirmed' | 'protected' | 'disputed' | 'expired';
  isDemo?: boolean;
}

// Onboarding & Customer Success (Section 19 & 44)
export interface OnboardingProject {
  id: string;
  dealId?: string;
  businessCode: string;
  businessName: string;
  cityId: string;
  niche: string;
  tariffName: string;
  implementerId?: string;
  implementerName: string;
  status: 'preparing' | 'in_setup' | 'testing' | 'pilot' | 'live' | 'paused';
  steps: Array<{ id: number; title: string; done: boolean }>;
  pilotStartedAt?: string;
  firstUsefulResultAt?: string;
  firstUsefulResultType?: string; // e.g. 'Первая подтверждённая запись'
  day1Checked: boolean;
  day3Checked: boolean;
  day7Checked: boolean;
  renewalDate?: string;
  healthStatus: 'healthy' | 'at_risk' | 'no_result_48h' | 'churned';
  setupFeePaidKZT: number;
  acceptedByClient: boolean;
  isDemo?: boolean;
  createdAt: string;
}

// Commissions & Payouts Ledger (Sections 20-23)
export interface CommissionPlanConfig {
  version: string;
  updatedAt: string;
  approvedByFounder: boolean;
  paymentFeePercent: number; // default 2%
  salesRepPercent: number; // default 20%
  salesRepMonths: number; // default 12
  cityPartnerSoloPercent: number; // default 5%
  cityPartnerWithCountryPercent: number; // default 3%
  countryPartnerPercent: number; // default 2%
  maxNetworkPercent: number; // default 25%
  referralPercent: number; // default 15%
  referralMonths: number; // default 3
  implementerSetupPercent: number; // default 60%
  protectionDays: number; // default 30
  holdDays: number; // default 14
  directCostPerClientKZT: number; // default 11900 (editable assumption)
}

export type PaymentStatus = 'pending' | 'confirmed' | 'partially_refunded' | 'refunded';

export interface SubscriptionPayment {
  id: string;
  externalPaymentId?: string; // idempotency key
  businessCode: string;
  businessName: string;
  cityId: string;
  countryId: string;
  tariffName: string;
  billingMonth: number; // e.g. 1..12
  grossAmountKZT: number;
  pilotOffsetKZT: number; // e.g. 5000 deducted from 1st month
  refundedAmountKZT: number;
  paymentFeeKZT: number;
  commissionBaseKZT: number;
  setupFeeKZT: number;
  scheme: 'sales_only' | 'sales_city' | 'sales_city_country' | 'referral';
  salesRepId?: string;
  salesRepName?: string;
  cityPartnerId?: string;
  cityPartnerName?: string;
  countryPartnerId?: string;
  countryPartnerName?: string;
  referralPartnerId?: string;
  referralPartnerName?: string;
  implementerId?: string;
  implementerName?: string;
  status: PaymentStatus;
  paidAt: string;
  availableAt: string;
  verifiedBy?: string;
  planVersion: string;
  isDemo?: boolean;
}

export type CommissionEntryStatus =
  | 'awaiting_payment'
  | 'awaiting_conditions'
  | 'accrued'
  | 'in_review'
  | 'approved'
  | 'payable'
  | 'paid'
  | 'adjustment'
  | 'disputed';

export interface CommissionEntry {
  id: string;
  paymentId: string;
  businessCode: string;
  businessName: string;
  tariffName: string;
  billingPeriodLabel: string; // e.g. "2 из 12"
  recipientId: string;
  recipientName: string;
  recipientRole: 'sales_rep' | 'city_partner' | 'country_partner' | 'referral_partner' | 'implementer';
  grossAmountKZT: number;
  feeKZT: number;
  baseKZT: number;
  ratePercent: number;
  amountKZT: number; // integer, floored, negative for refund adjustment
  status: CommissionEntryStatus;
  availableAt: string;
  planVersion: string;
  note?: string;
  approvedBy?: string;
  paidAt?: string;
  disputeReason?: string;
  isAdjustment?: boolean;
  isDemo?: boolean;
  createdAt: string;
}

export interface CommissionDispute {
  id: string;
  entryId?: string;
  businessName: string;
  createdBy: string;
  reason: string;
  status: 'open' | 'resolved' | 'rejected';
  resolution?: string;
  createdAt: string;
}

// Public Partner Applications & Academy (Sections 24-27)
export type PartnerFormat = 'referral' | 'sales_rep' | 'implementer' | 'city_partner' | 'country_partner';

export interface PartnerApplication {
  id: string;
  fullName: string;
  city: string;
  country: string;
  format: PartnerFormat;
  languages: string;
  salesExperience: string;
  niches: string;
  hasTeam: boolean;
  canMeetOffline: boolean;
  weeklyHours: string;
  approxContacts: string;
  contactMethod: string;
  consentGiven: boolean;
  status:
    | 'found'
    | 'needs_check'
    | 'interested'
    | 'call_scheduled'
    | 'meeting_done'
    | 'offered'
    | 'terms_agreed'
    | 'training_started'
    | 'training_passed'
    | 'trial_demo'
    | 'approved'
    | 'paused'
    | 'terminated';
  assigneeName: string;
  notes: string;
  source: string;
  createdAt: string;
  isDemo?: boolean;
}

export interface AcademyProgress {
  userId: string;
  completedLessonIds: string[];
  quizScores: Record<string, number>;
  rubricScores: {
    audienceUnderstanding: number; // 0-2
    demoAccuracy: number; // 0-2
    objectionHandling: number; // 0-2
    nextStepClosing: number; // 0-2
  };
  soloDemosDone: number;
  approvedForWork: boolean;
  approvedBy?: string;
  updatedAt: string;
}

// Hiring & Resource Capacity (Section 28)
export interface HiringCandidate {
  id: string;
  fullName: string;
  roleTitle: string;
  city: string;
  stage:
    | 'need_defined'
    | 'budget_approved'
    | 'vacancy_ready'
    | 'responses'
    | 'interview'
    | 'test_task'
    | 'terms_agreed'
    | 'onboarding'
    | 'active'
    | 'day7_check'
    | 'day14_check'
    | 'day30_check'
    | 'rejected';
  channel: string;
  contact: string;
  notes: string;
  isDemo?: boolean;
  createdAt: string;
}

// City & Country Scaling (Sections 29-30)
export interface CityLaunchRecord {
  id: string;
  name: string;
  countryId: string;
  region: string;
  timezone: string;
  currency: string;
  languages: string;
  priorityNiches: string[];
  verifiedBusinessesCount: number;
  activeRepsCount: number;
  activeImplementersCount: number;
  cityPartnerName?: string;
  paidSubscriptionsCount: number;
  renewalsDueCount: number;
  renewalsPaidCount: number;
  soloLaunchesCount: number;
  status: 'research' | 'candidate_search' | 'pilot' | 'active' | 'profitable' | 'paused';
  budgetKZT: number;
  revenueKZT: number;
  expensesKZT: number;
  stepsCompleted: boolean[]; // 15 steps
  sourceUrl?: string;
  scores: {
    businessAccess: number; // 1-5
    strongPartner: number; // 1-5
    agreedDemos: number; // 1-5
    localImplementer: number; // 1-5
    launchCost: number; // 1-5 (5 = low cost)
    founderTime: number; // 1-5 (5 = low time)
  };
  notes: string;
}

export interface CountryResearchRecord {
  id: string;
  name: string;
  priorityCity: string;
  languages: string;
  currency: string;
  messengers: string;
  payments: string;
  dataResidencyNote: string;
  status: 'research' | 'interviews' | 'pilot_city' | 'active' | 'deferred';
  interviewsDone: number;
  interviewsGoal: number;
  demoTestsDone: number;
  officialSourceUrl: string;
  officialSourceLabel: string;
  localizationCostNote: string;
  notes: string;
}

// Startup Opportunities (Sections 31-36)
export type OpportunitySupportType =
  | 'grant'
  | 'prize'
  | 'credit_subsidy'
  | 'loan'
  | 'equity_investment'
  | 'dev_funding'
  | 'paid_pilot'
  | 'cloud_credits'
  | 'training'
  | 'mentorship'
  | 'client_access';

export type OpportunityMatchStatus =
  | 'match'
  | 'likely_match'
  | 'needs_info'
  | 'not_match'
  | 'expired'
  | 'closed_temp'
  | 'next_batch';

export type OpportunityStage =
  | 'found'
  | 'needs_check'
  | 'verified'
  | 'suitable'
  | 'decision_needed'
  | 'participating'
  | 'preparing'
  | 'documents'
  | 'approval'
  | 'submitted'
  | 'waiting_result'
  | 'interview'
  | 'final'
  | 'won'
  | 'rejected'
  | 'funded'
  | 'reporting'
  | 'done'
  | 'next_batch';

export interface CompanyProfile6AI {
  legalName: string;
  country: string;
  city: string;
  legalForm: string;
  oked: string;
  registrationDate: string;
  teamSize: string;
  productStage: string;
  hasMvp: boolean;
  confirmedSalesCount: number;
  confirmedPilotsCount: number;
  targetMarket: string;
  technologies: string;
  ipRightsStatus: string;
  pastAccelerators: string;
  canCofinance: boolean;
  acceptsCredit: boolean;
  acceptsEquityInvestor: boolean;
  canTravel: boolean;
  languages: string;
}

export interface OpportunitySource {
  id: string;
  name: string;
  url: string;
  region: 'KZ' | 'Central Asia' | 'Global';
  category: string;
  checkMethod: 'http_public' | 'manual_only';
  enabled: boolean;
  lastCheckedAt?: string;
  lastSuccessAt?: string;
  lastStatus: 'never' | 'ok_no_new' | 'ok_updated' | 'error' | 'manual_required';
  lastError?: string;
  note: string;
}

export interface StartupOpportunity {
  id: string;
  title: string;
  organizer: string;
  type: OpportunitySupportType;
  country: string;
  region: string;
  officialUrl: string;
  publishedAt?: string;
  lastCheckedAt: string;
  deadline?: string;
  timezone: string;
  supportAmountLabel: string;
  currency?: string;
  requirements: string;
  documentsNeeded: string;
  restrictions: string;
  costToJoin: string;
  cofinancing: string;
  matchStatus: OpportunityMatchStatus;
  matchReason: string;
  stage: OpportunityStage;
  priority: 'high' | 'medium' | 'low';
  ownerName: string;
  nextStep: string;
  submissionRef?: string;
  sourceId?: string;
  notes: string;
}

export interface OpportunityMonitorLog {
  id: string;
  sourceId: string;
  sourceName: string;
  checkedAt: string;
  status: 'ok_no_new' | 'ok_found' | 'error' | 'manual_required';
  newCount: number;
  updatedCount: number;
  duplicatesSkipped: number;
  message: string;
}

// Marketing, Content & Automations (Sections 38, 43, 52, 53)
export interface AdCampaign {
  id: string;
  channel: 'Instagram Ads' | 'Facebook Ads' | 'TikTok Ads' | 'Google Ads' | 'YouTube Ads';
  name: string;
  niche: string;
  city: string;
  hypothesis: string;
  offerText: string;
  budgetLimitKZT: number;
  spentKZT: number;
  impressions: number;
  clicks: number;
  leads: number;
  qualified: number;
  demos: number;
  pilots: number;
  paidClients: number;
  revenueKZT: number;
  status: 'draft' | 'approval' | 'active' | 'paused' | 'stopped';
  sourceLabel: string; // e.g. 'Ручной импорт из Ads Manager'
  startDate: string;
  endDate?: string;
  ownerName: string;
  isDemo?: boolean;
}

export interface ContentItem {
  id: string;
  title: string;
  platform: 'Instagram' | 'TikTok' | 'YouTube' | 'Telegram' | 'Threads' | 'LinkedIn' | 'Site/SEO' | 'СМИ';
  type: 'Reels' | 'Stories' | 'Карусель' | 'Пост' | 'Демо' | 'Кейс' | 'SEO-статья' | 'Пресс-релиз' | 'Анонс';
  language: 'RU' | 'KZ' | 'RU+KZ';
  niche: string;
  city: string;
  cta: string;
  scriptOrCopy: string;
  status: 'idea' | 'draft' | 'prep' | 'review' | 'approved' | 'scheduled' | 'published';
  dueDate: string;
  ownerName: string;
  isDemo?: boolean;
}

export interface AutomationRule {
  id: string;
  number: number;
  name: string;
  description: string;
  trigger: string;
  action: string;
  requiresApproval: boolean;
  enabled: boolean;
  lastRunAt?: string;
  runCount: number;
  lastResult?: string;
  isServerActive: boolean; // honest indicator
}

export interface IntegrationItem {
  id: string;
  name: string;
  category: string;
  status: 'not_connected' | 'needs_setup' | 'connected' | 'testing' | 'working' | 'error' | 'limited' | 'disabled';
  priority: 'P0' | 'P1' | 'P2' | 'P3';
  costNote: string;
  setupInstruction: string;
  contractEvents?: string[];
  lastSyncAt?: string;
  processedCount: number;
  lastError?: string;
  ownerName: string;
}

// Product Feedback (Section 46)
export interface ProductFeedbackItem {
  id: string;
  type: 'bug' | 'missing_feature' | 'onboarding_issue' | 'ux' | 'integration' | 'refusal_reason' | 'churn_reason' | 'localization' | 'enterprise';
  title: string;
  description: string;
  niche: string;
  city: string;
  repeatCount: number;
  commercialImpact: 'high' | 'medium' | 'low';
  status: 'new' | 'triage' | 'planned' | 'in_progress' | 'done' | 'declined';
  reportedBy: string;
  createdAt: string;
}

// Notifications & Audit
export interface SystemNotification {
  id: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical' | 'success';
  targetRole?: SystemRole;
  targetUserId?: string;
  read: boolean;
  createdAt: string;
  linkTab?: string;
}

export interface ServerAuditLog {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  action: string;
  details: string;
}

// Full Server Snapshot DTO
export interface Growth4DataBundle {
  users: AuthUser[];
  invites: UserInvite[];
  productFeatures: ProductFeature[];
  decisions: ExecutiveDecision[];
  delegatedTasks: DelegatedTask[];
  businesses: TerritoryBusiness[];
  visits: FieldVisit[];
  attributions: AttributionRecord[];
  onboardingProjects: OnboardingProject[];
  commissionPlan: CommissionPlanConfig;
  payments: SubscriptionPayment[];
  commissionEntries: CommissionEntry[];
  disputes: CommissionDispute[];
  partnerApplications: PartnerApplication[];
  academyProgress: Record<string, AcademyProgress>;
  candidates: HiringCandidate[];
  cities: CityLaunchRecord[];
  countries: CountryResearchRecord[];
  companyProfile: CompanyProfile6AI;
  opportunitySources: OpportunitySource[];
  opportunities: StartupOpportunity[];
  opportunityLogs: OpportunityMonitorLog[];
  adCampaigns: AdCampaign[];
  contentItems: ContentItem[];
  automations: AutomationRule[];
  integrations: IntegrationItem[];
  productFeedback: ProductFeedbackItem[];
  notifications: SystemNotification[];
  auditLogs: ServerAuditLog[];
  // Synced legacy entities so multi-user shares tasks/CRM/events/playbooks/expenses
  legacyTasks?: any[];
  legacyDeals?: any[];
  legacyEvents?: any[];
  legacyPartners?: any[];
  legacyAgents?: any[];
  legacyExpenses?: any[];
  legacyPlaybooks?: any[];
  legacyLegalTemplates?: any[];
  legacyRisks?: any[];
}
