/**
 * Growth OS 6.0 — Types for Promotion Machine, Process Passports,
 * Org Structure, Marketing Partners, Practicum/Organizations/Club,
 * Corporate Sales, 30-day Launch Plan, and Handoff Chains.
 */

export type ChannelStatus =
  | 'not_started'
  | 'preparing'
  | 'needs_owner'
  | 'finding_partner'
  | 'needs_staff'
  | 'testing'
  | 'working'
  | 'automated'
  | 'attention'
  | 'paused'
  | 'scaling_ready';

export const CHANNEL_STATUS_LABELS: Record<ChannelStatus, string> = {
  not_started: 'Не запущено',
  preparing: 'Идёт подготовка',
  needs_owner: 'Нет ответственного',
  finding_partner: 'Ищем партнёра',
  needs_staff: 'Нужен сотрудник',
  testing: 'Проводим тест',
  working: 'Работает',
  automated: 'Работает автоматически',
  attention: 'Требует внимания',
  paused: 'Приостановлено',
  scaling_ready: 'Готово к масштабированию',
};

export interface ProcessPassport {
  benefit: string;
  triggerEvent: string;
  inputsRequired: string;
  ownerName: string; // "" => shows red "Нет ответственного"
  executorName: string;
  backupName: string;
  reviewerName: string;
  actions: string[];
  expectedOutput: string;
  handoffTo: string;
  nextProcess: string;
  slaLabel: string;
  budgetLabel: string;
  kpis: string[];
  tools: string;
  automatedPart: string;
  requiresApproval: string;
  ifStalled: string;
  instructionsHint: string;
}

export interface PromotionChannel {
  id: string;
  number: number;
  name: string;
  group: 'sales' | 'partners' | 'digital' | 'events' | 'ecosystem' | 'retention';
  shortDesc: string;
  status: ChannelStatus;
  monthlyGoal: number;
  actualCount: number;
  leads: number;
  demos: number;
  payments: number;
  revenueKZT: number;
  spendKZT: number;
  nextAction: string;
  issueNote?: string;
  illustrationKey:
    | 'route'
    | 'chat'
    | 'income'
    | 'globe'
    | 'grants'
    | 'team'
    | 'marketing'
    | 'academy'
    | 'automation'
    | 'legal'
    | 'roadmap'
    | 'ai'
    | 'done';
  passport: ProcessPassport;
}

export interface OrgRoleCard {
  id: string;
  title: string;
  group: 'management' | 'sales' | 'marketing' | 'delivery' | 'expansion' | 'support';
  assignedTo: string; // "" = vacant
  purpose: string;
  accountability: string;
  dailyDuties: string[];
  weeklyDuties: string[];
  monthlyDuties: string[];
  receivesFrom: string;
  handsOffTo: string;
  reportsTo: string;
  availableHoursWeek: number;
  busyHoursWeek: number;
  compensationModel: string;
  kpiCheck: string;
}

export type PartnerFunnelStage =
  | 'found'
  | 'profile_checked'
  | 'offer_ready'
  | 'contacted'
  | 'replied'
  | 'meeting_scheduled'
  | 'meeting_done'
  | 'terms_discussion'
  | 'agreed'
  | 'trained'
  | 'first_referral'
  | 'first_paid'
  | 'active'
  | 'inactive';

export const PARTNER_FUNNEL_LABELS: Record<PartnerFunnelStage, string> = {
  found: 'Найден партнёр',
  profile_checked: 'Проверен профиль',
  offer_ready: 'Готово предложение',
  contacted: 'Установлен контакт',
  replied: 'Получен ответ',
  meeting_scheduled: 'Назначена встреча',
  meeting_done: 'Проведена встреча',
  terms_discussion: 'Обсуждаются условия',
  agreed: 'Согласовано сотрудничество',
  trained: 'Пройдено обучение',
  first_referral: 'Первая рекомендация',
  first_paid: 'Первый платящий клиент',
  active: 'Активный партнёр',
  inactive: 'Неактивный партнёр',
};

