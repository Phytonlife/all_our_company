/**
 * Client-side fallback store for Growth OS 4.0 when hosted as a static build
 * (e.g. Vercel without server.ts). Activates automatically only when the
 * backend /api/* returns 404 or is unreachable.
 *
 * Uses the exact same initial configuration and integer-KZT finance math
 * without inventing fake clients, payments, or reviews.
 */

import type {
  AuthUser,
  Growth4DataBundle,
  CommissionEntry,
  SubscriptionPayment,
  ExecutiveDecision,
  DelegatedTask,
  TerritoryBusiness,
  FieldVisit,
  OnboardingProject,
  PartnerApplication,
  AcademyProgress,
  HiringCandidate,
  CityLaunchRecord,
  StartupOpportunity,
  AdCampaign,
  ContentItem,
  ProductFeedbackItem,
  SystemNotification,
  UserInvite,
} from '../types/growth4';
import {
  DEFAULT_COMMISSION_PLAN,
  INITIAL_COMPANY_PROFILE,
  INITIAL_PRODUCT_FEATURES,
  INITIAL_OPPORTUNITY_SOURCES,
  INITIAL_OPPORTUNITIES,
  INITIAL_CITIES,
  INITIAL_COUNTRIES,
  INITIAL_AUTOMATIONS,
  INITIAL_INTEGRATIONS,
} from '../data/growth4Seed';
import {
  calculateUnitEconomics,
  buildCommissionEntriesForPayment,
  floorKzt,
} from '../utils/financeEngine';

const LOCAL_DB_KEY = 'growth_os_4_local_db_v1';

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function addDaysIso(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString();
}

function getDefaultUsers(): AuthUser[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'usr-founder-local',
      email: 'founder@growth-os.local',
      fullName: 'Основатель (Founder)',
      role: 'founder',
      countryId: 'KZ',
      cityId: 'atyrau',
      active: true,
      referralCode: 'FOUNDER',
      createdAt: now,
      lastLoginAt: now,
      trainingPassed: true,
      trainingScore: 8,
      weeklyCapacityHours: 40,
    },
    {
      id: 'usr-operations-local',
      email: 'operations@growth-os.local',
      fullName: 'Операционный директор (Супруга)',
      role: 'operations',
      countryId: 'KZ',
      cityId: 'atyrau',
      active: true,
      referralCode: 'OPS',
      createdAt: now,
      lastLoginAt: now,
      trainingPassed: true,
      trainingScore: 8,
      weeklyCapacityHours: 30,
    },
  ];
}

function createInitialBundle(): Growth4DataBundle {
  return {
    users: getDefaultUsers(),
    invites: [],
    productFeatures: structuredClone(INITIAL_PRODUCT_FEATURES),
    decisions: [],
    delegatedTasks: [],
    businesses: [],
    visits: [],
    attributions: [],
    onboardingProjects: [],
    commissionPlan: structuredClone(DEFAULT_COMMISSION_PLAN),
    payments: [],
    commissionEntries: [],
    disputes: [],
    partnerApplications: [],
    academyProgress: {},
    candidates: [],
    cities: structuredClone(INITIAL_CITIES),
    countries: structuredClone(INITIAL_COUNTRIES),
    companyProfile: structuredClone(INITIAL_COMPANY_PROFILE),
    opportunitySources: structuredClone(INITIAL_OPPORTUNITY_SOURCES),
    opportunities: structuredClone(INITIAL_OPPORTUNITIES),
    opportunityLogs: [],
    adCampaigns: [],
    contentItems: [],
    automations: structuredClone(INITIAL_AUTOMATIONS),
    integrations: structuredClone(INITIAL_INTEGRATIONS),
    productFeedback: [],
    notifications: [],
    auditLogs: [],
  };
}

let cachedDb: Growth4DataBundle | null = null;
let currentRole: 'founder' | 'operations' = 'founder';

function loadDb(): Growth4DataBundle {
  if (cachedDb) return cachedDb;
  try {
    const raw = window.localStorage.getItem(LOCAL_DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Growth4DataBundle>;
      const defaults = createInitialBundle();
      cachedDb = {
        ...defaults,
        ...parsed,
        users: Array.isArray(parsed.users) && parsed.users.length > 0 ? parsed.users : defaults.users,
        productFeatures:
          Array.isArray(parsed.productFeatures) && parsed.productFeatures.length > 0
            ? parsed.productFeatures
            : defaults.productFeatures,
        cities: Array.isArray(parsed.cities) && parsed.cities.length > 0 ? parsed.cities : defaults.cities,
        countries:
          Array.isArray(parsed.countries) && parsed.countries.length > 0 ? parsed.countries : defaults.countries,
        opportunitySources:
          Array.isArray(parsed.opportunitySources) && parsed.opportunitySources.length > 0
            ? parsed.opportunitySources
            : defaults.opportunitySources,
        opportunities:
          Array.isArray(parsed.opportunities) && parsed.opportunities.length > 0
            ? parsed.opportunities
            : defaults.opportunities,
        automations:
          Array.isArray(parsed.automations) && parsed.automations.length > 0
            ? parsed.automations
            : defaults.automations,
        integrations:
          Array.isArray(parsed.integrations) && parsed.integrations.length > 0
            ? parsed.integrations
            : defaults.integrations,
        commissionPlan: parsed.commissionPlan
          ? { ...defaults.commissionPlan, ...parsed.commissionPlan }
          : defaults.commissionPlan,
        companyProfile: parsed.companyProfile
          ? { ...defaults.companyProfile, ...parsed.companyProfile }
          : defaults.companyProfile,
      };
      return cachedDb;
    }
  } catch {
    // Corrupted localStorage — fall back cleanly
  }
  cachedDb = createInitialBundle();
  saveDb(cachedDb);
  return cachedDb;
}

function saveDb(db: Growth4DataBundle): void {
  cachedDb = db;
  try {
    window.localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors
  }
}

function getActiveUser(db: Growth4DataBundle): AuthUser {
  const existing = db.users.find(u => u.role === currentRole);
  if (existing) return existing;
  const fallback = getDefaultUsers().find(u => u.role === currentRole)!;
  db.users.push(fallback);
  saveDb(db);
  return fallback;
}

function pushNotification(
  db: Growth4DataBundle,
  title: string,
  message: string,
  severity: SystemNotification['severity'] = 'info',
  linkTab?: string
) {
  db.notifications.unshift({
    id: uid('notif'),
    title,
    message,
    severity,
    read: false,
    createdAt: new Date().toISOString(),
    linkTab,
  });
  if (db.notifications.length > 100) {
    db.notifications = db.notifications.slice(0, 100);
  }
}

export function handleLocalRequest<T = any>(path: string, options: RequestInit = {}): T {
  const method = (options.method || 'GET').toUpperCase();
  const body: any = options.body && typeof options.body === 'string' ? JSON.parse(options.body) : {};
  const url = path.split('?')[0];
  const db = loadDb();
  const user = getActiveUser(db);
  const now = new Date().toISOString();
  const today = now.slice(0, 10);

  // ---- Public ----
  if (url === '/api/public/commission-preview' && method === 'GET') {
    return {
      plan: {
        salesRepPercent: db.commissionPlan.salesRepPercent,
        salesRepMonths: db.commissionPlan.salesRepMonths,
        cityPartnerSoloPercent: db.commissionPlan.cityPartnerSoloPercent,
        cityPartnerWithCountryPercent: db.commissionPlan.cityPartnerWithCountryPercent,
        countryPartnerPercent: db.commissionPlan.countryPartnerPercent,
        referralPercent: db.commissionPlan.referralPercent,
        referralMonths: db.commissionPlan.referralMonths,
        implementerSetupPercent: db.commissionPlan.implementerSetupPercent,
      },
    } as T;
  }
  if (url === '/api/public/partner-apply' && method === 'POST') {
    const appItem: PartnerApplication = {
      id: uid('papp'),
      fullName: String(body.fullName || '').trim() || 'Кандидат',
      city: String(body.city || '').trim() || 'Атырау',
      country: String(body.country || 'Казахстан').trim(),
      format: body.format || 'sales_rep',
      languages: String(body.languages || 'Русский'),
      salesExperience: String(body.salesExperience || ''),
      niches: String(body.niches || ''),
      hasTeam: Boolean(body.hasTeam),
      canMeetOffline: Boolean(body.canMeetOffline),
      weeklyHours: String(body.weeklyHours || '10'),
      approxContacts: String(body.approxContacts || ''),
      contactMethod: String(body.contactMethod || body.contact || '').trim(),
      consentGiven: Boolean(body.consentGiven),
      status: 'found',
      assigneeName: user.fullName,
      notes: String(body.notes || body.comment || ''),
      source: 'public_partners_local',
      createdAt: now,
    };
    db.partnerApplications.unshift(appItem);
    pushNotification(db, 'Новая заявка партнёра', `${appItem.fullName} (${appItem.city})`, 'info', 'partners-academy');
    saveDb(db);
    return { ok: true, applicationId: appItem.id, message: 'Заявка сохранена локально в этом браузере.' } as T;
  }
  if (url === '/api/public/track-ref' && method === 'POST') {
    return { ok: true, tracked: false } as T;
  }
  if (url === '/api/public/demo-lead' && method === 'POST') {
    return { ok: true, message: 'Заявка принята локально (для отправки на сервер подключите backend).' } as T;
  }

  // ---- Auth ----
  if (url === '/api/auth/auto-enter' && method === 'POST') {
    currentRole = body.role === 'operations' ? 'operations' : 'founder';
    const active = getActiveUser(db);
    active.lastLoginAt = now;
    saveDb(db);
    return { token: 'local-browser-session', user: active } as T;
  }
  if (url === '/api/auth/status' && method === 'GET') {
    return { needsSetup: false, hasEnvPasscode: false, authenticated: true, user } as T;
  }
  if (url === '/api/auth/logout' && method === 'POST') {
    return { ok: true } as T;
  }
  if (url === '/api/auth/sessions' && method === 'GET') {
    return {
      sessions: [
        {
          id: 'local-session',
          userId: user.id,
          userName: user.fullName,
          role: user.role,
          createdAt: now,
          expiresAt: addDaysIso(30),
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Browser',
          isCurrent: true,
        },
      ],
    } as T;
  }
  if (url.startsWith('/api/auth/sessions/') && method === 'DELETE') {
    return { ok: true } as T;
  }

  // ---- State & Legacy Sync ----
  if (url === '/api/state' && method === 'GET') {
    return { user, data: db } as T;
  }
  if (url === '/api/legacy/sync' && method === 'POST') {
    db.legacyTasks = Array.isArray(body.tasks) ? body.tasks : db.legacyTasks;
    db.legacyDeals = Array.isArray(body.deals) ? body.deals : db.legacyDeals;
    db.legacyEvents = Array.isArray(body.events) ? body.events : db.legacyEvents;
    db.legacyPartners = Array.isArray(body.partners) ? body.partners : db.legacyPartners;
    db.legacyAgents = Array.isArray(body.agents) ? body.agents : db.legacyAgents;
    db.legacyExpenses = Array.isArray(body.expenses) ? body.expenses : db.legacyExpenses;
    db.legacyPlaybooks = Array.isArray(body.playbooks) ? body.playbooks : db.legacyPlaybooks;
    db.legacyLegalTemplates = Array.isArray(body.legalTemplates) ? body.legalTemplates : db.legacyLegalTemplates;
    db.legacyRisks = Array.isArray(body.risks) ? body.risks : db.legacyRisks;
    saveDb(db);
    return {
      ok: true,
      added: {
        tasks: (db.legacyTasks || []).length,
        deals: (db.legacyDeals || []).length,
        events: (db.legacyEvents || []).length,
        partners: (db.legacyPartners || []).length,
      },
      data: db,
    } as T;
  }

  // ---- Users & Invites ----
  if (url === '/api/users/invite' && method === 'POST') {
    const invite: UserInvite = {
      id: uid('inv'),
      code: Math.random().toString(36).slice(2, 8).toUpperCase(),
      email: String(body.email || ''),
      fullName: String(body.fullName || ''),
      role: body.role || 'sales_rep',
      countryId: body.countryId || 'KZ',
      cityId: body.cityId || 'atyrau',
      createdBy: user.fullName,
      createdAt: now,
      expiresAt: addDaysIso(14),
    };
    db.invites.unshift(invite);
    saveDb(db);
    return { invite } as T;
  }
  if (url.startsWith('/api/users/') && method === 'PATCH') {
    const id = decodeURIComponent(url.slice('/api/users/'.length));
    const target = db.users.find(u => u.id === id);
    if (target) {
      Object.assign(target, body);
      saveDb(db);
      return { user: target } as T;
    }
    throw new Error('Пользователь не найден.');
  }

  // ---- Product Readiness ----
  if (url.startsWith('/api/product-features/') && method === 'PATCH') {
    const id = decodeURIComponent(url.slice('/api/product-features/'.length));
    const feat = db.productFeatures.find(f => f.id === id);
    if (feat) {
      Object.assign(feat, body, { lastCheckedAt: today, checkedBy: user.fullName });
      saveDb(db);
      return { feature: feat } as T;
    }
    throw new Error('Функция не найдена.');
  }

  // ---- Decisions ----
  if (url === '/api/decisions' && method === 'POST') {
    const dec: ExecutiveDecision = {
      id: uid('dec'),
      title: String(body.title || 'Новое решение'),
      summary: String(body.summary || ''),
      reason: String(body.reason || ''),
      facts: String(body.facts || ''),
      financialImpact: String(body.financialImpact || ''),
      inactionConsequence: String(body.inactionConsequence || ''),
      options: Array.isArray(body.options) ? body.options : ['Одобрить', 'Отклонить'],
      recommendedOption: String(body.recommendedOption || 'Одобрить'),
      ownerName: body.ownerName || user.fullName,
      ownerRole: body.ownerRole || user.role,
      dueDate: body.dueDate || today,
      priority: body.priority || 'medium',
      status: 'pending',
      category: body.category || 'product',
      createdAt: now,
    };
    db.decisions.unshift(dec);
    saveDb(db);
    return { decision: dec } as T;
  }
  if (url.startsWith('/api/decisions/') && method === 'PATCH') {
    const id = decodeURIComponent(url.slice('/api/decisions/'.length));
    const dec = db.decisions.find(d => d.id === id);
    if (dec) {
      Object.assign(dec, body, { resolvedAt: now, resolvedBy: user.fullName });
      saveDb(db);
      return { decision: dec } as T;
    }
    throw new Error('Решение не найдено.');
  }

  // ---- Delegated Tasks ----
  if (url === '/api/delegated-tasks' && method === 'POST') {
    const task: DelegatedTask = {
      id: uid('dt'),
      title: String(body.title || 'Новая задача'),
      goal: String(body.goal || ''),
      expectedResult: String(body.expectedResult || ''),
      direction: String(body.direction || 'Операции'),
      assigneeId: body.assigneeId || user.id,
      assigneeName: body.assigneeName || user.fullName,
      assigneeRole: body.assigneeRole || user.role,
      backupAssigneeName: body.backupAssigneeName,
      managerName: body.managerName || user.fullName,
      priority: body.priority || 'P2',
      dueDate: body.dueDate || today,
      estimateMinutes: Number(body.estimateMinutes) || 60,
      status: body.status || 'assigned',
      instructions: String(body.instructions || ''),
      checklist: Array.isArray(body.checklist) ? body.checklist : [],
      acceptanceCriteria: String(body.acceptanceCriteria || ''),
      history: [{ timestamp: now, actor: user.fullName, action: 'Создана задача' }],
      acceptedByAssignee: Boolean(body.acceptedByAssignee),
      cityId: body.cityId,
      createdAt: now,
    };
    db.delegatedTasks.unshift(task);
    saveDb(db);
    return { task } as T;
  }
  if (url.startsWith('/api/delegated-tasks/') && method === 'PATCH') {
    const id = decodeURIComponent(url.slice('/api/delegated-tasks/'.length));
    const task = db.delegatedTasks.find(t => t.id === id);
    if (task) {
      Object.assign(task, body);
      saveDb(db);
      return { task } as T;
    }
    throw new Error('Поручение не найдено.');
  }

  // ---- Field Sales & Territories ----
  if (url === '/api/businesses' && method === 'POST') {
    const biz: TerritoryBusiness = {
      id: uid('biz'),
      code: body.code || `B-${String(db.businesses.length + 1).padStart(3, '0')}`,
      name: String(body.name || 'Бизнес'),
      countryId: body.countryId || 'KZ',
      regionId: body.regionId || 'atyrau',
      cityId: body.cityId || 'atyrau',
      district: String(body.district || ''),
      microdistrict: body.microdistrict,
      niche: String(body.niche || ''),
      branchesCount: Number(body.branchesCount) || 1,
      address: String(body.address || ''),
      publicSource: String(body.publicSource || 'Ручной ввод'),
      verifiedAt: today,
      status: body.status || 'prospect',
      assignedRepId: body.assignedRepId || user.id,
      assignedRepName: body.assignedRepName || user.fullName,
      notes: String(body.notes || ''),
    };
    db.businesses.unshift(biz);
    saveDb(db);
    return { business: biz } as T;
  }
  if (url === '/api/businesses/import-csv' && method === 'POST') {
    const rows = Array.isArray(body.rows) ? body.rows : [];
    const cityId = body.cityId || 'atyrau';
    let added = 0;
    let skippedDuplicates = 0;
    for (const r of rows) {
      const name = String(r.name || '').trim();
      if (!name) continue;
      const dup = db.businesses.some(b => b.cityId === cityId && b.name.toLowerCase() === name.toLowerCase());
      if (dup) {
        skippedDuplicates++;
        continue;
      }
      db.businesses.unshift({
        id: uid('biz'),
        code: `B-${String(db.businesses.length + 1).padStart(3, '0')}`,
        name,
        countryId: 'KZ',
        regionId: cityId,
        cityId,
        district: String(r.district || ''),
        niche: String(r.niche || ''),
        branchesCount: Number(r.branchesCount) || 1,
        address: String(r.address || ''),
        publicSource: String(r.publicSource || 'CSV импорт'),
        verifiedAt: today,
        status: 'prospect',
        assignedRepId: user.id,
        assignedRepName: user.fullName,
        notes: String(r.notes || ''),
      });
      added++;
    }
    saveDb(db);
    return { ok: true, added, skippedDuplicates } as T;
  }
  if (url.startsWith('/api/businesses/') && method === 'PATCH') {
    const id = decodeURIComponent(url.slice('/api/businesses/'.length));
    const biz = db.businesses.find(b => b.id === id);
    if (biz) {
      Object.assign(biz, body);
      saveDb(db);
      return { business: biz } as T;
    }
    throw new Error('Объект не найден.');
  }
  if (url === '/api/visits' && method === 'POST') {
    const biz = db.businesses.find(b => b.id === body.businessId);
    if (!biz) throw new Error('Бизнес не найден.');
    const visit: FieldVisit = {
      id: uid('vis'),
      businessId: biz.id,
      businessName: biz.name,
      repId: user.id,
      repName: user.fullName,
      date: today,
      outcome: body.outcome || 'owner_absent',
      nextStepDate: body.nextStepDate,
      note: String(body.note || ''),
      refusalReason: body.refusalReason,
      createdAt: now,
    };
    db.visits.unshift(visit);
    biz.lastVisitAt = now;
    biz.nextContactDate = body.nextStepDate;
    saveDb(db);
    return { visit, business: biz } as T;
  }
  if (url === '/api/attributions/confirm' && method === 'POST') {
    saveDb(db);
    return { ok: true } as T;
  }

  // ---- Onboarding ----
  if (url === '/api/onboarding' && method === 'POST') {
    const proj: OnboardingProject = {
      id: uid('onb'),
      dealId: body.dealId,
      businessCode: body.businessCode || `6AI-${String(db.onboardingProjects.length + 1).padStart(3, '0')}`,
      businessName: String(body.businessName || 'Новый клиент'),
      cityId: body.cityId || 'atyrau',
      niche: String(body.niche || ''),
      tariffName: String(body.tariffName || 'Базовый'),
      implementerId: body.implementerId,
      implementerName: body.implementerName || user.fullName,
      status: body.status || 'preparing',
      steps: Array.isArray(body.steps) ? body.steps : [],
      pilotStartedAt: body.pilotStartedAt,
      day1Checked: Boolean(body.day1Checked),
      day3Checked: Boolean(body.day3Checked),
      day7Checked: Boolean(body.day7Checked),
      renewalDate: body.renewalDate,
      healthStatus: body.healthStatus || 'healthy',
      setupFeePaidKZT: Number(body.setupFeePaidKZT) || 0,
      acceptedByClient: Boolean(body.acceptedByClient),
      createdAt: now,
    };
    db.onboardingProjects.unshift(proj);
    saveDb(db);
    return { project: proj } as T;
  }
  if (url.startsWith('/api/onboarding/') && method === 'PATCH') {
    const id = decodeURIComponent(url.slice('/api/onboarding/'.length));
    const proj = db.onboardingProjects.find(p => p.id === id);
    if (proj) {
      Object.assign(proj, body);
      saveDb(db);
      return { project: proj } as T;
    }
    throw new Error('Проект внедрения не найден.');
  }

  // ---- Commissions & Payments ----
  if (url === '/api/commission-plan' && method === 'PATCH') {
    Object.assign(db.commissionPlan, body, { updatedAt: today });
    saveDb(db);
    return { commissionPlan: db.commissionPlan } as T;
  }
  if (url === '/api/payments' && method === 'POST') {
    const gross = Math.max(0, Math.round(Number(body.grossAmountKZT) || 0));
    const scheme = body.scheme || 'sales_only';
    const breakdown = calculateUnitEconomics({
      grossAmountKZT: gross,
      paymentFeePercent: db.commissionPlan.paymentFeePercent,
      scheme,
      plan: db.commissionPlan,
      setupFeeKZT: Number(body.setupFeeKZT) || 0,
    });
    const payment: SubscriptionPayment = {
      id: uid('pay'),
      businessCode: body.businessCode || `6AI-${String(db.payments.length + 1).padStart(3, '0')}`,
      businessName: String(body.businessName || 'Клиент'),
      cityId: body.cityId || 'atyrau',
      countryId: body.countryId || 'KZ',
      tariffName: String(body.tariffName || 'Тариф'),
      billingMonth: Number(body.billingMonth) || 1,
      grossAmountKZT: gross,
      pilotOffsetKZT: Number(body.pilotOffsetKZT) || 0,
      refundedAmountKZT: 0,
      paymentFeeKZT: breakdown.paymentFeeKZT,
      commissionBaseKZT: breakdown.commissionBaseKZT,
      setupFeeKZT: Number(body.setupFeeKZT) || 0,
      scheme,
      salesRepName: body.salesRepName || undefined,
      cityPartnerName: body.cityPartnerName || undefined,
      countryPartnerName: body.countryPartnerName || undefined,
      referralPartnerName: body.referralPartnerName || undefined,
      implementerName: body.implementerName || undefined,
      status: body.status || 'confirmed',
      paidAt: body.paidAt || today,
      availableAt: addDaysIso(db.commissionPlan.holdDays).slice(0, 10),
      verifiedBy: user.fullName,
      planVersion: db.commissionPlan.version,
    };
    const entries = buildCommissionEntriesForPayment(payment, db.commissionPlan, payment.id);
    db.payments.unshift(payment);
    db.commissionEntries.unshift(...entries);
    saveDb(db);
    return { payment, entries } as T;
  }
  if (url.startsWith('/api/payments/') && url.endsWith('/refund') && method === 'POST') {
    const id = decodeURIComponent(url.slice('/api/payments/'.length, -'/refund'.length));
    const payment = db.payments.find(p => p.id === id);
    if (!payment) throw new Error('Платёж не найден.');
    const refundAmt = Math.max(
      0,
      Math.min(payment.grossAmountKZT - payment.refundedAmountKZT, Math.round(Number(body.refundAmountKZT) || 0))
    );
    payment.refundedAmountKZT += refundAmt;
    payment.status = payment.refundedAmountKZT >= payment.grossAmountKZT ? 'refunded' : 'partially_refunded';
    const breakdown = calculateUnitEconomics({
      grossAmountKZT: payment.grossAmountKZT,
      refundedAmountKZT: payment.refundedAmountKZT,
      pilotOffsetKZT: payment.pilotOffsetKZT,
      paymentFeePercent: db.commissionPlan.paymentFeePercent,
      overridePaymentFeeKZT: payment.paymentFeeKZT,
      scheme: payment.scheme,
      plan: db.commissionPlan,
      setupFeeKZT: payment.setupFeeKZT,
    });
    payment.commissionBaseKZT = breakdown.commissionBaseKZT;
    const adjustments: CommissionEntry[] = [];
    const existingEntries = db.commissionEntries.filter(
      e => e.paymentId === payment.id && e.amountKZT > 0 && e.recipientRole !== 'implementer'
    );
    for (const orig of existingEntries) {
      const targetAmount = floorKzt((breakdown.commissionBaseKZT * orig.ratePercent) / 100);
      const delta = targetAmount - orig.amountKZT;
      if (delta !== 0) {
        const adj: CommissionEntry = {
          ...orig,
          id: uid('adj'),
          baseKZT: breakdown.commissionBaseKZT,
          amountKZT: delta,
          status: 'adjustment',
          note: `Корректировка по возврату: ${body.reason || 'возврат'}`,
          isAdjustment: true,
          createdAt: now,
        };
        adjustments.push(adj);
        db.commissionEntries.unshift(adj);
      }
    }
    saveDb(db);
    return { payment, adjustments } as T;
  }
  if (url.startsWith('/api/commissions/') && method === 'PATCH') {
    const id = decodeURIComponent(url.slice('/api/commissions/'.length));
    const entry = db.commissionEntries.find(e => e.id === id);
    if (entry) {
      Object.assign(entry, body);
      if (body.status === 'paid') entry.paidAt = now;
      saveDb(db);
      return { entry } as T;
    }
    throw new Error('Запись комиссии не найдена.');
  }
  if (url === '/api/disputes' && method === 'POST') {
    const disp = {
      id: uid('dsp'),
      entryId: body.entryId,
      businessName: String(body.businessName || ''),
      createdBy: user.fullName,
      reason: String(body.reason || ''),
      status: 'open' as const,
      createdAt: now,
    };
    db.disputes.unshift(disp);
    saveDb(db);
    return { dispute: disp } as T;
  }
  if (url.startsWith('/api/disputes/') && method === 'PATCH') {
    const id = decodeURIComponent(url.slice('/api/disputes/'.length));
    const disp = db.disputes.find(d => d.id === id);
    if (disp) {
      Object.assign(disp, body);
      saveDb(db);
      return { dispute: disp } as T;
    }
    throw new Error('Спор не найден.');
  }

  // ---- Partners & Academy ----
  if (url.startsWith('/api/partner-applications/') && method === 'PATCH') {
    const id = decodeURIComponent(url.slice('/api/partner-applications/'.length));
    const appItem = db.partnerApplications.find(a => a.id === id);
    if (!appItem) throw new Error('Заявка не найдена.');
    if (body.status) appItem.status = body.status;
    if (typeof body.notes === 'string') appItem.notes = body.notes;
    if (typeof body.assigneeName === 'string') appItem.assigneeName = body.assigneeName;
    let invite: UserInvite | undefined;
    if (body.generateInvite) {
      invite = {
        id: uid('inv'),
        code: Math.random().toString(36).slice(2, 8).toUpperCase(),
        email: appItem.contactMethod,
        fullName: appItem.fullName,
        role: appItem.format === 'referral' ? 'referral_partner' : appItem.format,
        countryId: 'KZ',
        cityId: appItem.city.toLowerCase(),
        createdBy: user.fullName,
        createdAt: now,
        expiresAt: addDaysIso(14),
      };
      db.invites.unshift(invite);
    }
    saveDb(db);
    return { application: appItem, invite } as T;
  }
  if (url === '/api/academy/progress' && method === 'POST') {
    const targetId = body.userId || user.id;
    const prev: AcademyProgress = db.academyProgress[targetId] || {
      userId: targetId,
      completedLessonIds: [],
      quizScores: {},
      rubricScores: {
        audienceUnderstanding: 0,
        demoAccuracy: 0,
        objectionHandling: 0,
        nextStepClosing: 0,
      },
      soloDemosDone: 0,
      approvedForWork: false,
      updatedAt: now,
    };
    const next: AcademyProgress = {
      ...prev,
      ...body,
      userId: targetId,
      updatedAt: now,
    };
    db.academyProgress[targetId] = next;
    saveDb(db);
    return { progress: next } as T;
  }

  // ---- Hiring, Cities, Countries ----
  if (url === '/api/candidates' && method === 'POST') {
    const c: HiringCandidate = {
      id: uid('cand'),
      fullName: String(body.fullName || 'Кандидат'),
      roleTitle: String(body.roleTitle || 'Торговый представитель'),
      city: String(body.city || 'Атырау'),
      stage: body.stage || 'need_defined',
      channel: String(body.channel || ''),
      contact: String(body.contact || ''),
      notes: String(body.notes || ''),
      createdAt: now,
    };
    db.candidates.unshift(c);
    saveDb(db);
    return { candidate: c } as T;
  }
  if (url.startsWith('/api/candidates/') && method === 'PATCH') {
    const id = decodeURIComponent(url.slice('/api/candidates/'.length));
    const c = db.candidates.find(x => x.id === id);
    if (c) {
      Object.assign(c, body);
      saveDb(db);
      return { candidate: c } as T;
    }
    throw new Error('Кандидат не найден.');
  }
  if (url === '/api/cities' && method === 'POST') {
    const city: CityLaunchRecord = {
      id: uid('city'),
      name: String(body.name || 'Новый город'),
      countryId: String(body.countryId || 'KZ'),
      region: String(body.region || ''),
      timezone: String(body.timezone || 'Asia/Almaty'),
      currency: String(body.currency || 'KZT'),
      languages: String(body.languages || 'RU/KZ'),
      priorityNiches: Array.isArray(body.priorityNiches) ? body.priorityNiches : [],
      verifiedBusinessesCount: 0,
      activeRepsCount: 0,
      activeImplementersCount: 0,
      paidSubscriptionsCount: 0,
      renewalsDueCount: 0,
      renewalsPaidCount: 0,
      soloLaunchesCount: 0,
      status: body.status || 'research',
      budgetKZT: Number(body.budgetKZT) || 0,
      revenueKZT: 0,
      expensesKZT: 0,
      stepsCompleted: Array.isArray(body.stepsCompleted) ? body.stepsCompleted : new Array(15).fill(false),
      scores: body.scores || {
        businessAccess: 3,
        strongPartner: 3,
        agreedDemos: 3,
        localImplementer: 3,
        launchCost: 3,
        founderTime: 3,
      },
      notes: String(body.notes || ''),
    };
    db.cities.push(city);
    saveDb(db);
    return { city } as T;
  }
  if (url.startsWith('/api/cities/') && method === 'PATCH') {
    const id = decodeURIComponent(url.slice('/api/cities/'.length));
    const city = db.cities.find(x => x.id === id);
    if (city) {
      Object.assign(city, body);
      saveDb(db);
      return { city } as T;
    }
    throw new Error('Город не найден.');
  }
  if (url.startsWith('/api/countries/') && method === 'PATCH') {
    const id = decodeURIComponent(url.slice('/api/countries/'.length));
    const country = db.countries.find(x => x.id === id);
    if (country) {
      Object.assign(country, body);
      saveDb(db);
      return { country } as T;
    }
    throw new Error('Страна не найдена.');
  }

  // ---- Opportunities ----
  if (url === '/api/company-profile' && method === 'PATCH') {
    Object.assign(db.companyProfile, body);
    saveDb(db);
    return { companyProfile: db.companyProfile } as T;
  }
  if (url === '/api/opportunities' && method === 'POST') {
    const opp: StartupOpportunity = {
      id: uid('opp'),
      title: String(body.title || 'Новая программа'),
      organizer: String(body.organizer || ''),
      type: body.type || 'grant',
      country: String(body.country || 'Казахстан'),
      region: String(body.region || ''),
      officialUrl: String(body.officialUrl || ''),
      lastCheckedAt: today,
      timezone: String(body.timezone || 'Asia/Atyrau'),
      supportAmountLabel: String(body.supportAmountLabel || ''),
      requirements: String(body.requirements || ''),
      documentsNeeded: String(body.documentsNeeded || ''),
      restrictions: String(body.restrictions || ''),
      costToJoin: String(body.costToJoin || ''),
      cofinancing: String(body.cofinancing || ''),
      matchStatus: body.matchStatus || 'needs_info',
      matchReason: String(body.matchReason || ''),
      stage: body.stage || 'found',
      priority: body.priority || 'medium',
      ownerName: body.ownerName || user.fullName,
      nextStep: String(body.nextStep || ''),
      notes: String(body.notes || ''),
    };
    db.opportunities.unshift(opp);
    saveDb(db);
    return { opportunity: opp } as T;
  }
  if (url.startsWith('/api/opportunities/') && method === 'PATCH') {
    const id = decodeURIComponent(url.slice('/api/opportunities/'.length));
    const opp = db.opportunities.find(x => x.id === id);
    if (opp) {
      Object.assign(opp, body);
      saveDb(db);
      return { opportunity: opp } as T;
    }
    throw new Error('Возможность не найдена.');
  }
  if (url === '/api/opportunities/check' && method === 'POST') {
    return {
      ok: true,
      checked: 0,
      found: 0,
      errors: 0,
      manual: db.opportunitySources.length,
      opportunitySources: db.opportunitySources,
      opportunities: db.opportunities,
      opportunityLogs: db.opportunityLogs,
    } as T;
  }

  // ---- Marketing, Content, Feedback, Automations, Integrations ----
  if (url === '/api/campaigns' && method === 'POST') {
    const c: AdCampaign = {
      id: uid('cmp'),
      channel: body.channel || 'Instagram Ads',
      name: String(body.name || 'Кампания'),
      niche: String(body.niche || ''),
      city: String(body.city || 'Атырау'),
      hypothesis: String(body.hypothesis || ''),
      offerText: String(body.offerText || ''),
      budgetLimitKZT: Number(body.budgetLimitKZT) || 0,
      spentKZT: Number(body.spentKZT) || 0,
      impressions: Number(body.impressions) || 0,
      clicks: Number(body.clicks) || 0,
      leads: Number(body.leads) || 0,
      qualified: Number(body.qualified) || 0,
      demos: Number(body.demos) || 0,
      pilots: Number(body.pilots) || 0,
      paidClients: Number(body.paidClients) || 0,
      revenueKZT: Number(body.revenueKZT) || 0,
      status: body.status || 'draft',
      sourceLabel: String(body.sourceLabel || 'Ручной ввод'),
      startDate: body.startDate || today,
      ownerName: body.ownerName || user.fullName,
    };
    db.adCampaigns.unshift(c);
    saveDb(db);
    return { campaign: c } as T;
  }
  if (url.startsWith('/api/campaigns/') && method === 'PATCH') {
    const id = decodeURIComponent(url.slice('/api/campaigns/'.length));
    const c = db.adCampaigns.find(x => x.id === id);
    if (c) {
      Object.assign(c, body);
      saveDb(db);
      return { campaign: c } as T;
    }
    throw new Error('Кампания не найдена.');
  }
  if (url === '/api/content' && method === 'POST') {
    const item: ContentItem = {
      id: uid('cnt'),
      title: String(body.title || 'Материал'),
      platform: body.platform || 'Instagram',
      type: body.type || 'Пост',
      language: body.language || 'RU',
      niche: String(body.niche || ''),
      city: String(body.city || 'Атырау'),
      cta: String(body.cta || ''),
      scriptOrCopy: String(body.scriptOrCopy || ''),
      status: body.status || 'idea',
      dueDate: body.dueDate || today,
      ownerName: body.ownerName || user.fullName,
    };
    db.contentItems.unshift(item);
    saveDb(db);
    return { item } as T;
  }
  if (url.startsWith('/api/content/') && method === 'PATCH') {
    const id = decodeURIComponent(url.slice('/api/content/'.length));
    const item = db.contentItems.find(x => x.id === id);
    if (item) {
      Object.assign(item, body);
      saveDb(db);
      return { item } as T;
    }
    throw new Error('Материал не найден.');
  }
  if (url === '/api/feedback' && method === 'POST') {
    const item: ProductFeedbackItem = {
      id: uid('fb'),
      type: body.type || 'ux',
      title: String(body.title || 'Замечание'),
      description: String(body.description || ''),
      niche: String(body.niche || ''),
      city: String(body.city || 'Атырау'),
      repeatCount: Number(body.repeatCount) || 1,
      commercialImpact: body.commercialImpact || 'medium',
      status: body.status || 'new',
      reportedBy: user.fullName,
      createdAt: now,
    };
    db.productFeedback.unshift(item);
    saveDb(db);
    return { item } as T;
  }
  if (url.startsWith('/api/feedback/') && method === 'PATCH') {
    const id = decodeURIComponent(url.slice('/api/feedback/'.length));
    const item = db.productFeedback.find(x => x.id === id);
    if (item) {
      Object.assign(item, body);
      saveDb(db);
      return { item } as T;
    }
    throw new Error('Замечание не найдено.');
  }
  if (url.startsWith('/api/automations/') && url.endsWith('/run') && method === 'POST') {
    const id = decodeURIComponent(url.slice('/api/automations/'.length, -'/run'.length));
    const a = db.automations.find(x => x.id === id);
    if (!a) throw new Error('Правило не найдено.');
    a.lastRunAt = now;
    a.runCount = (a.runCount || 0) + 1;
    a.lastResult = 'Выполнено локально в браузере.';
    saveDb(db);
    return { ok: true, automation: a } as T;
  }
  if (url.startsWith('/api/automations/') && method === 'PATCH') {
    const id = decodeURIComponent(url.slice('/api/automations/'.length));
    const a = db.automations.find(x => x.id === id);
    if (a) {
      Object.assign(a, body);
      saveDb(db);
      return { automation: a } as T;
    }
    throw new Error('Правило не найдено.');
  }
  if (url.startsWith('/api/integrations/') && method === 'PATCH') {
    const id = decodeURIComponent(url.slice('/api/integrations/'.length));
    const item = db.integrations.find(x => x.id === id);
    if (item) {
      Object.assign(item, body);
      saveDb(db);
      return { integration: item } as T;
    }
    throw new Error('Интеграция не найдена.');
  }
  if (url.startsWith('/api/notifications/') && method === 'PATCH') {
    const id = decodeURIComponent(url.slice('/api/notifications/'.length));
    const n = db.notifications.find(x => x.id === id);
    if (n) {
      n.read = true;
      saveDb(db);
    }
    return { ok: true } as T;
  }

  // ---- AI Assistant ----
  if (url === '/api/ai/assistant' && method === 'POST') {
    return {
      ok: true,
      model: 'offline-notice',
      answer:
        'На статическом хостинге (Vercel) серверный AI-помощник недоступен. Используйте локальный режим в браузере или запустите полную версию с backend-сервером.',
    } as T;
  }

  // ---- Backup & Audit ----
  if (url === '/api/backup/export' && method === 'GET') {
    return { exportedAt: now, mode: 'local-browser', ...db } as T;
  }
  if (url === '/api/audit-logs' && method === 'GET') {
    return { logs: db.auditLogs } as T;
  }

  throw new Error(`Локальный режим не поддерживает маршрут ${method} ${url}`);
}