export interface MarketingPartnerRecord {
  id: string;
  name: string;
  category: string;
  city: string;
  contact: string;
  format: string;
  ownerName: string;
  stage: PartnerFunnelStage;
  nextActionDate: string;
  nextActionNote: string;
  referralsCount: number;
  paidClientsCount: number;
  createdAt: string;
}

export interface OrganizationRecord {
  id: string;
  name: string;
  category: string;
  city: string;
  website: string;
  audienceType: string;
  publicContact: string;
  contactCheckedAt: string;
  offerProposal: string;
  goalFromOrg: string;
  ownerName: string;
  status: 'not_contacted' | 'draft_ready' | 'contacted' | 'in_discussion' | 'event_planned' | 'confirmed_partner' | 'paused';
  nextContactDate: string;
  notes: string;
}

export interface PracticumEventRecord {
  id: string;
  title: string;
  format: string;
  topic: string;
  city: string;
  date: string;
  organizationName: string;
  ownerName: string;
  speakerName: string;
  targetParticipants: number;
  registeredCount: number;
  attendedCount: number;
  interestedCount: number;
  demosBooked: number;
  pilotsCount: number;
  paidCount: number;
  costKZT: number;
  revenueKZT: number;
  stage: 'prep' | 'promo' | 'registration' | 'live' | 'followup' | 'handoff' | 'done';
  createdAt: string;
}

export interface ClubMemberRecord {
  id: string;
  fullName: string;
  businessName: string;
  niche: string;
  city: string;
  contact: string;
  interests: string;
  consentGiven: boolean;
  interestedIn6AI: boolean;
  interestedInPartnership: boolean;
  joinedAt: string;
}

export interface CorporateAccountRecord {
  id: string;
  companyName: string;
  segment: string;
  city: string;
  contactPerson: string;
  ownerName: string;
  potentialBranches: number;
  connectedBranches: number;
  stage: 'search' | 'decision_maker' | 'intro' | 'discovery' | 'presentation' | 'offer' | 'pilot_one' | 'eval' | 'terms' | 'rollout' | 'support' | 'renewal';
  nextStep: string;
  createdAt: string;
}

export interface HandoffEventRecord {
  id: string;
  dedupKey: string;
  title: string;
  fromPerson: string;
  toPerson: string;
  payloadSummary: string;
  dueDate: string;
  expectedResult: string;
  accepted: boolean;
  completed: boolean;
  resultNote?: string;
  stalledReason?: string;
  createdAt: string;
}

export interface LaunchPlanItem {
  id: string;
  week: 1 | 2 | 3 | 4;
  title: string;
  ownerName: string;
  done: boolean;
}

export interface GrowthGoalItem {
  id: string;
  targetClients: number;
  label: string;
  actionHint: string;
}

export interface ContentFactoryItem {
  id: string;
  sourceIdea: string;
  format: 'Reels' | 'Stories' | 'Пост' | 'Кейс' | 'Статья' | 'Презентация' | 'Рассылка' | 'Урок';
  title: string;
  stage: 'idea' | 'script' | 'assigned' | 'shooting' | 'editing' | 'review' | 'approved' | 'published' | 'analysis' | 'reused';
  ownerName: string;
  dueDate: string;
  briefNote: string;
}

export interface Growth6State {
  channels: PromotionChannel[];
  orgRoles: OrgRoleCard[];
  marketingPartners: MarketingPartnerRecord[];
  organizations: OrganizationRecord[];
  practicumEvents: PracticumEventRecord[];
  clubMembers: ClubMemberRecord[];
  corporateAccounts: CorporateAccountRecord[];
  handoffs: HandoffEventRecord[];
  launchPlan30: LaunchPlanItem[];
  launchTargets30: {
    marketingPartnersFound: number;
    meaningfulTalks: number;
    testPartners: number;
    studiedBusinesses: number;
    contactsMade: number;
    demosDone: number;
    pilotsStarted: number;
    eventsHeld: number;
  };
  growthGoals: GrowthGoalItem[];
  contentFactory: ContentFactoryItem[];
  founderWeeklyHoursLogged: number;
  opsWeeklyHoursLogged: number;
}
