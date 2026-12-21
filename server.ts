import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import dns from 'dns/promises';
import net from 'net';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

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
  SANDBOX_DEMO_DECISIONS,
  SANDBOX_DEMO_BUSINESSES,
  SANDBOX_DEMO_ONBOARDING,
  SANDBOX_DEMO_PAYMENTS,
  SANDBOX_DEMO_COMMISSIONS,
} from './src/data/growth4Seed.ts';

import {
  calculateUnitEconomics,
  buildCommissionEntriesForPayment,
  floorKzt,
} from './src/utils/financeEngine.ts';

import type {
  SystemRole,
  AuthUser,
  UserInvite,
  ProductFeature,
  ExecutiveDecision,
  DelegatedTask,
  TerritoryBusiness,
  FieldVisit,
  AttributionRecord,
  OnboardingProject,
  CommissionPlanConfig,
  SubscriptionPayment,
  CommissionEntry,
  CommissionDispute,
  PartnerApplication,
  AcademyProgress,
  HiringCandidate,
  CityLaunchRecord,
  CountryResearchRecord,
  CompanyProfile6AI,
  OpportunitySource,
  StartupOpportunity,
  OpportunityMonitorLog,
  AdCampaign,
  ContentItem,
  AutomationRule,
  IntegrationItem,
  ProductFeedbackItem,
  SystemNotification,
  ServerAuditLog,
} from './src/types/growth4.ts';

dotenv.config();

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'growth-os-db.json');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

interface StoredUser extends AuthUser {
  passwordHash: string; // `${saltHex}:${scryptHex}`
}

interface StoredSession {
  id: string;
  tokenHash: string;
  userId: string;
  userName: string;
  role: SystemRole;
  createdAt: string;
  expiresAt: string;
  userAgent: string;
}

interface ServerDatabase {
  schemaVersion: number;
  founderInitialized: boolean;
  users: StoredUser[];
  sessions: StoredSession[];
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
  legacyTasks: any[];
  legacyDeals: any[];
  legacyEvents: any[];
  legacyPartners: any[];
  legacyAgents: any[];
  legacyExpenses: any[];
  legacyPlaybooks: any[];
  legacyLegalTemplates: any[];
  legacyRisks: any[];
  processedWebhookIds: string[];
  lastScheduledOppCheckDate?: string;
}

interface AuthedRequest extends Request {
  authUser?: StoredUser;
  authSession?: StoredSession;
}

// ==========================================
// Crypto & Password Helpers (scrypt + timingSafeEqual)
// ==========================================
function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derived = crypto.scryptSync(password, salt, 64);
    if (keyBuf.length !== derived.length) return false;
    return crypto.timingSafeEqual(keyBuf, derived);
  } catch {
    return false;
  }
}

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function sanitizeUser(u: StoredUser): AuthUser {
  const { passwordHash: _ignored, ...rest } = u;
  return rest;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`;
}

function makeRefCode(name: string): string {
  const base = name.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 4) || '6AI';
  return `${base}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
}

// ==========================================
// Database Persistence (Atomic Write Mutex)
// ==========================================
function createInitialDatabase(): ServerDatabase {
  return {
    schemaVersion: 4,
    founderInitialized: false,
    users: [],
    sessions: [],
    invites: [],
    productFeatures: structuredClone(INITIAL_PRODUCT_FEATURES),
    decisions: structuredClone(SANDBOX_DEMO_DECISIONS),
    delegatedTasks: [],
    businesses: structuredClone(SANDBOX_DEMO_BUSINESSES),
    visits: [],
    attributions: [],
    onboardingProjects: structuredClone(SANDBOX_DEMO_ONBOARDING),
    commissionPlan: structuredClone(DEFAULT_COMMISSION_PLAN),
    payments: structuredClone(SANDBOX_DEMO_PAYMENTS),
    commissionEntries: structuredClone(SANDBOX_DEMO_COMMISSIONS),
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
    notifications: [
      {
        id: 'notif-welcome',
        title: 'Добро пожаловать в Growth OS 4.0',
        message: 'Проверьте готовность функций 6AI, утвердите тестовую сетку комиссий и настройте профиль компании для мониторинга грантов.',
        severity: 'info',
        targetRole: 'founder',
        read: false,
        createdAt: new Date().toISOString(),
        linkTab: 'hq',
      },
    ],
    auditLogs: [],
    legacyTasks: [],
    legacyDeals: [],
    legacyEvents: [],
    legacyPartners: [],
    legacyAgents: [],
    legacyExpenses: [],
    legacyPlaybooks: [],
    legacyLegalTemplates: [],
    legacyRisks: [],
    processedWebhookIds: [],
  };
}

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(BACKUP_DIR)) fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

let db: ServerDatabase = createInitialDatabase();
let saveChain: Promise<void> = Promise.resolve();

function loadDatabase() {
  ensureDirs();
  if (fs.existsSync(DB_PATH)) {
    try {
      const raw = fs.readFileSync(DB_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<ServerDatabase>;
      const base = createInitialDatabase();
      db = {
        ...base,
        ...parsed,
        commissionPlan: { ...base.commissionPlan, ...(parsed.commissionPlan || {}) },
        companyProfile: { ...base.companyProfile, ...(parsed.companyProfile || {}) },
      };
      // Prune expired sessions on boot
      const now = Date.now();
      db.sessions = (db.sessions || []).filter(s => new Date(s.expiresAt).getTime() > now);
      return;
    } catch (err) {
      console.error('Failed to read existing DB, keeping backup copy:', err);
      const corruptCopy = path.join(BACKUP_DIR, `corrupt-${Date.now()}.json`);
      try {
        fs.copyFileSync(DB_PATH, corruptCopy);
      } catch {
        // ignore
      }
    }
  }
  db = createInitialDatabase();
  persistDatabaseSync();
}

function persistDatabaseSync() {
  ensureDirs();
  const tmpPath = `${DB_PATH}.tmp.${crypto.randomBytes(4).toString('hex')}`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_PATH);
}

function scheduleSave(): Promise<void> {
  saveChain = saveChain
    .then(async () => {
      ensureDirs();
      const tmpPath = `${DB_PATH}.tmp.${crypto.randomBytes(4).toString('hex')}`;
      await fs.promises.writeFile(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
      await fs.promises.rename(tmpPath, DB_PATH);
    })
    .catch(err => {
      console.error('DB persist error:', err);
    });
  return saveChain;
}

function createBackupSnapshot(reason: string): string {
  ensureDirs();
  const fileName = `snapshot-${reason.replace(/[^a-z0-9_-]/gi, '')}-${Date.now()}.json`;
  const target = path.join(BACKUP_DIR, fileName);
  fs.writeFileSync(target, JSON.stringify(db, null, 2), 'utf-8');
  return fileName;
}

function addAudit(actor: { id: string; fullName: string; role: string }, action: string, details: string) {
  db.auditLogs.unshift({
    id: makeId('aud'),
    timestamp: new Date().toISOString(),
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action,
    details,
  });
  if (db.auditLogs.length > 500) {
    db.auditLogs = db.auditLogs.slice(0, 500);
  }
}

function addNotification(params: {
  title: string;
  message: string;
  severity?: 'info' | 'warning' | 'critical' | 'success';
  targetRole?: SystemRole;
  targetUserId?: string;
  linkTab?: string;
}) {
  db.notifications.unshift({
    id: makeId('ntf'),
    title: params.title,
    message: params.message,
    severity: params.severity || 'info',
    targetRole: params.targetRole,
    targetUserId: params.targetUserId,
    read: false,
    createdAt: new Date().toISOString(),
    linkTab: params.linkTab,
  });
  if (db.notifications.length > 200) db.notifications = db.notifications.slice(0, 200);
}

function bumpAutomation(num: number, resultMsg: string) {
  const rule = db.automations.find(a => a.number === num);
  if (rule) {
    rule.runCount = (rule.runCount || 0) + 1;
    rule.lastRunAt = new Date().toISOString();
    rule.lastResult = resultMsg;
  }
}

function normalizeStr(s: string): string {
  return String(s || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[«»"'`.,]/g, '')
    .trim();
}

function hasFounderEnvPasscode(): boolean {
  return Boolean(process.env.FOUNDER_ADMIN_PASSCODE && process.env.FOUNDER_ADMIN_PASSCODE.trim().length >= 6);
}

function isIpPrivateOrBlocked(ip: string): boolean {
  if (!ip) return true;
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const low = ip.toLowerCase();
    if (low === '::1' || low === '::') return true;
    if (low.startsWith('fc') || low.startsWith('fd') || low.startsWith('fe80')) return true;
    if (low.startsWith('::ffff:')) {
      return isIpPrivateOrBlocked(low.slice(7));
    }
    return false;
  }
  return true;
}

const ALLOWED_OPPORTUNITY_HOSTS = new Set(
  INITIAL_OPPORTUNITY_SOURCES
    .filter(s => s.checkMethod === 'http_public')
    .map(s => {
      try {
        return new URL(s.url).hostname.toLowerCase();
      } catch {
        return '';
      }
    })
    .filter(Boolean)
);

async function fetchPublicOpportunitySafe(rawUrl: string): Promise<{ ok: boolean; status?: number; html?: string; error?: string }> {
  let currentUrl = rawUrl;
  for (let hop = 0; hop < 3; hop++) {
    let parsed: URL;
    try {
      parsed = new URL(currentUrl);
    } catch {
      return { ok: false, error: 'Некорректный адрес источника.' };
    }
    if (parsed.protocol !== 'https:') {
      return { ok: false, error: 'Разрешены только защищённые HTTPS-источники.' };
    }
    const hostname = parsed.hostname.toLowerCase();
    // Allow exact allowlist match or subdomain of allowlisted host
    const isAllowed = Array.from(ALLOWED_OPPORTUNITY_HOSTS).some(
      h => hostname === h || hostname.endsWith(`.${h}`)
    );
    if (!isAllowed) {
      return { ok: false, error: `Домен ${hostname} не входит в утверждённый список источников.` };
    }

    // DNS check blocking private / loopback / link-local ranges
    try {
      const records = await dns.lookup(hostname, { all: true });
      if (!records.length || records.some(r => isIpPrivateOrBlocked(r.address))) {
        return { ok: false, error: 'Домен указывает на закрытый сетевой адрес.' };
      }
    } catch {
      return { ok: false, error: `Не удалось разрешить домен ${hostname}.` };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const resp = await fetch(parsed.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'GrowthOS-6AI-OpportunityMonitor/4.0',
          'Accept': 'text/html,application/xhtml+xml',
        },
      });
      clearTimeout(timer);

      if (resp.status >= 300 && resp.status < 400) {
        const loc = resp.headers.get('location');
        if (!loc) return { ok: false, status: resp.status, error: 'Перенаправление без адреса.' };
        currentUrl = new URL(loc, parsed.toString()).toString();
        continue;
      }

      if (!resp.ok) {
        return { ok: false, status: resp.status, error: `Сайт ответил кодом HTTP ${resp.status}.` };
      }

      // Read capped response body (max 512KB)
      const reader = resp.body?.getReader();
      if (!reader) return { ok: true, status: resp.status, html: '' };
      const chunks: Uint8Array[] = [];
      let total = 0;
      while (total < 512 * 1024) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          total += value.byteLength;
        }
      }
      try { await reader.cancel(); } catch { /* ignore */ }
      const buf = Buffer.concat(chunks.map(c => Buffer.from(c)));
      return { ok: true, status: resp.status, html: buf.toString('utf-8') };
    } catch (err: any) {
      clearTimeout(timer);
      if (err?.name === 'AbortError') {
        return { ok: false, error: 'Превышено время ожидания ответа сайта (8 сек).' };
      }
      return { ok: false, error: 'Сайт временно недоступен или заблокировал автоматический запрос.' };
    }
  }
  return { ok: false, error: 'Слишком много перенаправлений.' };
}

function extractTitleAndSignals(html: string): { title: string; matchedKeywords: string[] } {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = (titleMatch?.[1] || '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);

  const lower = html.toLowerCase();
  const keywords = ['грант', 'акселерат', 'стартап', 'конкурс', 'инкубац', 'tech task', 'задач', 'субсид', 'grant', 'startup', 'accelerator'];
  const matchedKeywords = keywords.filter(k => lower.includes(k));
  return { title, matchedKeywords };
}

async function runOpportunitiesCheck(actor: { id: string; fullName: string; role: string }): Promise<{
  checked: number;
  found: number;
  errors: number;
  manual: number;
  logs: OpportunityMonitorLog[];
}> {
  const createdLogs: OpportunityMonitorLog[] = [];
  let checked = 0;
  let found = 0;
  let errors = 0;
  let manual = 0;

  for (const source of db.opportunitySources) {
    if (!source.enabled) continue;
    const nowIso = new Date().toISOString();
    if (source.checkMethod === 'manual_only') {
      manual++;
      source.lastCheckedAt = nowIso;
      source.lastStatus = 'manual_required';
      const log: OpportunityMonitorLog = {
        id: makeId('olog'),
        sourceId: source.id,
        sourceName: source.name,
        checkedAt: nowIso,
        status: 'manual_required',
        newCount: 0,
        updatedCount: 0,
        duplicatesSkipped: 0,
        message: 'Источник работает как SPA/реестр и требует ручной проверки по ссылке.',
      };
      db.opportunityLogs.unshift(log);
      createdLogs.push(log);
      continue;
    }

    checked++;
    const result = await fetchPublicOpportunitySafe(source.url);
    source.lastCheckedAt = nowIso;

    if (!result.ok) {
      errors++;
      source.lastStatus = 'error';
      source.lastError = result.error;
      const log: OpportunityMonitorLog = {
        id: makeId('olog'),
        sourceId: source.id,
        sourceName: source.name,
        checkedAt: nowIso,
        status: 'error',
        newCount: 0,
        updatedCount: 0,
        duplicatesSkipped: 0,
        message: result.error || 'Не удалось получить страницу источника.',
      };
      db.opportunityLogs.unshift(log);
      createdLogs.push(log);
      continue;
    }

    source.lastError = undefined;
    source.lastSuccessAt = nowIso;
    const { title, matchedKeywords } = extractTitleAndSignals(result.html || '');

    // Update matching opportunity's lastCheckedAt honestly
    const linked = db.opportunities.filter(o => o.sourceId === source.id);
    let updatedCount = 0;
    for (const opp of linked) {
      opp.lastCheckedAt = nowIso.slice(0, 10);
      updatedCount++;
    }

    // Do NOT fabricate new grants from random HTML snippets; only report real page reachability + keyword hits
    const hasSignals = matchedKeywords.length > 0;
    source.lastStatus = updatedCount > 0 ? 'ok_updated' : 'ok_no_new';
    if (hasSignals) found++;

    const log: OpportunityMonitorLog = {
      id: makeId('olog'),
      sourceId: source.id,
      sourceName: source.name,
      checkedAt: nowIso,
      status: hasSignals ? 'ok_found' : 'ok_no_new',
      newCount: 0,
      updatedCount,
      duplicatesSkipped: 0,
      message: hasSignals
        ? `HTTP ${result.status}. Страница доступна (${title || 'без заголовка'}). Обнаружены разделы по ключевым словам: ${matchedKeywords.slice(0, 5).join(', ')}. Проверьте актуальные сроки вручную.`
        : `HTTP ${result.status}. Страница доступна, новых подтверждённых конкурсов не выделено.`,
    };
    db.opportunityLogs.unshift(log);
    createdLogs.push(log);
  }

  if (db.opportunityLogs.length > 200) db.opportunityLogs = db.opportunityLogs.slice(0, 200);
  bumpAutomation(10, `Проверено: ${checked}, ошибок: ${errors}, вручную: ${manual}`);
  addAudit(actor, 'opportunities.check', `Проверено ${checked} источников (${errors} ошибок, ${manual} требуют ручной проверки).`);
  await scheduleSave();
  return { checked, found, errors, manual, logs: createdLogs };
}

// ==========================================
// RBAC State Filtering
// ==========================================
function isLeadership(role: SystemRole): boolean {
  return role === 'founder' || role === 'operations';
}

function getFilteredStateForUser(user: StoredUser) {
  const role = user.role;
  const fullAccess = isLeadership(role);
  const isFinance = role === 'finance';
  const isGrants = role === 'grants_specialist';
  const isMarketer = role === 'marketer';
  const isCity = role === 'city_partner';
  const isCountry = role === 'country_partner';
  const isSalesOrRef = role === 'sales_rep' || role === 'referral_partner';
  const isImpl = role === 'implementer';

  const filterByUserOrCity = <T extends { cityId?: string; isDemo?: boolean }>(items: T[], owns: (item: T) => boolean) => {
    if (fullAccess || isFinance) return items;
    if (isCountry) return items;
    if (isCity) return items.filter(i => i.cityId === user.cityId || owns(i));
    return items.filter(owns);
  };

  const users = fullAccess || isFinance
    ? db.users.map(sanitizeUser)
    : isCity
    ? db.users.filter(u => u.cityId === user.cityId || u.id === user.id).map(sanitizeUser)
    : [sanitizeUser(user)];

  const invites = fullAccess ? db.invites : [];

  const decisions = fullAccess
    ? db.decisions
    : db.decisions.filter(d => d.ownerRole === role || d.ownerName === user.fullName);

  const delegatedTasks = fullAccess
    ? db.delegatedTasks
    : db.delegatedTasks.filter(t => t.assigneeId === user.id || t.assigneeName === user.fullName || (isCity && t.cityId === user.cityId));

  const businesses = filterByUserOrCity(db.businesses, b => b.assignedRepId === user.id || b.assignedRepName === user.fullName || Boolean(b.isDemo));
  const visits = fullAccess
    ? db.visits
    : isCity
    ? db.visits.filter(v => db.businesses.find(b => b.id === v.businessId)?.cityId === user.cityId)
    : db.visits.filter(v => v.repId === user.id);

  const attributions = fullAccess
    ? db.attributions
    : db.attributions.filter(a => a.ownerUserId === user.id || (user.referralCode && a.refCode === user.referralCode) || (isCity && a.cityId === user.cityId));

  const onboardingProjects = fullAccess || isFinance
    ? db.onboardingProjects
    : isImpl
    ? db.onboardingProjects.filter(p => p.implementerId === user.id || !p.implementerId || p.isDemo)
    : isCity
    ? db.onboardingProjects.filter(p => p.cityId === user.cityId || p.isDemo)
    : db.onboardingProjects.filter(p => p.isDemo);

  const payments = fullAccess || isFinance
    ? db.payments
    : isCountry
    ? db.payments.filter(p => p.countryId === user.countryId || p.countryPartnerId === user.id)
    : isCity
    ? db.payments.filter(p => p.cityId === user.cityId || p.cityPartnerId === user.id)
    : db.payments.filter(p =>
        p.salesRepId === user.id ||
        p.referralPartnerId === user.id ||
        p.implementerId === user.id
      );

  const commissionEntries = fullAccess || isFinance
    ? db.commissionEntries
    : db.commissionEntries.filter(c => c.recipientId === user.id);

  const disputes = fullAccess || isFinance
    ? db.disputes
    : db.disputes.filter(d => d.createdBy === user.fullName || d.createdBy === user.id);

  const partnerApplications = fullAccess
    ? db.partnerApplications
    : isCity
    ? db.partnerApplications.filter(a => normalizeStr(a.city) === normalizeStr(user.cityId.replace(/^city-/, '')))
    : [];

  const academyProgress: Record<string, AcademyProgress> = fullAccess
    ? db.academyProgress
    : db.academyProgress[user.id]
    ? { [user.id]: db.academyProgress[user.id] }
    : {};

  const candidates = fullAccess || isCity ? db.candidates : [];
  const cities = fullAccess || isCountry || isCity || isFinance ? db.cities : db.cities.filter(c => c.id === user.cityId);
  const countries = fullAccess || isCountry || isGrants || isFinance ? db.countries : [];

  const opportunityAccess = fullAccess || isGrants || isFinance;
  const opportunities = opportunityAccess ? db.opportunities : [];
  const opportunitySources = opportunityAccess ? db.opportunitySources : [];
  const opportunityLogs = opportunityAccess ? db.opportunityLogs : [];

  const marketingAccess = fullAccess || isMarketer || isFinance;
  const adCampaigns = marketingAccess ? db.adCampaigns : [];
  const contentItems = marketingAccess ? db.contentItems : [];

  const notifications = db.notifications.filter(n =>
    fullAccess || !n.targetRole || n.targetRole === role || n.targetUserId === user.id
  );

  // Legacy data synced across Founder & Operations (and finance sees expenses/deals read-only)
  const legacyDeals = fullAccess || isFinance
    ? db.legacyDeals
    : isSalesOrRef
    ? db.legacyDeals.filter((d: any) => d.ownerId === user.id || d.owner === user.fullName || d.isDemo)
    : [];

  const legacyExpenses = fullAccess || isFinance ? db.legacyExpenses : [];
  const legacyTasks = fullAccess || isGrants || isMarketer ? db.legacyTasks : [];
  const legacyEvents = fullAccess || isMarketer || isCity ? db.legacyEvents : [];
  const legacyPartners = fullAccess || isCity || isCountry ? db.legacyPartners : [];

  return {
    users,
    invites,
    productFeatures: db.productFeatures,
    decisions,
    delegatedTasks,
    businesses,
    visits,
    attributions,
    onboardingProjects,
    commissionPlan: db.commissionPlan,
    payments,
    commissionEntries,
    disputes,
    partnerApplications,
    academyProgress,
    candidates,
    cities,
    countries,
    companyProfile: fullAccess || isGrants || isFinance ? db.companyProfile : {
      ...INITIAL_COMPANY_PROFILE,
      city: db.companyProfile.city,
      country: db.companyProfile.country,
      languages: db.companyProfile.languages,
      targetMarket: db.companyProfile.targetMarket,
    },
    opportunitySources,
    opportunities,
    opportunityLogs,
    adCampaigns,
    contentItems,
    automations: fullAccess ? db.automations : [],
    integrations: fullAccess ? db.integrations : [],
    productFeedback: db.productFeedback,
    notifications,
    auditLogs: fullAccess || isFinance ? db.auditLogs.slice(0, 150) : [],
    legacyTasks,
    legacyDeals,
    legacyEvents,
    legacyPartners,
    legacyAgents: fullAccess ? db.legacyAgents : [],
    legacyExpenses,
    legacyPlaybooks: db.legacyPlaybooks,
    legacyLegalTemplates: fullAccess || isGrants || isFinance ? db.legacyLegalTemplates : [],
    legacyRisks: fullAccess ? db.legacyRisks : [],
  };
}

// ==========================================
// Middleware
// ==========================================
function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Требуется вход в систему.' });
    return;
  }
  const rawToken = authHeader.slice(7).trim();
  if (!rawToken) {
    res.status(401).json({ error: 'Недействительный токен.' });
    return;
  }
  const tokenHash = hashToken(rawToken);
  const session = db.sessions.find(s => s.tokenHash === tokenHash);
  if (!session) {
    res.status(401).json({ error: 'Сессия завершена или не найдена.' });
    return;
  }
  if (new Date(session.expiresAt).getTime() <= Date.now()) {
    db.sessions = db.sessions.filter(s => s.id !== session.id);
    void scheduleSave();
    res.status(401).json({ error: 'Срок действия сессии истёк.' });
    return;
  }
  const user = db.users.find(u => u.id === session.userId);
  if (!user || !user.active) {
    db.sessions = db.sessions.filter(s => s.id !== session.id);
    void scheduleSave();
    res.status(403).json({ error: 'Аккаунт отключён администратором.' });
    return;
  }
  req.authUser = user;
  req.authSession = session;
  next();
}

function requireRoles(...roles: SystemRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.authUser) {
      res.status(401).json({ error: 'Требуется вход в систему.' });
      return;
    }
    if (!roles.includes(req.authUser.role)) {
      res.status(403).json({ error: 'Недостаточно прав для выполнения этого действия.' });
      return;
    }
    next();
  };
}

function issueSession(user: StoredUser, req: Request): { token: string; session: StoredSession } {
  const token = crypto.randomBytes(32).toString('hex');
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_TTL_MS);
  const session: StoredSession = {
    id: makeId('ses'),
    tokenHash: hashToken(token),
    userId: user.id,
    userName: user.fullName,
    role: user.role,
    createdAt: now.toISOString(),
    expiresAt: expires.toISOString(),
    userAgent: String(req.headers['user-agent'] || 'Unknown').slice(0, 140),
  };
  db.sessions.push(session);
  user.lastLoginAt = now.toISOString();
  return { token, session };
}

// ==========================================
// Express App Initialization
// ==========================================
loadDatabase();

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '6mb' }));

// Security headers (no wildcard CORS)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'same-origin');
  next();
});

// ==========================================
// PUBLIC ROUTES (No Auth Required)
// ==========================================
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'Growth OS 4.0', version: '4.0.0' });
});

app.get('/api/public/commission-preview', (_req, res) => {
  // Public transparent preview of commission rates & formula without sensitive financials
  res.json({
    plan: {
      version: db.commissionPlan.version,
      approvedByFounder: db.commissionPlan.approvedByFounder,
      paymentFeePercent: db.commissionPlan.paymentFeePercent,
      salesRepPercent: db.commissionPlan.salesRepPercent,
      salesRepMonths: db.commissionPlan.salesRepMonths,
      cityPartnerSoloPercent: db.commissionPlan.cityPartnerSoloPercent,
      cityPartnerWithCountryPercent: db.commissionPlan.cityPartnerWithCountryPercent,
      countryPartnerPercent: db.commissionPlan.countryPartnerPercent,
      referralPercent: db.commissionPlan.referralPercent,
      referralMonths: db.commissionPlan.referralMonths,
      implementerSetupPercent: db.commissionPlan.implementerSetupPercent,
      protectionDays: db.commissionPlan.protectionDays,
      holdDays: db.commissionPlan.holdDays,
    },
  });
});

app.post('/api/public/partner-apply', async (req, res) => {
  const b = req.body || {};
  const fullName = String(b.fullName || '').trim();
  const city = String(b.city || '').trim();
  const country = String(b.country || 'Казахстан').trim();
  const contactMethod = String(b.contactMethod || '').trim();
  const format = String(b.format || 'sales_rep');

  if (!fullName || !city || !contactMethod || !b.consentGiven) {
    res.status(400).json({ error: 'Заполните имя, город, контакт и подтвердите согласие на обработку заявки.' });
    return;
  }

  const allowedFormats = ['referral', 'sales_rep', 'implementer', 'city_partner', 'country_partner'];
  if (!allowedFormats.includes(format)) {
    res.status(400).json({ error: 'Некорректный формат партнёрства.' });
    return;
  }

  // Duplicate check
  const dup = db.partnerApplications.find(
    a => normalizeStr(a.contactMethod) === normalizeStr(contactMethod) && a.status !== 'terminated'
  );
  if (dup) {
    res.status(409).json({
      error: 'Заявка с таким контактом уже зарегистрирована и находится на рассмотрении.',
      applicationId: dup.id,
    });
    return;
  }

  const appRecord: PartnerApplication = {
    id: makeId('papp'),
    fullName,
    city,
    country,
    format: format as PartnerApplication['format'],
    languages: String(b.languages || 'RU').trim().slice(0, 60),
    salesExperience: String(b.salesExperience || '').trim().slice(0, 400),
    niches: String(b.niches || '').trim().slice(0, 300),
    hasTeam: Boolean(b.hasTeam),
    canMeetOffline: Boolean(b.canMeetOffline),
    weeklyHours: String(b.weeklyHours || '').trim().slice(0, 60),
    approxContacts: String(b.approxContacts || '').trim().slice(0, 60),
    contactMethod: contactMethod.slice(0, 120),
    consentGiven: true,
    status: 'found',
    assigneeName: 'Операционный координатор',
    notes: '',
    source: 'Публичная страница /partners',
    createdAt: new Date().toISOString(),
  };

  db.partnerApplications.unshift(appRecord);

  // Auto-create coordinator task (Automation #1)
  db.delegatedTasks.unshift({
    id: makeId('dtask'),
    title: `Связаться с кандидатом: ${fullName} (${city})`,
    goal: 'Рассмотреть публичную заявку партнёра и согласовать короткий созвон.',
    expectedResult: 'Кандидат переведён в «Созвон» или «Отклонено» с комментарием.',
    direction: 'Партнёры',
    assigneeName: 'Операционный координатор',
    assigneeRole: 'operations',
    managerName: 'Система',
    priority: 'P1',
    dueDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    estimateMinutes: 20,
    status: 'assigned',
    instructions: `Формат: ${format}. Город: ${city}. Контакт: ${contactMethod}. Языки: ${appRecord.languages}.`,
    checklist: [
      { id: 'c1', title: 'Проверить опыт и город кандидата', done: false },
      { id: 'c2', title: 'Связаться по указанному контакту', done: false },
      { id: 'c3', title: 'Назначить демо 6AI и обсудить условия', done: false },
    ],
    acceptanceCriteria: 'Статус заявки обновлён в разделе «Партнёры».',
    history: [{ timestamp: new Date().toISOString(), actor: 'Система', action: 'Создано автоматически из заявки /partners' }],
    acceptedByAssignee: false,
    createdAt: new Date().toISOString(),
  });

  addNotification({
    title: 'Новая заявка партнёра',
    message: `${fullName} (${city}, формат: ${format}) подал(а) заявку через /partners.`,
    severity: 'info',
    targetRole: 'operations',
    linkTab: 'partners-academy',
  });
  bumpAutomation(1, `Создана карточка ${appRecord.id} и задача координатору`);
  addAudit({ id: 'public', fullName, role: 'public' }, 'partner.apply', `Новая заявка партнёра ${appRecord.id} (${city})`);
  await scheduleSave();

  res.status(201).json({
    ok: true,
    applicationId: appRecord.id,
    message: 'Заявка принята! Координатор свяжется с вами после проверки.',
  });
});

app.post('/api/public/track-ref', async (req, res) => {
  const refCode = String(req.body?.refCode || '').trim().toUpperCase().slice(0, 24);
  const niche = String(req.body?.niche || 'general').trim().slice(0, 40);
  const campaign = String(req.body?.campaign || 'qr-demo').trim().slice(0, 60);

  if (!refCode) {
    res.json({ ok: false, tracked: false });
    return;
  }

  const owner = db.users.find(u => u.referralCode?.toUpperCase() === refCode && u.active);
  const record: AttributionRecord = {
    id: makeId('attr'),
    refCode,
    niche,
    ownerUserId: owner?.id,
    ownerName: owner?.fullName || `Код ${refCode}`,
    cityId: owner?.cityId || 'city-atyrau',
    campaign,
    clickedAt: new Date().toISOString(),
    status: 'clicked',
  };
  db.attributions.unshift(record);
  if (db.attributions.length > 500) db.attributions = db.attributions.slice(0, 500);
  bumpAutomation(3, `Переход по коду ${refCode} (${niche})`);
  await scheduleSave();

  res.json({ ok: true, tracked: true, attributionId: record.id });
});

app.post('/api/public/demo-lead', async (req, res) => {
  const b = req.body || {};
  const businessName = String(b.businessName || '').trim().slice(0, 120);
  const contact = String(b.contact || '').trim().slice(0, 120);
  const niche = String(b.niche || 'general').trim().slice(0, 60);
  const refCode = String(b.refCode || '').trim().toUpperCase().slice(0, 24);
  if (!businessName || !contact || !b.consentGiven) {
    res.status(400).json({ error: 'Заполните название бизнеса, контакт и согласие.' });
    return;
  }

  const owner = refCode ? db.users.find(u => u.referralCode?.toUpperCase() === refCode && u.active) : undefined;
  const now = new Date();
  const expires = new Date(now.getTime() + db.commissionPlan.protectionDays * 86400000);

  // Protect deal without creating commission
  const attr: AttributionRecord = {
    id: makeId('attr'),
    refCode: refCode || 'DIRECT',
    niche,
    ownerUserId: owner?.id,
    ownerName: owner?.fullName || 'Прямое обращение',
    cityId: owner?.cityId || 'city-atyrau',
    campaign: 'public-demo',
    businessName,
    clickedAt: now.toISOString(),
    confirmedLeadAt: now.toISOString(),
    protectionExpiresAt: expires.toISOString(),
    status: 'lead_confirmed',
  };
  db.attributions.unshift(attr);

  db.delegatedTasks.unshift({
    id: makeId('dtask'),
    title: `Связаться с заявкой из демо: ${businessName}`,
    goal: 'Подтвердить интерес и согласовать 7-дневный пилот.',
    expectedResult: 'Создана карточка сделки или зафиксирован отказ.',
    direction: 'Продажи',
    assigneeId: owner?.id,
    assigneeName: owner?.fullName || 'Операционный координатор',
    assigneeRole: owner?.role || 'operations',
    managerName: 'Система',
    priority: 'P1',
    dueDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    estimateMinutes: 15,
    status: 'assigned',
    instructions: `Ниша: ${niche}. Контакт (с согласием): ${contact}. Код партнёра: ${refCode || 'нет'}.`,
    checklist: [{ id: 'd1', title: 'Позвонить / написать в удобный канал', done: false }],
    acceptanceCriteria: 'Статус клиента зафиксирован в системе.',
    history: [{ timestamp: now.toISOString(), actor: 'Система', action: 'Заявка с публичного демо' }],
    acceptedByAssignee: false,
    createdAt: now.toISOString(),
  });

  addNotification({
    title: 'Новая заявка с демо-страницы',
    message: `${businessName} (${niche}) оставил(а) контакт. Код: ${refCode || 'прямой'}.`,
    severity: 'success',
    targetRole: owner ? owner.role : 'operations',
    targetUserId: owner?.id,
    linkTab: 'sales-field',
  });
  await scheduleSave();
  res.status(201).json({ ok: true, attributionId: attr.id, message: 'Заявка отправлена! Мы свяжемся с вами.' });
});

// ==========================================
// 6AI CRM Webhook Contract (Optional HMAC secret)
// ==========================================
app.post('/api/integrations/6ai-events', async (req, res) => {
  const secret = process.env.SIX_AI_WEBHOOK_SECRET || '';
  if (!secret) {
    res.status(503).json({
      error: 'Webhook-интеграция с рабочей CRM 6AI ещё не настроена. Задайте переменную SIX_AI_WEBHOOK_SECRET на сервере.',
    });
    return;
  }

  const sig = String(req.headers['x-6ai-signature'] || '');
  const expected = crypto.createHmac('sha256', secret).update(JSON.stringify(req.body || {})).digest('hex');
  try {
    const a = Buffer.from(sig, 'hex');
    const b = Buffer.from(expected, 'hex');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      res.status(401).json({ error: 'Неверная подпись webhook.' });
      return;
    }
  } catch {
    res.status(401).json({ error: 'Неверный формат подписи.' });
    return;
  }

  const eventId = String(req.body?.eventId || '').trim();
  const eventType = String(req.body?.eventType || '').trim();
  if (!eventId || !eventType) {
    res.status(400).json({ error: 'Ожидаются поля eventId и eventType.' });
    return;
  }

  if (db.processedWebhookIds.includes(eventId)) {
    res.json({ ok: true, duplicate: true });
    return;
  }

  db.processedWebhookIds.unshift(eventId);
  if (db.processedWebhookIds.length > 1000) db.processedWebhookIds = db.processedWebhookIds.slice(0, 1000);

  const intItem = db.integrations.find(i => i.id === 'int-6ai-crm');
  if (intItem) {
    intItem.processedCount = (intItem.processedCount || 0) + 1;
    intItem.lastSyncAt = new Date().toISOString();
    intItem.status = 'connected';
  }

  addAudit({ id: 'webhook', fullName: '6AI CRM Webhook', role: 'integration' }, `webhook.${eventType}`, `Получено событие ${eventId}`);
  await scheduleSave();
  res.json({ ok: true, processed: true });
});

// ==========================================
// AUTHENTICATION ROUTES
// ==========================================
app.get('/api/auth/status', (req, res) => {
  const hasFounder = db.users.some(u => u.role === 'founder');
  const needsSetup = !hasFounder && !db.founderInitialized;
  const authHeader = req.headers.authorization || '';
  let currentUser: AuthUser | null = null;
  if (authHeader.startsWith('Bearer ')) {
    const tokenHash = hashToken(authHeader.slice(7).trim());
    const session = db.sessions.find(s => s.tokenHash === tokenHash && new Date(s.expiresAt).getTime() > Date.now());
    if (session) {
      const found = db.users.find(u => u.id === session.userId && u.active);
      if (found) currentUser = sanitizeUser(found);
    }
  }
  res.json({
    needsSetup,
    hasEnvPasscode: hasFounderEnvPasscode(),
    authenticated: Boolean(currentUser),
    user: currentUser,
  });
});

app.post('/api/auth/auto-enter', async (req, res) => {
  const requestedRole = req.body?.role === 'operations' ? 'operations' : 'founder';

  let founder = db.users.find(u => u.role === 'founder');
  if (!founder) {
    founder = {
      id: 'usr-founder-local',
      email: 'founder@growth-os.local',
      fullName: 'Основатель (CEO)',
      role: 'founder',
      countryId: 'kz',
      cityId: 'city-atyrau',
      active: true,
      referralCode: 'FOUNDER6AI',
      createdAt: new Date().toISOString(),
      weeklyCapacityHours: 40,
      trainingPassed: true,
      trainingScore: 8,
      passwordHash: '',
    };
    db.users.push(founder);
    db.founderInitialized = true;
  }

  let ops = db.users.find(u => u.role === 'operations');
  if (!ops) {
    ops = {
      id: 'usr-operations-local',
      email: 'operations@growth-os.local',
      fullName: 'Операционный директор (Супруга)',
      role: 'operations',
      countryId: 'kz',
      cityId: 'city-atyrau',
      active: true,
      referralCode: 'OPS6AI',
      createdAt: new Date().toISOString(),
      weeklyCapacityHours: 35,
      trainingPassed: true,
      trainingScore: 8,
      passwordHash: '',
    };
    db.users.push(ops);
  }

  const target = requestedRole === 'operations' ? ops : founder;
  target.active = true;
  const { token } = issueSession(target, req);
  await scheduleSave();
  res.json({ token, user: sanitizeUser(target) });
});

app.post('/api/auth/setup-founder', async (req, res) => {
  const hasFounder = db.users.some(u => u.role === 'founder');
  if (hasFounder || db.founderInitialized) {
    res.status(409).json({ error: 'Учётная запись основателя уже настроена. Используйте вход.' });
    return;
  }

  const email = String(req.body?.email || '').trim().toLowerCase();
  const fullName = String(req.body?.fullName || '').trim();
  const password = String(req.body?.password || '');

  if (!email || !email.includes('@') || !fullName || password.length < 8) {
    res.status(400).json({ error: 'Укажите имя, корректный email и пароль не менее 8 символов.' });
    return;
  }

  const founder: StoredUser = {
    id: makeId('usr'),
    email,
    fullName,
    role: 'founder',
    countryId: 'kz',
    cityId: 'city-atyrau',
    active: true,
    referralCode: makeRefCode(fullName),
    createdAt: new Date().toISOString(),
    weeklyCapacityHours: 40,
    trainingPassed: true,
    trainingScore: 8,
    passwordHash: hashPassword(password),
  };

  db.users.push(founder);
  db.founderInitialized = true;
  const { token } = issueSession(founder, req);
  addAudit(founder, 'auth.setup_founder', 'Первичная инициализация аккаунта основателя.');
  await scheduleSave();

  res.status(201).json({ token, user: sanitizeUser(founder) });
});

app.post('/api/auth/login', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!password) {
    res.status(400).json({ error: 'Введите пароль.' });
    return;
  }

  // Env var FOUNDER_ADMIN_PASSCODE override (if configured in Secrets)
  const envPass = process.env.FOUNDER_ADMIN_PASSCODE?.trim();
  if (envPass && envPass.length >= 6 && password === envPass && (!email || email === 'founder' || db.users.find(u => u.email === email && u.role === 'founder'))) {
    let founder = db.users.find(u => u.role === 'founder');
    if (!founder) {
      founder = {
        id: makeId('usr'),
        email: email && email.includes('@') ? email : 'founder@6ai.local',
        fullName: 'Основатель (CEO)',
        role: 'founder',
        countryId: 'kz',
        cityId: 'city-atyrau',
        active: true,
        referralCode: 'FOUNDER6AI',
        createdAt: new Date().toISOString(),
        weeklyCapacityHours: 40,
        trainingPassed: true,
        trainingScore: 8,
        passwordHash: hashPassword(envPass),
      };
      db.users.push(founder);
      db.founderInitialized = true;
    }
    const { token } = issueSession(founder, req);
    addAudit(founder, 'auth.login', 'Вход основателя по ключу окружения.');
    await scheduleSave();
    res.json({ token, user: sanitizeUser(founder) });
    return;
  }

  if (!email) {
    res.status(400).json({ error: 'Введите email и пароль.' });
    return;
  }

  const user = db.users.find(u => u.email === email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    res.status(401).json({ error: 'Неверный email или пароль.' });
    return;
  }
  if (!user.active) {
    res.status(403).json({ error: 'Ваш аккаунт отключён. Обратитесь к основателю.' });
    return;
  }

  const { token } = issueSession(user, req);
  addAudit(user, 'auth.login', 'Успешный вход в систему.');
  await scheduleSave();
  res.json({ token, user: sanitizeUser(user) });
});

app.post('/api/auth/register-invite', async (req, res) => {
  const code = String(req.body?.code || '').trim().toUpperCase();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const fullName = String(req.body?.fullName || '').trim();
  const password = String(req.body?.password || '');

  if (!code || !email || !email.includes('@') || !fullName || password.length < 8) {
    res.status(400).json({ error: 'Укажите код приглашения, имя, email и пароль (минимум 8 символов).' });
    return;
  }

  const invite = db.invites.find(i => i.code.toUpperCase() === code && !i.usedAt);
  if (!invite) {
    res.status(404).json({ error: 'Приглашение не найдено или уже использовано.' });
    return;
  }
  if (new Date(invite.expiresAt).getTime() <= Date.now()) {
    res.status(410).json({ error: 'Срок действия приглашения истёк.' });
    return;
  }
  if (invite.email && invite.email.toLowerCase() !== email) {
    res.status(403).json({ error: 'Этот код приглашения выдан для другого email.' });
    return;
  }
  if (db.users.some(u => u.email === email)) {
    res.status(409).json({ error: 'Пользователь с таким email уже существует.' });
    return;
  }

  const newUser: StoredUser = {
    id: makeId('usr'),
    email,
    fullName,
    role: invite.role,
    countryId: invite.countryId,
    cityId: invite.cityId,
    active: true,
    referralCode: makeRefCode(fullName),
    createdAt: new Date().toISOString(),
    weeklyCapacityHours: invite.role === 'operations' ? 35 : 20,
    trainingPassed: invite.role === 'operations' || invite.role === 'founder',
    trainingScore: 0,
    passwordHash: hashPassword(password),
  };

  db.users.push(newUser);
  invite.usedAt = new Date().toISOString();
  invite.usedByUserId = newUser.id;
  const { token } = issueSession(newUser, req);
  addAudit(newUser, 'auth.register_invite', `Регистрация по приглашению ${invite.code} с ролью ${invite.role}.`);
  await scheduleSave();

  res.status(201).json({ token, user: sanitizeUser(newUser) });
});

app.post('/api/auth/logout', requireAuth, async (req: AuthedRequest, res) => {
  if (req.authSession) {
    db.sessions = db.sessions.filter(s => s.id !== req.authSession!.id);
    await scheduleSave();
  }
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  res.json({ user: sanitizeUser(req.authUser!) });
});

app.get('/api/auth/sessions', requireAuth, (req: AuthedRequest, res) => {
  const canSeeAll = isLeadership(req.authUser!.role);
  const now = Date.now();
  const active = db.sessions
    .filter(s => new Date(s.expiresAt).getTime() > now)
    .filter(s => canSeeAll || s.userId === req.authUser!.id)
    .map(s => ({
      id: s.id,
      userId: s.userId,
      userName: s.userName,
      role: s.role,
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
      userAgent: s.userAgent,
      isCurrent: s.id === req.authSession!.id,
    }));
  res.json({ sessions: active });
});

app.delete('/api/auth/sessions/:id', requireAuth, async (req: AuthedRequest, res) => {
  const sid = req.params.id;
  const target = db.sessions.find(s => s.id === sid);
  if (!target) {
    res.status(404).json({ error: 'Сессия не найдена.' });
    return;
  }
  if (!isLeadership(req.authUser!.role) && target.userId !== req.authUser!.id) {
    res.status(403).json({ error: 'Нельзя завершить чужую сессию.' });
    return;
  }
  db.sessions = db.sessions.filter(s => s.id !== sid);
  addAudit(req.authUser!, 'auth.revoke_session', `Завершена сессия ${sid} (${target.userName}).`);
  await scheduleSave();
  res.json({ ok: true });
});

// ==========================================
// AUTHENTICATED STATE & LEGACY SYNC
// ==========================================
app.get('/api/state', requireAuth, (req: AuthedRequest, res) => {
  res.json({
    user: sanitizeUser(req.authUser!),
    data: getFilteredStateForUser(req.authUser!),
  });
});

app.post('/api/legacy/sync', requireAuth, requireRoles('founder', 'operations'), async (req: AuthedRequest, res) => {
  const payload = req.body || {};
  createBackupSnapshot('before-legacy-sync');

  const mergeById = (existing: any[], incoming: any[] | undefined) => {
    if (!Array.isArray(incoming) || incoming.length === 0) return { list: existing, added: 0 };
    const map = new Map<string, any>();
    for (const item of existing) if (item?.id) map.set(String(item.id), item);
    let added = 0;
    for (const item of incoming) {
      if (!item?.id) continue;
      const key = String(item.id);
      if (!map.has(key)) added++;
      map.set(key, { ...(map.get(key) || {}), ...item });
    }
    return { list: Array.from(map.values()), added };
  };

  const t = mergeById(db.legacyTasks, payload.tasks);
  const d = mergeById(db.legacyDeals, payload.deals);
  const e = mergeById(db.legacyEvents, payload.events);
  const p = mergeById(db.legacyPartners, payload.partners);
  const a = mergeById(db.legacyAgents, payload.agents);
  const ex = mergeById(db.legacyExpenses, payload.expenses);
  const pb = mergeById(db.legacyPlaybooks, payload.playbooks);
  const lt = mergeById(db.legacyLegalTemplates, payload.legalTemplates);
  const rk = mergeById(db.legacyRisks, payload.risks);

  db.legacyTasks = t.list;
  db.legacyDeals = d.list;
  db.legacyEvents = e.list;
  db.legacyPartners = p.list;
  db.legacyAgents = a.list;
  db.legacyExpenses = ex.list;
  db.legacyPlaybooks = pb.list;
  db.legacyLegalTemplates = lt.list;
  db.legacyRisks = rk.list;

  addAudit(req.authUser!, 'legacy.sync', `Импорт/синхронизация v3 данных: +${t.added} задач, +${d.added} сделок, +${ex.added} расходов, +${e.added} событий.`);
  await scheduleSave();
  res.json({
    ok: true,
    added: { tasks: t.added, deals: d.added, events: e.added, expenses: ex.added, partners: p.added },
    data: getFilteredStateForUser(req.authUser!),
  });
});

// ==========================================
// USERS & INVITES
// ==========================================
app.post('/api/users/invite', requireAuth, requireRoles('founder', 'operations'), async (req: AuthedRequest, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const fullName = String(req.body?.fullName || '').trim();
  const role = String(req.body?.role || 'sales_rep') as SystemRole;
  const cityId = String(req.body?.cityId || 'city-atyrau');
  const countryId = String(req.body?.countryId || 'kz');

  if (role === 'founder' && req.authUser!.role !== 'founder') {
    res.status(403).json({ error: 'Только основатель может приглашать другого основателя.' });
    return;
  }

  const invite: UserInvite = {
    id: makeId('inv'),
    code: crypto.randomBytes(4).toString('hex').toUpperCase(),
    email,
    fullName,
    role,
    cityId,
    countryId,
    createdBy: req.authUser!.fullName,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
  };

  db.invites.unshift(invite);
  addAudit(req.authUser!, 'users.invite', `Создано приглашение ${invite.code} для роли ${role} (${email || 'любой email'}).`);
  await scheduleSave();
  res.status(201).json({ invite });
});

app.patch('/api/users/:id', requireAuth, requireRoles('founder', 'operations'), async (req: AuthedRequest, res) => {
  const target = db.users.find(u => u.id === req.params.id);
  if (!target) {
    res.status(404).json({ error: 'Пользователь не найден.' });
    return;
  }
  if (target.role === 'founder' && req.authUser!.role !== 'founder') {
    res.status(403).json({ error: 'Нельзя изменять аккаунт основателя.' });
    return;
  }
  if (typeof req.body?.active === 'boolean') {
    if (target.id === req.authUser!.id && !req.body.active) {
      res.status(400).json({ error: 'Нельзя отключить собственный аккаунт.' });
      return;
    }
    target.active = req.body.active;
    if (!target.active) {
      db.sessions = db.sessions.filter(s => s.userId !== target.id);
    }
  }
  if (req.body?.role && req.authUser!.role === 'founder') {
    target.role = req.body.role as SystemRole;
  }
  if (req.body?.cityId) target.cityId = String(req.body.cityId);
  if (typeof req.body?.weeklyCapacityHours === 'number') {
    target.weeklyCapacityHours = Math.max(0, Math.min(80, Math.round(req.body.weeklyCapacityHours)));
  }
  if (typeof req.body?.trainingPassed === 'boolean') target.trainingPassed = req.body.trainingPassed;
  addAudit(req.authUser!, 'users.update', `Обновлён пользователь ${target.fullName} (active=${target.active}, role=${target.role}).`);
  await scheduleSave();
  res.json({ user: sanitizeUser(target) });
});

// ==========================================
// PRODUCT FEATURE READINESS
// ==========================================
app.patch('/api/product-features/:id', requireAuth, requireRoles('founder', 'operations'), async (req: AuthedRequest, res) => {
  const feat = db.productFeatures.find(f => f.id === req.params.id);
  if (!feat) {
    res.status(404).json({ error: 'Функция не найдена.' });
    return;
  }
  if (req.body?.status) feat.status = req.body.status;
  if (typeof req.body?.allowedToSell === 'boolean') feat.allowedToSell = req.body.allowedToSell;
  if (typeof req.body?.limitationNote === 'string') feat.limitationNote = req.body.limitationNote;
  feat.lastCheckedAt = new Date().toISOString().slice(0, 10);
  feat.checkedBy = req.authUser!.fullName;
  addAudit(req.authUser!, 'product.feature_update', `${feat.name}: status=${feat.status}, allowedToSell=${feat.allowedToSell}`);
  await scheduleSave();
  res.json({ feature: feat });
});

// ==========================================
// FOUNDER DECISIONS INBOX
// ==========================================
app.post('/api/decisions', requireAuth, async (req: AuthedRequest, res) => {
  const b = req.body || {};
  const title = String(b.title || '').trim();
  if (!title) {
    res.status(400).json({ error: 'Укажите заголовок решения.' });
    return;
  }
  const decision: ExecutiveDecision = {
    id: makeId('dec'),
    title,
    summary: String(b.summary || ''),
    reason: String(b.reason || ''),
    facts: String(b.facts || ''),
    financialImpact: String(b.financialImpact || 'Не оценено'),
    inactionConsequence: String(b.inactionConsequence || ''),
    options: Array.isArray(b.options) && b.options.length ? b.options.map(String) : ['Одобрить', 'Отложить', 'Отклонить'],
    recommendedOption: String(b.recommendedOption || 'Одобрить'),
    ownerName: String(b.ownerName || req.authUser!.fullName),
    ownerRole: (b.ownerRole || req.authUser!.role) as SystemRole,
    dueDate: String(b.dueDate || new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10)),
    priority: (b.priority || 'high') as ExecutiveDecision['priority'],
    status: 'pending',
    category: (b.category || 'product') as ExecutiveDecision['category'],
    isDemo: false,
    createdAt: new Date().toISOString(),
  };
  db.decisions.unshift(decision);
  addNotification({ title: 'Требуется решение', message: title, severity: 'warning', targetRole: 'founder', linkTab: 'hq' });
  addAudit(req.authUser!, 'decision.create', title);
  await scheduleSave();
  res.status(201).json({ decision });
});

app.patch('/api/decisions/:id', requireAuth, requireRoles('founder', 'operations'), async (req: AuthedRequest, res) => {
  const dec = db.decisions.find(d => d.id === req.params.id);
  if (!dec) {
    res.status(404).json({ error: 'Решение не найдено.' });
    return;
  }
  const status = req.body?.status as ExecutiveDecision['status'];
  const note = String(req.body?.decisionNote || '').trim();
  if (status === 'rejected' && !note) {
    res.status(400).json({ error: 'При отказе обязательно укажите причину.' });
    return;
  }
  dec.status = status || dec.status;
  dec.decisionNote = note || dec.decisionNote;
  dec.resolvedAt = new Date().toISOString();
  dec.resolvedBy = req.authUser!.fullName;
  if (req.body?.deferredUntil) dec.deferredUntil = String(req.body.deferredUntil);

  // Auto-create follow-up delegated task when approved or delegated
  if (status === 'approved' || status === 'delegated') {
    const taskId = makeId('dtask');
    dec.linkedTaskId = taskId;
    db.delegatedTasks.unshift({
      id: taskId,
      title: `Исполнить решение: ${dec.title}`,
      goal: dec.summary,
      expectedResult: note || dec.recommendedOption,
      direction: 'Стратегия',
      assigneeName: status === 'delegated' ? String(req.body?.delegateTo || 'Операционный координатор') : dec.ownerName,
      assigneeRole: status === 'delegated' ? 'operations' : dec.ownerRole,
      managerName: req.authUser!.fullName,
      priority: dec.priority === 'critical' ? 'P0' : 'P1',
      dueDate: dec.dueDate,
      estimateMinutes: 45,
      status: 'assigned',
      instructions: `Решение основателя: ${status}. Комментарий: ${note || dec.recommendedOption}`,
      checklist: [{ id: 'c1', title: 'Выполнить и приложить подтверждение', done: false }],
      acceptanceCriteria: 'Результат проверен и подтверждён.',
      history: [{ timestamp: new Date().toISOString(), actor: req.authUser!.fullName, action: `Создано из решения ${dec.id}` }],
      acceptedByAssignee: false,
      createdAt: new Date().toISOString(),
    });
  }

  addAudit(req.authUser!, 'decision.resolve', `${dec.title} → ${dec.status} (${note || 'без комментария'})`);
  await scheduleSave();
  res.json({ decision: dec });
});

// ==========================================
// DELEGATED TASKS
// ==========================================
app.post('/api/delegated-tasks', requireAuth, async (req: AuthedRequest, res) => {
  const b = req.body || {};
  const title = String(b.title || '').trim();
  if (!title) {
    res.status(400).json({ error: 'Укажите название задачи.' });
    return;
  }
  const task: DelegatedTask = {
    id: makeId('dtask'),
    title,
    goal: String(b.goal || ''),
    expectedResult: String(b.expectedResult || ''),
    direction: String(b.direction || 'Операции'),
    assigneeId: b.assigneeId ? String(b.assigneeId) : undefined,
    assigneeName: String(b.assigneeName || req.authUser!.fullName),
    assigneeRole: (b.assigneeRole || req.authUser!.role) as SystemRole,
    backupAssigneeName: b.backupAssigneeName ? String(b.backupAssigneeName) : undefined,
    managerName: req.authUser!.fullName,
    priority: (b.priority || 'P2') as DelegatedTask['priority'],
    dueDate: String(b.dueDate || new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10)),
    estimateMinutes: Math.max(5, Math.min(2400, Number(b.estimateMinutes) || 30)),
    status: 'assigned',
    instructions: String(b.instructions || ''),
    checklist: Array.isArray(b.checklist) ? b.checklist : [],
    acceptanceCriteria: String(b.acceptanceCriteria || 'Подтверждённый результат и комментарий.'),
    nextCheckDate: b.nextCheckDate ? String(b.nextCheckDate) : undefined,
    history: [{ timestamp: new Date().toISOString(), actor: req.authUser!.fullName, action: 'Задача создана и поручена' }],
    acceptedByAssignee: false,
    cityId: b.cityId || req.authUser!.cityId,
    isDemo: false,
    createdAt: new Date().toISOString(),
  };
  db.delegatedTasks.unshift(task);
  addAudit(req.authUser!, 'task.create', `${task.title} → ${task.assigneeName}`);
  await scheduleSave();
  res.status(201).json({ task });
});

app.patch('/api/delegated-tasks/:id', requireAuth, async (req: AuthedRequest, res) => {
  const task = db.delegatedTasks.find(t => t.id === req.params.id);
  if (!task) {
    res.status(404).json({ error: 'Задача не найдена.' });
    return;
  }
  const canEdit = isLeadership(req.authUser!.role) || task.assigneeId === req.authUser!.id || task.assigneeName === req.authUser!.fullName;
  if (!canEdit) {
    res.status(403).json({ error: 'Нельзя изменять чужую задачу.' });
    return;
  }
  const b = req.body || {};
  const changes: string[] = [];
  if (b.status && b.status !== task.status) {
    task.status = b.status;
    changes.push(`статус → ${b.status}`);
  }
  if (typeof b.acceptedByAssignee === 'boolean') {
    task.acceptedByAssignee = b.acceptedByAssignee;
    if (b.acceptedByAssignee && task.status === 'assigned') task.status = 'accepted';
    changes.push(b.acceptedByAssignee ? 'принято в работу' : 'снято принятие');
  }
  if (b.assigneeName && b.assigneeName !== task.assigneeName) {
    task.assigneeName = String(b.assigneeName);
    if (b.assigneeId) task.assigneeId = String(b.assigneeId);
    task.status = 'transferred';
    task.acceptedByAssignee = false;
    changes.push(`передано → ${task.assigneeName}`);
  }
  if (b.dueDate) { task.dueDate = String(b.dueDate); changes.push(`срок → ${task.dueDate}`); }
  if (typeof b.evidenceNote === 'string') task.evidenceNote = b.evidenceNote;
  if (typeof b.delayReason === 'string') task.delayReason = b.delayReason;
  if (typeof b.nextCheckDate === 'string') task.nextCheckDate = b.nextCheckDate;
  if (Array.isArray(b.checklist)) task.checklist = b.checklist;
  if (changes.length) {
    task.history.unshift({ timestamp: new Date().toISOString(), actor: req.authUser!.fullName, action: changes.join(', ') });
  }
  addAudit(req.authUser!, 'task.update', `${task.title}: ${changes.join(', ') || 'чек-лист'}`);
  await scheduleSave();
  res.json({ task });
});

// ==========================================
// TERRITORIES, BUSINESSES & FIELD VISITS
// ==========================================
app.post('/api/businesses', requireAuth, async (req: AuthedRequest, res) => {
  const b = req.body || {};
  const name = String(b.name || '').trim();
  const address = String(b.address || '').trim();
  if (!name) {
    res.status(400).json({ error: 'Укажите название бизнеса.' });
    return;
  }
  const normName = normalizeStr(name);
  const dup = db.businesses.find(
    x => !x.isDemo && normalizeStr(x.name) === normName && x.cityId === (b.cityId || req.authUser!.cityId)
  );
  if (dup) {
    res.status(409).json({ error: `Возможный дубль: «${dup.name}» (${dup.code}) уже есть в этом городе.` });
    return;
  }
  const cityId = String(b.cityId || req.authUser!.cityId || 'city-atyrau');
  const prefix = cityId.replace(/^city-/, '').toUpperCase().slice(0, 3) || 'BIZ';
  const count = db.businesses.filter(x => x.cityId === cityId && !x.isDemo).length + 1;
  const biz: TerritoryBusiness = {
    id: makeId('biz'),
    code: `${prefix}-B${String(count).padStart(3, '0')}`,
    name,
    countryId: String(b.countryId || 'kz'),
    regionId: String(b.regionId || cityId.replace(/^city-/, '')),
    cityId,
    district: String(b.district || 'Центр'),
    microdistrict: b.microdistrict ? String(b.microdistrict) : undefined,
    niche: String(b.niche || 'Услуги'),
    branchesCount: Math.max(1, Number(b.branchesCount) || 1),
    address,
    publicSource: String(b.publicSource || 'Ручной ввод'),
    verifiedAt: new Date().toISOString().slice(0, 10),
    status: (b.status || 'prospect') as TerritoryBusiness['status'],
    assignedRepId: b.assignedRepId || (req.authUser!.role === 'sales_rep' ? req.authUser!.id : undefined),
    assignedRepName: b.assignedRepName || (req.authUser!.role === 'sales_rep' ? req.authUser!.fullName : undefined),
    notes: String(b.notes || ''),
    isDemo: false,
  };
  db.businesses.unshift(biz);
  addAudit(req.authUser!, 'business.create', `${biz.code} ${biz.name}`);
  await scheduleSave();
  res.status(201).json({ business: biz });
});

app.post('/api/businesses/import-csv', requireAuth, requireRoles('founder', 'operations', 'city_partner'), async (req: AuthedRequest, res) => {
  const rows: any[] = Array.isArray(req.body?.rows) ? req.body.rows : [];
  if (!rows.length) {
    res.status(400).json({ error: 'Список строк пуст.' });
    return;
  }
  let added = 0;
  let skippedDuplicates = 0;
  const cityId = String(req.body?.cityId || req.authUser!.cityId || 'city-atyrau');
  const prefix = cityId.replace(/^city-/, '').toUpperCase().slice(0, 3) || 'BIZ';

  for (const r of rows.slice(0, 300)) {
    const name = String(r.name || '').trim();
    if (!name) continue;
    const exists = db.businesses.find(x => !x.isDemo && x.cityId === cityId && normalizeStr(x.name) === normalizeStr(name));
    if (exists) {
      skippedDuplicates++;
      continue;
    }
    const idx = db.businesses.filter(x => x.cityId === cityId && !x.isDemo).length + 1;
    db.businesses.push({
      id: makeId('biz'),
      code: `${prefix}-B${String(idx).padStart(3, '0')}`,
      name,
      countryId: 'kz',
      regionId: cityId.replace(/^city-/, ''),
      cityId,
      district: String(r.district || 'Центр'),
      niche: String(r.niche || 'Услуги'),
      branchesCount: Math.max(1, Number(r.branchesCount) || 1),
      address: String(r.address || ''),
      publicSource: String(r.publicSource || 'CSV импорт'),
      verifiedAt: new Date().toISOString().slice(0, 10),
      status: 'prospect',
      notes: String(r.notes || ''),
      isDemo: false,
    });
    added++;
  }
  addAudit(req.authUser!, 'business.import_csv', `Импорт CSV: добавлено ${added}, дублей пропущено ${skippedDuplicates}.`);
  await scheduleSave();
  res.json({ ok: true, added, skippedDuplicates });
});

app.patch('/api/businesses/:id', requireAuth, async (req: AuthedRequest, res) => {
  const biz = db.businesses.find(x => x.id === req.params.id);
  if (!biz) {
    res.status(404).json({ error: 'Точка бизнеса не найдена.' });
    return;
  }
  if (!isLeadership(req.authUser!.role) && req.authUser!.role !== 'city_partner' && biz.assignedRepId && biz.assignedRepId !== req.authUser!.id) {
    res.status(403).json({ error: 'Эта точка закреплена за другим торговым представителем.' });
    return;
  }
  const b = req.body || {};
  if (b.status) biz.status = b.status;
  if (typeof b.assignedRepId === 'string') biz.assignedRepId = b.assignedRepId;
  if (typeof b.assignedRepName === 'string') biz.assignedRepName = b.assignedRepName;
  if (typeof b.nextContactDate === 'string') biz.nextContactDate = b.nextContactDate;
  if (typeof b.refusalReason === 'string') biz.refusalReason = b.refusalReason;
  if (typeof b.notes === 'string') biz.notes = b.notes;
  addAudit(req.authUser!, 'business.update', `${biz.code}: status=${biz.status}`);
  await scheduleSave();
  res.json({ business: biz });
});

app.post('/api/visits', requireAuth, async (req: AuthedRequest, res) => {
  const b = req.body || {};
  const biz = db.businesses.find(x => x.id === b.businessId);
  if (!biz) {
    res.status(404).json({ error: 'Бизнес не найден.' });
    return;
  }
  const outcome = b.outcome as FieldVisit['outcome'];
  const visit: FieldVisit = {
    id: makeId('vis'),
    businessId: biz.id,
    businessName: biz.name,
    repId: req.authUser!.id,
    repName: req.authUser!.fullName,
    date: new Date().toISOString().slice(0, 10),
    outcome,
    nextStepDate: b.nextStepDate ? String(b.nextStepDate) : undefined,
    note: String(b.note || ''),
    refusalReason: b.refusalReason ? String(b.refusalReason) : undefined,
    isDemo: biz.isDemo,
    createdAt: new Date().toISOString(),
  };
  db.visits.unshift(visit);
  biz.lastVisitAt = visit.date;
  if (visit.nextStepDate) biz.nextContactDate = visit.nextStepDate;

  if (outcome === 'demo_done') biz.status = 'demo_done';
  else if (outcome === 'interested') biz.status = 'interested';
  else if (outcome === 'pilot_requested' || outcome === 'handoff_implementer') biz.status = 'pilot';
  else if (outcome === 'refused') { biz.status = 'refused'; biz.refusalReason = visit.refusalReason; }
  else if (outcome === 'return_later') biz.status = 'followup';
  else biz.status = 'visited';

  // Auto-create follow-up task (Automation #4)
  if (['demo_done', 'interested', 'pilot_requested', 'return_later', 'demo_scheduled'].includes(outcome)) {
    db.delegatedTasks.unshift({
      id: makeId('dtask'),
      title: `Следующий шаг: ${biz.name} (${outcome})`,
      goal: 'Довести клиента до пилота или зафиксировать решение.',
      expectedResult: 'Обновлённый статус точки и дата следующего контакта.',
      direction: 'Продажи',
      assigneeId: req.authUser!.id,
      assigneeName: req.authUser!.fullName,
      assigneeRole: req.authUser!.role,
      managerName: 'Система',
      priority: outcome === 'pilot_requested' ? 'P0' : 'P1',
      dueDate: visit.nextStepDate || new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
      estimateMinutes: 20,
      status: 'assigned',
      instructions: visit.note || 'Связаться по итогам визита.',
      checklist: [{ id: 'f1', title: 'Выполнить повторный контакт', done: false }],
      acceptanceCriteria: 'Зафиксирован результат в карточке визита.',
      history: [{ timestamp: new Date().toISOString(), actor: 'Система', action: 'Авто-создано после визита' }],
      acceptedByAssignee: false,
      cityId: biz.cityId,
      isDemo: biz.isDemo,
      createdAt: new Date().toISOString(),
    });
    bumpAutomation(4, `Создан follow-up для ${biz.name}`);
  }

  // Auto-create onboarding project when handoff or pilot requested (Automation #5)
  if ((outcome === 'pilot_requested' || outcome === 'handoff_implementer') && !db.onboardingProjects.some(p => p.businessCode === biz.code)) {
    db.onboardingProjects.unshift({
      id: makeId('onb'),
      businessCode: biz.code,
      businessName: biz.name,
      cityId: biz.cityId,
      niche: biz.niche,
      tariffName: String(b.tariffName || 'Бизнес'),
      implementerName: 'Не назначен',
      status: 'preparing',
      steps: [
        'Проверить тариф', 'Получить данные бизнеса', 'Согласовать услуги/товары', 'Проверить прайс-лист',
        'Настроить график', 'Подготовить инфо о бизнесе', 'Подготовить FAQ', 'Настроить правила записи',
        'Подключить канал', 'Проверить RU', 'Проверить KZ', 'Проверить цены', 'Проверить слоты',
        'Проверить подтверждение', 'Проверить передачу человеку', 'Проверить кабинет', 'Обучить клиента',
        'Подтверждение готовности', 'Запустить', 'Последующая проверка',
      ].map((title, i) => ({ id: i + 1, title, done: false })),
      day1Checked: false, day3Checked: false, day7Checked: false,
      healthStatus: 'healthy', setupFeePaidKZT: 0, acceptedByClient: false, isDemo: biz.isDemo,
      createdAt: new Date().toISOString(),
    });
    bumpAutomation(5, `Создан проект внедрения для ${biz.name}`);
  }

  addAudit(req.authUser!, 'visit.create', `${biz.code} ${biz.name} → ${outcome}`);
  await scheduleSave();
  res.status(201).json({ visit, business: biz });
});

// ==========================================
// ATTRIBUTION PROTECTION & DISPUTES
// ==========================================
app.post('/api/attributions/confirm', requireAuth, async (req: AuthedRequest, res) => {
  const b = req.body || {};
  const businessName = String(b.businessName || '').trim();
  const refCode = String(b.refCode || req.authUser!.referralCode || '').trim().toUpperCase();
  if (!businessName || !refCode) {
    res.status(400).json({ error: 'Укажите название бизнеса и реферальный код.' });
    return;
  }

  // Block hijacking: check if already protected by another owner within 30 days
  const normBiz = normalizeStr(businessName);
  const now = Date.now();
  const existing = db.attributions.find(
    a =>
      a.businessName &&
      normalizeStr(a.businessName) === normBiz &&
      a.status === 'protected' &&
      a.protectionExpiresAt &&
      new Date(a.protectionExpiresAt).getTime() > now
  );

  if (existing && existing.refCode !== refCode) {
    const dispute: CommissionDispute = {
      id: makeId('dsp'),
      businessName,
      createdBy: req.authUser!.fullName,
      reason: `Конфликт закрепления: бизнес уже защищён за ${existing.ownerName} (код ${existing.refCode}) до ${existing.protectionExpiresAt?.slice(0, 10)}. Новый запрос: ${refCode}.`,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    db.disputes.unshift(dispute);
    addAudit(req.authUser!, 'attribution.conflict', dispute.reason);
    await scheduleSave();
    res.status(409).json({ error: 'Бизнес уже закреплён за другим партнёром. Создан спор для ручной проверки.', dispute });
    return;
  }

  const expires = new Date(now + db.commissionPlan.protectionDays * 86400000);
  const record: AttributionRecord = {
    id: makeId('attr'),
    refCode,
    niche: String(b.niche || 'general'),
    ownerUserId: req.authUser!.id,
    ownerName: req.authUser!.fullName,
    cityId: req.authUser!.cityId,
    campaign: 'manual-confirm',
    businessName,
    clickedAt: new Date().toISOString(),
    confirmedLeadAt: new Date().toISOString(),
    protectionExpiresAt: expires.toISOString(),
    status: 'protected',
  };
  db.attributions.unshift(record);
  addAudit(req.authUser!, 'attribution.protect', `${businessName} защищён за ${refCode} до ${expires.toISOString().slice(0, 10)}`);
  await scheduleSave();
  res.status(201).json({ attribution: record });
});

// ==========================================
// ONBOARDING PROJECTS
// ==========================================
app.post('/api/onboarding', requireAuth, requireRoles('founder', 'operations', 'implementer', 'sales_rep', 'city_partner'), async (req: AuthedRequest, res) => {
  const b = req.body || {};
  const businessName = String(b.businessName || '').trim();
  if (!businessName) {
    res.status(400).json({ error: 'Укажите название бизнеса.' });
    return;
  }
  const project: OnboardingProject = {
    id: makeId('onb'),
    businessCode: String(b.businessCode || `PRJ-${Date.now().toString(36).slice(-4).toUpperCase()}`),
    businessName,
    cityId: String(b.cityId || req.authUser!.cityId || 'city-atyrau'),
    niche: String(b.niche || 'Услуги'),
    tariffName: String(b.tariffName || 'Бизнес'),
    implementerId: b.implementerId ? String(b.implementerId) : undefined,
    implementerName: String(b.implementerName || 'Не назначен'),
    status: 'preparing',
    steps: [
      'Проверить тариф', 'Получить данные бизнеса', 'Согласовать услуги/товары', 'Проверить прайс-лист',
      'Настроить график', 'Подготовить инфо о бизнесе', 'Подготовить FAQ', 'Настроить правила записи',
      'Подключить канал', 'Проверить RU', 'Проверить KZ', 'Проверить цены', 'Проверить слоты',
      'Проверить подтверждение', 'Проверить передачу человеку', 'Проверить кабинет', 'Обучить клиента',
      'Подтверждение готовности', 'Запустить', 'Последующая проверка',
    ].map((title, i) => ({ id: i + 1, title, done: false })),
    day1Checked: false, day3Checked: false, day7Checked: false,
    healthStatus: 'healthy', setupFeePaidKZT: 0, acceptedByClient: false, isDemo: false,
    createdAt: new Date().toISOString(),
  };
  db.onboardingProjects.unshift(project);
  addAudit(req.authUser!, 'onboarding.create', project.businessName);
  await scheduleSave();
  res.status(201).json({ project });
});

app.patch('/api/onboarding/:id', requireAuth, async (req: AuthedRequest, res) => {
  const proj = db.onboardingProjects.find(p => p.id === req.params.id);
  if (!proj) {
    res.status(404).json({ error: 'Проект внедрения не найден.' });
    return;
  }
  const b = req.body || {};
  if (Array.isArray(b.steps)) proj.steps = b.steps;
  if (b.status) proj.status = b.status;
  if (typeof b.day1Checked === 'boolean') proj.day1Checked = b.day1Checked;
  if (typeof b.day3Checked === 'boolean') proj.day3Checked = b.day3Checked;
  if (typeof b.day7Checked === 'boolean') proj.day7Checked = b.day7Checked;
  if (typeof b.firstUsefulResultType === 'string') {
    proj.firstUsefulResultType = b.firstUsefulResultType;
    if (!proj.firstUsefulResultAt && b.firstUsefulResultType.trim()) {
      proj.firstUsefulResultAt = new Date().toISOString();
    }
  }
  if (typeof b.pilotStartedAt === 'string') proj.pilotStartedAt = b.pilotStartedAt;
  if (typeof b.renewalDate === 'string') proj.renewalDate = b.renewalDate;
  if (b.healthStatus) {
    proj.healthStatus = b.healthStatus;
    if (b.healthStatus === 'no_result_48h' || b.healthStatus === 'at_risk') {
      bumpAutomation(9, `Сигнал удержания по ${proj.businessName}`);
    }
  }
  if (typeof b.acceptedByClient === 'boolean') proj.acceptedByClient = b.acceptedByClient;
  if (typeof b.implementerName === 'string') proj.implementerName = b.implementerName;
  if (typeof b.implementerId === 'string') proj.implementerId = b.implementerId;
  addAudit(req.authUser!, 'onboarding.update', `${proj.businessName}: status=${proj.status}, health=${proj.healthStatus}`);
  await scheduleSave();
  res.json({ project: proj });
});

// ==========================================
// COMMISSION PLAN, PAYMENTS, REFUNDS & PAYOUTS
// ==========================================
app.patch('/api/commission-plan', requireAuth, requireRoles('founder'), async (req: AuthedRequest, res) => {
  const b = req.body || {};
  const next: CommissionPlanConfig = {
    ...db.commissionPlan,
    paymentFeePercent: Math.max(0, Math.min(15, Number(b.paymentFeePercent ?? db.commissionPlan.paymentFeePercent))),
    salesRepPercent: Math.max(0, Math.min(25, Number(b.salesRepPercent ?? db.commissionPlan.salesRepPercent))),
    salesRepMonths: Math.max(1, Math.min(36, Math.round(Number(b.salesRepMonths ?? db.commissionPlan.salesRepMonths)))),
    cityPartnerSoloPercent: Math.max(0, Math.min(15, Number(b.cityPartnerSoloPercent ?? db.commissionPlan.cityPartnerSoloPercent))),
    cityPartnerWithCountryPercent: Math.max(0, Math.min(15, Number(b.cityPartnerWithCountryPercent ?? db.commissionPlan.cityPartnerWithCountryPercent))),
    countryPartnerPercent: Math.max(0, Math.min(10, Number(b.countryPartnerPercent ?? db.commissionPlan.countryPartnerPercent))),
    maxNetworkPercent: Math.max(5, Math.min(35, Number(b.maxNetworkPercent ?? db.commissionPlan.maxNetworkPercent))),
    referralPercent: Math.max(0, Math.min(25, Number(b.referralPercent ?? db.commissionPlan.referralPercent))),
    referralMonths: Math.max(1, Math.min(12, Math.round(Number(b.referralMonths ?? db.commissionPlan.referralMonths)))),
    implementerSetupPercent: Math.max(0, Math.min(90, Number(b.implementerSetupPercent ?? db.commissionPlan.implementerSetupPercent))),
    protectionDays: Math.max(7, Math.min(90, Math.round(Number(b.protectionDays ?? db.commissionPlan.protectionDays)))),
    holdDays: Math.max(0, Math.min(60, Math.round(Number(b.holdDays ?? db.commissionPlan.holdDays)))),
    directCostPerClientKZT: Math.max(0, Math.round(Number(b.directCostPerClientKZT ?? db.commissionPlan.directCostPerClientKZT))),
    approvedByFounder: typeof b.approvedByFounder === 'boolean' ? b.approvedByFounder : db.commissionPlan.approvedByFounder,
    updatedAt: new Date().toISOString().slice(0, 10),
    version: `v-${new Date().toISOString().slice(0, 10)}-${crypto.randomBytes(2).toString('hex')}`,
  };

  if (next.salesRepPercent + next.cityPartnerSoloPercent > next.maxNetworkPercent) {
    res.status(400).json({ error: `Сумма ставок (торговый + город) превышает лимит сети ${next.maxNetworkPercent}%.` });
    return;
  }
  if (next.salesRepPercent + next.cityPartnerWithCountryPercent + next.countryPartnerPercent > next.maxNetworkPercent) {
    res.status(400).json({ error: `Сумма ставок (торговый + город + страна) превышает лимит сети ${next.maxNetworkPercent}%.` });
    return;
  }

  db.commissionPlan = next;
  addAudit(req.authUser!, 'commission_plan.update', `Версия ${next.version}, approved=${next.approvedByFounder}`);
  await scheduleSave();
  res.json({ commissionPlan: next });
});

app.post('/api/payments', requireAuth, requireRoles('founder', 'operations', 'finance'), async (req: AuthedRequest, res) => {
  const b = req.body || {};
  const externalPaymentId = String(b.externalPaymentId || '').trim();
  if (externalPaymentId) {
    const dup = db.payments.find(p => p.externalPaymentId && p.externalPaymentId === externalPaymentId);
    if (dup) {
      res.status(409).json({
        error: `Платёж с идентификатором ${externalPaymentId} уже зарегистрирован. Двойное начисление заблокировано.`,
        payment: dup,
      });
      return;
    }
  }

  const businessName = String(b.businessName || '').trim();
  const grossAmountKZT = Math.max(0, Math.round(Number(b.grossAmountKZT) || 0));
  if (!businessName || grossAmountKZT <= 0) {
    res.status(400).json({ error: 'Укажите бизнес и положительную сумму оплаты.' });
    return;
  }

  const scheme = (['sales_only', 'sales_city', 'sales_city_country', 'referral'].includes(b.scheme)
    ? b.scheme
    : 'sales_only') as SubscriptionPayment['scheme'];
  const pilotOffsetKZT = Math.max(0, Math.round(Number(b.pilotOffsetKZT) || 0));
  const setupFeeKZT = Math.max(0, Math.round(Number(b.setupFeeKZT) || 0));
  const paymentFeeKZT = typeof b.overridePaymentFeeKZT === 'number'
    ? Math.max(0, Math.round(b.overridePaymentFeeKZT))
    : floorKzt((grossAmountKZT * db.commissionPlan.paymentFeePercent) / 100);

  // Server-authoritative recalculation (never trust client commission amounts)
  const calc = calculateUnitEconomics({
    grossAmountKZT,
    pilotOffsetKZT,
    refundedAmountKZT: 0,
    paymentFeePercent: db.commissionPlan.paymentFeePercent,
    overridePaymentFeeKZT: paymentFeeKZT,
    scheme,
    plan: db.commissionPlan,
    setupFeeKZT,
  });

  const paidAt = String(b.paidAt || new Date().toISOString().slice(0, 10));
  const availableAt = new Date(new Date(paidAt).getTime() + db.commissionPlan.holdDays * 86400000).toISOString().slice(0, 10);

  const payment: SubscriptionPayment = {
    id: makeId('pay'),
    externalPaymentId: externalPaymentId || undefined,
    businessCode: String(b.businessCode || `BIZ-${Date.now().toString(36).slice(-4).toUpperCase()}`),
    businessName,
    cityId: String(b.cityId || 'city-atyrau'),
    countryId: String(b.countryId || 'kz'),
    tariffName: String(b.tariffName || 'Бизнес'),
    billingMonth: Math.max(1, Math.min(36, Math.round(Number(b.billingMonth) || 1))),
    grossAmountKZT,
    pilotOffsetKZT,
    refundedAmountKZT: 0,
    paymentFeeKZT: calc.paymentFeeKZT,
    commissionBaseKZT: calc.commissionBaseKZT,
    setupFeeKZT,
    scheme,
    salesRepId: b.salesRepId || undefined,
    salesRepName: b.salesRepName || undefined,
    cityPartnerId: b.cityPartnerId || undefined,
    cityPartnerName: b.cityPartnerName || undefined,
    countryPartnerId: b.countryPartnerId || undefined,
    countryPartnerName: b.countryPartnerName || undefined,
    referralPartnerId: b.referralPartnerId || undefined,
    referralPartnerName: b.referralPartnerName || undefined,
    implementerId: b.implementerId || undefined,
    implementerName: b.implementerName || undefined,
    status: 'confirmed',
    paidAt,
    availableAt,
    verifiedBy: req.authUser!.fullName,
    planVersion: db.commissionPlan.version,
    isDemo: Boolean(b.isDemo),
  };

  const entries = buildCommissionEntriesForPayment(payment, db.commissionPlan, payment.id);
  db.payments.unshift(payment);
  db.commissionEntries.unshift(...entries);
  bumpAutomation(7, `Начислено ${entries.length} записей по оплате ${payment.businessName} (${grossAmountKZT} ₸)`);
  addAudit(req.authUser!, 'payment.confirm', `${payment.businessName}: ${grossAmountKZT} ₸, комиссия ${calc.paymentFeeKZT} ₸, база ${calc.commissionBaseKZT} ₸, записей ${entries.length}`);
  await scheduleSave();
  res.status(201).json({ payment, entries, breakdown: calc });
});

app.post('/api/payments/:id/refund', requireAuth, requireRoles('founder', 'finance'), async (req: AuthedRequest, res) => {
  const payment = db.payments.find(p => p.id === req.params.id);
  if (!payment) {
    res.status(404).json({ error: 'Платёж не найден.' });
    return;
  }
  const addRefund = Math.max(0, Math.round(Number(req.body?.refundAmountKZT) || 0));
  if (addRefund <= 0) {
    res.status(400).json({ error: 'Укажите сумму возврата больше 0 ₸.' });
    return;
  }
  const reason = String(req.body?.reason || 'Возврат клиенту').trim();

  const prevTotalRefund = payment.refundedAmountKZT;
  const newTotalRefund = Math.min(payment.grossAmountKZT, prevTotalRefund + addRefund);

  const prevBreakdown = calculateUnitEconomics({
    grossAmountKZT: payment.grossAmountKZT,
    refundedAmountKZT: prevTotalRefund,
    pilotOffsetKZT: payment.pilotOffsetKZT,
    paymentFeePercent: db.commissionPlan.paymentFeePercent,
    overridePaymentFeeKZT: payment.paymentFeeKZT,
    scheme: payment.scheme,
    plan: db.commissionPlan,
  });

  const nextBreakdown = calculateUnitEconomics({
    grossAmountKZT: payment.grossAmountKZT,
    refundedAmountKZT: newTotalRefund,
    pilotOffsetKZT: payment.pilotOffsetKZT,
    paymentFeePercent: db.commissionPlan.paymentFeePercent,
    overridePaymentFeeKZT: payment.paymentFeeKZT,
    scheme: payment.scheme,
    plan: db.commissionPlan,
  });

  payment.refundedAmountKZT = newTotalRefund;
  payment.commissionBaseKZT = nextBreakdown.commissionBaseKZT;
  payment.status = newTotalRefund >= payment.grossAmountKZT ? 'refunded' : 'partially_refunded';

  const adjustments: CommissionEntry[] = [];
  const rolePairs: Array<[CommissionEntry['recipientRole'], string | undefined, string | undefined, number, number, number]> = [
    ['sales_rep', payment.salesRepId, payment.salesRepName, db.commissionPlan.salesRepPercent, prevBreakdown.salesRepKZT, nextBreakdown.salesRepKZT],
    ['city_partner', payment.cityPartnerId, payment.cityPartnerName, payment.scheme === 'sales_city' ? db.commissionPlan.cityPartnerSoloPercent : db.commissionPlan.cityPartnerWithCountryPercent, prevBreakdown.cityPartnerKZT, nextBreakdown.cityPartnerKZT],
    ['country_partner', payment.countryPartnerId, payment.countryPartnerName, db.commissionPlan.countryPartnerPercent, prevBreakdown.countryPartnerKZT, nextBreakdown.countryPartnerKZT],
    ['referral_partner', payment.referralPartnerId, payment.referralPartnerName, db.commissionPlan.referralPercent, prevBreakdown.referralPartnerKZT, nextBreakdown.referralPartnerKZT],
  ];

  for (const [role, recId, recName, rate, prevAmt, nextAmt] of rolePairs) {
    const delta = nextAmt - prevAmt; // negative or 0
    if (delta !== 0 && recName) {
      const adj: CommissionEntry = {
        id: makeId('cadj'),
        paymentId: payment.id,
        businessCode: payment.businessCode,
        businessName: payment.businessName,
        tariffName: payment.tariffName,
        billingPeriodLabel: `Корректировка возврата`,
        recipientId: recId || role,
        recipientName: recName,
        recipientRole: role,
        grossAmountKZT: payment.grossAmountKZT,
        feeKZT: payment.paymentFeeKZT,
        baseKZT: nextBreakdown.commissionBaseKZT,
        ratePercent: rate,
        amountKZT: delta,
        status: 'adjustment',
        availableAt: new Date().toISOString().slice(0, 10),
        planVersion: payment.planVersion,
        note: `Возврат ${addRefund} ₸ (${reason}). Пересчитано: ${prevAmt} → ${nextAmt} ₸.`,
        isAdjustment: true,
        isDemo: payment.isDemo,
        createdAt: new Date().toISOString(),
      };
      adjustments.push(adj);
      db.commissionEntries.unshift(adj);
    }
  }

  addAudit(req.authUser!, 'payment.refund', `${payment.businessName}: возврат +${addRefund} ₸ (всего ${newTotalRefund} ₸), корректировок: ${adjustments.length}`);
  await scheduleSave();
  res.json({ payment, adjustments, breakdown: nextBreakdown });
});

app.patch('/api/commissions/:id', requireAuth, requireRoles('founder', 'finance'), async (req: AuthedRequest, res) => {
  const entry = db.commissionEntries.find(c => c.id === req.params.id);
  if (!entry) {
    res.status(404).json({ error: 'Запись начисления не найдена.' });
    return;
  }
  const nextStatus = req.body?.status as CommissionEntry['status'];
  // Self-approval guard!
  if ((nextStatus === 'approved' || nextStatus === 'paid' || nextStatus === 'payable') && entry.recipientId === req.authUser!.id) {
    res.status(403).json({ error: 'Запрещено самостоятельно утверждать или выплачивать собственное вознаграждение.' });
    return;
  }
  if ((nextStatus === 'approved' || nextStatus === 'paid') && !entry.isDemo && !db.commissionPlan.approvedByFounder) {
    res.status(400).json({ error: 'Сначала основатель должен утвердить партнёрский план вознаграждений.' });
    return;
  }
  if (nextStatus) entry.status = nextStatus;
  if (nextStatus === 'approved') entry.approvedBy = req.authUser!.fullName;
  if (nextStatus === 'paid') entry.paidAt = new Date().toISOString().slice(0, 10);
  if (typeof req.body?.note === 'string') entry.note = req.body.note;
  if (typeof req.body?.disputeReason === 'string') entry.disputeReason = req.body.disputeReason;
  addAudit(req.authUser!, 'commission.update', `${entry.id} (${entry.recipientName}): ${entry.amountKZT} ₸ → ${entry.status}`);
  await scheduleSave();
  res.json({ entry });
});

app.post('/api/disputes', requireAuth, async (req: AuthedRequest, res) => {
  const reason = String(req.body?.reason || '').trim();
  const businessName = String(req.body?.businessName || '').trim();
  if (!reason || !businessName) {
    res.status(400).json({ error: 'Укажите бизнес и причину спора.' });
    return;
  }
  const dispute: CommissionDispute = {
    id: makeId('dsp'),
    entryId: req.body?.entryId ? String(req.body.entryId) : undefined,
    businessName,
    createdBy: req.authUser!.fullName,
    reason,
    status: 'open',
    createdAt: new Date().toISOString(),
  };
  db.disputes.unshift(dispute);
  addNotification({ title: 'Новый спор по комиссии/атрибуции', message: `${businessName}: ${reason}`, severity: 'warning', targetRole: 'founder', linkTab: 'commissions' });
  addAudit(req.authUser!, 'dispute.create', `${businessName}: ${reason}`);
  await scheduleSave();
  res.status(201).json({ dispute });
});

app.patch('/api/disputes/:id', requireAuth, requireRoles('founder', 'operations', 'finance'), async (req: AuthedRequest, res) => {
  const d = db.disputes.find(x => x.id === req.params.id);
  if (!d) {
    res.status(404).json({ error: 'Спор не найден.' });
    return;
  }
  if (req.body?.status) d.status = req.body.status;
  if (typeof req.body?.resolution === 'string') d.resolution = req.body.resolution;
  addAudit(req.authUser!, 'dispute.resolve', `${d.id} → ${d.status}`);
  await scheduleSave();
  res.json({ dispute: d });
});

// ==========================================
// PARTNER APPLICATIONS & ACADEMY
// ==========================================
app.patch('/api/partner-applications/:id', requireAuth, requireRoles('founder', 'operations', 'city_partner'), async (req: AuthedRequest, res) => {
  const appRec = db.partnerApplications.find(a => a.id === req.params.id);
  if (!appRec) {
    res.status(404).json({ error: 'Заявка не найдена.' });
    return;
  }
  if (req.body?.status) appRec.status = req.body.status;
  if (typeof req.body?.notes === 'string') appRec.notes = req.body.notes;
  if (typeof req.body?.assigneeName === 'string') appRec.assigneeName = req.body.assigneeName;
  let generatedInvite: UserInvite | undefined;
  if (req.body?.generateInvite) {
    const roleMap: Record<string, SystemRole> = {
      referral: 'referral_partner',
      sales_rep: 'sales_rep',
      implementer: 'implementer',
      city_partner: 'city_partner',
      country_partner: 'country_partner',
    };
    generatedInvite = {
      id: makeId('inv'),
      code: crypto.randomBytes(4).toString('hex').toUpperCase(),
      email: appRec.contactMethod.includes('@') ? appRec.contactMethod.toLowerCase() : '',
      fullName: appRec.fullName,
      role: roleMap[appRec.format] || 'sales_rep',
      countryId: 'kz',
      cityId: `city-${normalizeStr(appRec.city).replace(/\s+/g, '-') || 'atyrau'}`,
      createdBy: req.authUser!.fullName,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
    };
    db.invites.unshift(generatedInvite);
    bumpAutomation(2, `Сгенерировано приглашение ${generatedInvite.code} для ${appRec.fullName}`);
  }
  addAudit(req.authUser!, 'partner_app.update', `${appRec.fullName} → ${appRec.status}`);
  await scheduleSave();
  res.json({ application: appRec, invite: generatedInvite });
});

app.post('/api/academy/progress', requireAuth, async (req: AuthedRequest, res) => {
  const b = req.body || {};
  const targetUserId = isLeadership(req.authUser!.role) && b.userId ? String(b.userId) : req.authUser!.id;
  const existing: AcademyProgress = db.academyProgress[targetUserId] || {
    userId: targetUserId,
    completedLessonIds: [],
    quizScores: {},
    rubricScores: { audienceUnderstanding: 0, demoAccuracy: 0, objectionHandling: 0, nextStepClosing: 0 },
    soloDemosDone: 0,
    approvedForWork: false,
    updatedAt: new Date().toISOString(),
  };

  if (Array.isArray(b.completedLessonIds)) existing.completedLessonIds = b.completedLessonIds.map(String);
  if (b.quizScores && typeof b.quizScores === 'object') existing.quizScores = { ...existing.quizScores, ...b.quizScores };
  if (b.rubricScores && isLeadership(req.authUser!.role)) {
    const rs = b.rubricScores;
    existing.rubricScores = {
      audienceUnderstanding: Math.max(0, Math.min(2, Number(rs.audienceUnderstanding) || 0)),
      demoAccuracy: Math.max(0, Math.min(2, Number(rs.demoAccuracy) || 0)),
      objectionHandling: Math.max(0, Math.min(2, Number(rs.objectionHandling) || 0)),
      nextStepClosing: Math.max(0, Math.min(2, Number(rs.nextStepClosing) || 0)),
    };
  }
  if (typeof b.soloDemosDone === 'number') existing.soloDemosDone = Math.max(0, Math.min(100, Math.round(b.soloDemosDone)));
  const totalRubric = existing.rubricScores.audienceUnderstanding + existing.rubricScores.demoAccuracy + existing.rubricScores.objectionHandling + existing.rubricScores.nextStepClosing;

  if (typeof b.approvedForWork === 'boolean' && isLeadership(req.authUser!.role)) {
    if (b.approvedForWork && (totalRubric < 6 || existing.soloDemosDone < 2)) {
      res.status(400).json({ error: `Для допуска нужно ≥ 6/8 баллов по рубрике (сейчас ${totalRubric}/8) и ≥ 2 самостоятельных демо (сейчас ${existing.soloDemosDone}).` });
      return;
    }
    existing.approvedForWork = b.approvedForWork;
    existing.approvedBy = req.authUser!.fullName;
    const u = db.users.find(x => x.id === targetUserId);
    if (u) {
      u.trainingPassed = b.approvedForWork;
      u.trainingScore = totalRubric;
    }
  }
  existing.updatedAt = new Date().toISOString();
  db.academyProgress[targetUserId] = existing;
  addAudit(req.authUser!, 'academy.update', `userId=${targetUserId}, rubric=${totalRubric}/8, demos=${existing.soloDemosDone}, approved=${existing.approvedForWork}`);
  await scheduleSave();
  res.json({ progress: existing });
});

// ==========================================
// HIRING, CITIES & COUNTRIES
// ==========================================
app.post('/api/candidates', requireAuth, requireRoles('founder', 'operations', 'city_partner'), async (req: AuthedRequest, res) => {
  const b = req.body || {};
  const fullName = String(b.fullName || '').trim();
  if (!fullName) { res.status(400).json({ error: 'Укажите имя кандидата.' }); return; }
  const cand: HiringCandidate = {
    id: makeId('cnd'),
    fullName,
    roleTitle: String(b.roleTitle || 'Торговый представитель'),
    city: String(b.city || 'Атырау'),
    stage: (b.stage || 'responses') as HiringCandidate['stage'],
    channel: String(b.channel || 'Рекомендация'),
    contact: String(b.contact || ''),
    notes: String(b.notes || ''),
    isDemo: false,
    createdAt: new Date().toISOString(),
  };
  db.candidates.unshift(cand);
  addAudit(req.authUser!, 'candidate.create', `${cand.fullName} (${cand.roleTitle})`);
  await scheduleSave();
  res.status(201).json({ candidate: cand });
});

app.patch('/api/candidates/:id', requireAuth, requireRoles('founder', 'operations', 'city_partner'), async (req: AuthedRequest, res) => {
  const cand = db.candidates.find(c => c.id === req.params.id);
  if (!cand) { res.status(404).json({ error: 'Кандидат не найден.' }); return; }
  if (req.body?.stage) cand.stage = req.body.stage;
  if (typeof req.body?.notes === 'string') cand.notes = req.body.notes;
  addAudit(req.authUser!, 'candidate.update', `${cand.fullName} → ${cand.stage}`);
  await scheduleSave();
  res.json({ candidate: cand });
});

app.post('/api/cities', requireAuth, requireRoles('founder', 'operations'), async (req: AuthedRequest, res) => {
  const b = req.body || {};
  const name = String(b.name || '').trim();
  if (!name) { res.status(400).json({ error: 'Укажите название города.' }); return; }
  const city: CityLaunchRecord = {
    id: `city-${normalizeStr(name).replace(/\s+/g, '-')}-${crypto.randomBytes(2).toString('hex')}`,
    name,
    countryId: String(b.countryId || 'kz'),
    region: String(b.region || name),
    timezone: String(b.timezone || 'Asia/Almaty'),
    currency: String(b.currency || 'KZT'),
    languages: String(b.languages || 'RU / KZ'),
    priorityNiches: Array.isArray(b.priorityNiches) ? b.priorityNiches : ['Услуги'],
    verifiedBusinessesCount: 0, activeRepsCount: 0, activeImplementersCount: 0, paidSubscriptionsCount: 0,
    renewalsDueCount: 0, renewalsPaidCount: 0, soloLaunchesCount: 0, status: 'research',
    budgetKZT: 0, revenueKZT: 0, expensesKZT: 0, stepsCompleted: Array(15).fill(false),
    sourceUrl: b.sourceUrl ? String(b.sourceUrl) : undefined,
    scores: { businessAccess: 3, strongPartner: 1, agreedDemos: 1, localImplementer: 1, launchCost: 3, founderTime: 3 },
    notes: String(b.notes || ''),
  };
  db.cities.push(city);
  bumpAutomation(20, `Создан план запуска города ${city.name} (15 шагов)`);
  addAudit(req.authUser!, 'city.create', city.name);
  await scheduleSave();
  res.status(201).json({ city });
});

app.patch('/api/cities/:id', requireAuth, requireRoles('founder', 'operations', 'city_partner'), async (req: AuthedRequest, res) => {
  const city = db.cities.find(c => c.id === req.params.id);
  if (!city) { res.status(404).json({ error: 'Город не найден.' }); return; }
  const b = req.body || {};
  if (Array.isArray(b.stepsCompleted)) city.stepsCompleted = b.stepsCompleted.slice(0, 15).map(Boolean);
  if (b.scores && typeof b.scores === 'object') city.scores = { ...city.scores, ...b.scores };
  if (b.status) city.status = b.status;
  if (typeof b.notes === 'string') city.notes = b.notes;
  if (typeof b.verifiedBusinessesCount === 'number') city.verifiedBusinessesCount = Math.max(0, b.verifiedBusinessesCount);
  if (typeof b.paidSubscriptionsCount === 'number') city.paidSubscriptionsCount = Math.max(0, b.paidSubscriptionsCount);
  if (typeof b.renewalsDueCount === 'number') city.renewalsDueCount = Math.max(0, b.renewalsDueCount);
  if (typeof b.renewalsPaidCount === 'number') city.renewalsPaidCount = Math.max(0, b.renewalsPaidCount);
  if (typeof b.soloLaunchesCount === 'number') city.soloLaunchesCount = Math.max(0, b.soloLaunchesCount);
  if (typeof b.budgetKZT === 'number') city.budgetKZT = Math.max(0, Math.round(b.budgetKZT));
  if (typeof b.expensesKZT === 'number') city.expensesKZT = Math.max(0, Math.round(b.expensesKZT));
  if (typeof b.cityPartnerName === 'string') city.cityPartnerName = b.cityPartnerName;
  addAudit(req.authUser!, 'city.update', `${city.name} (${city.status})`);
  await scheduleSave();
  res.json({ city });
});

app.patch('/api/countries/:id', requireAuth, requireRoles('founder', 'operations', 'country_partner'), async (req: AuthedRequest, res) => {
  const country = db.countries.find(c => c.id === req.params.id);
  if (!country) { res.status(404).json({ error: 'Страна не найдена.' }); return; }
  const b = req.body || {};
  if (b.status) country.status = b.status;
  if (typeof b.interviewsDone === 'number') country.interviewsDone = Math.max(0, Math.round(b.interviewsDone));
  if (typeof b.demoTestsDone === 'number') country.demoTestsDone = Math.max(0, Math.round(b.demoTestsDone));
  if (typeof b.notes === 'string') country.notes = b.notes;
  addAudit(req.authUser!, 'country.update', `${country.name} (${country.status})`);
  await scheduleSave();
  res.json({ country });
});

// ==========================================
// STARTUP OPPORTUNITIES & MONITOR
// ==========================================
app.patch('/api/company-profile', requireAuth, requireRoles('founder', 'operations', 'grants_specialist'), async (req: AuthedRequest, res) => {
  db.companyProfile = { ...db.companyProfile, ...(req.body || {}) };
  addAudit(req.authUser!, 'company_profile.update', 'Обновлён профиль компании 6AI для грантов.');
  await scheduleSave();
  res.json({ companyProfile: db.companyProfile });
});

app.post('/api/opportunities', requireAuth, requireRoles('founder', 'operations', 'grants_specialist'), async (req: AuthedRequest, res) => {
  const b = req.body || {};
  const title = String(b.title || '').trim();
  const officialUrl = String(b.officialUrl || '').trim();
  if (!title || !officialUrl) {
    res.status(400).json({ error: 'Укажите название возможности и официальную ссылку.' });
    return;
  }
  const opp: StartupOpportunity = {
    id: makeId('opp'),
    title,
    organizer: String(b.organizer || ''),
    type: (b.type || 'grant') as StartupOpportunity['type'],
    country: String(b.country || 'Казахстан'),
    region: String(b.region || ''),
    officialUrl,
    lastCheckedAt: new Date().toISOString().slice(0, 10),
    deadline: b.deadline ? String(b.deadline) : undefined,
    timezone: String(b.timezone || 'Asia/Almaty'),
    supportAmountLabel: String(b.supportAmountLabel || 'Уточнить'),
    requirements: String(b.requirements || ''),
    documentsNeeded: String(b.documentsNeeded || ''),
    restrictions: String(b.restrictions || ''),
    costToJoin: String(b.costToJoin || 'Бесплатно'),
    cofinancing: String(b.cofinancing || 'Уточнить'),
    matchStatus: (b.matchStatus || 'needs_info') as StartupOpportunity['matchStatus'],
    matchReason: String(b.matchReason || ''),
    stage: (b.stage || 'found') as StartupOpportunity['stage'],
    priority: (b.priority || 'medium') as StartupOpportunity['priority'],
    ownerName: String(b.ownerName || req.authUser!.fullName),
    nextStep: String(b.nextStep || ''),
    notes: String(b.notes || ''),
  };
  db.opportunities.unshift(opp);
  addAudit(req.authUser!, 'opportunity.create', opp.title);
  await scheduleSave();
  res.status(201).json({ opportunity: opp });
});

app.patch('/api/opportunities/:id', requireAuth, requireRoles('founder', 'operations', 'grants_specialist'), async (req: AuthedRequest, res) => {
  const opp = db.opportunities.find(o => o.id === req.params.id);
  if (!opp) { res.status(404).json({ error: 'Возможность не найдена.' }); return; }
  const b = req.body || {};
  if (b.stage) opp.stage = b.stage;
  if (b.matchStatus) opp.matchStatus = b.matchStatus;
  if (typeof b.nextStep === 'string') opp.nextStep = b.nextStep;
  if (typeof b.notes === 'string') opp.notes = b.notes;
  if (typeof b.deadline === 'string') opp.deadline = b.deadline || undefined;
  if (typeof b.submissionRef === 'string') opp.submissionRef = b.submissionRef;
  addAudit(req.authUser!, 'opportunity.update', `${opp.title} → ${opp.stage}`);
  await scheduleSave();
  res.json({ opportunity: opp });
});

app.post('/api/opportunities/check', requireAuth, requireRoles('founder', 'operations', 'grants_specialist'), async (req: AuthedRequest, res) => {
  const result = await runOpportunitiesCheck(req.authUser!);
  res.json({
    ok: true,
    ...result,
    opportunitySources: db.opportunitySources,
    opportunities: db.opportunities,
    opportunityLogs: db.opportunityLogs.slice(0, 50),
  });
});

// ==========================================
// MARKETING, CONTENT, AUTOMATIONS, INTEGRATIONS & FEEDBACK
// ==========================================
app.post('/api/campaigns', requireAuth, requireRoles('founder', 'operations', 'marketer'), async (req: AuthedRequest, res) => {
  const b = req.body || {};
  const name = String(b.name || '').trim();
  if (!name) { res.status(400).json({ error: 'Укажите название кампании.' }); return; }
  const camp: AdCampaign = {
    id: makeId('cmp'),
    channel: (b.channel || 'Instagram Ads') as AdCampaign['channel'],
    name,
    niche: String(b.niche || 'Услуги'),
    city: String(b.city || 'Атырау'),
    hypothesis: String(b.hypothesis || ''),
    offerText: String(b.offerText || ''),
    budgetLimitKZT: Math.max(0, Math.round(Number(b.budgetLimitKZT) || 0)),
    spentKZT: Math.max(0, Math.round(Number(b.spentKZT) || 0)),
    impressions: Math.max(0, Math.round(Number(b.impressions) || 0)),
    clicks: Math.max(0, Math.round(Number(b.clicks) || 0)),
    leads: Math.max(0, Math.round(Number(b.leads) || 0)),
    qualified: Math.max(0, Math.round(Number(b.qualified) || 0)),
    demos: Math.max(0, Math.round(Number(b.demos) || 0)),
    pilots: Math.max(0, Math.round(Number(b.pilots) || 0)),
    paidClients: Math.max(0, Math.round(Number(b.paidClients) || 0)),
    revenueKZT: Math.max(0, Math.round(Number(b.revenueKZT) || 0)),
    status: (b.status || 'draft') as AdCampaign['status'],
    sourceLabel: String(b.sourceLabel || 'Ручной ввод'),
    startDate: String(b.startDate || new Date().toISOString().slice(0, 10)),
    ownerName: req.authUser!.fullName,
    isDemo: false,
  };
  db.adCampaigns.unshift(camp);
  if (camp.budgetLimitKZT > 0 && camp.spentKZT >= camp.budgetLimitKZT * 0.9) {
    addNotification({ title: 'Предупреждение по бюджету рекламы', message: `${camp.name}: потрачено ${camp.spentKZT} ₸ из ${camp.budgetLimitKZT} ₸.`, severity: 'critical', targetRole: 'founder', linkTab: 'marketing' });
    bumpAutomation(15, `Алерт 90%+ по кампании ${camp.name}`);
  }
  addAudit(req.authUser!, 'campaign.create', camp.name);
  await scheduleSave();
  res.status(201).json({ campaign: camp });
});

app.patch('/api/campaigns/:id', requireAuth, requireRoles('founder', 'operations', 'marketer'), async (req: AuthedRequest, res) => {
  const camp = db.adCampaigns.find(c => c.id === req.params.id);
  if (!camp) { res.status(404).json({ error: 'Кампания не найдена.' }); return; }
  const b = req.body || {};
  const numericFields: Array<keyof AdCampaign> = ['spentKZT', 'impressions', 'clicks', 'leads', 'qualified', 'demos', 'pilots', 'paidClients', 'revenueKZT', 'budgetLimitKZT'];
  for (const key of numericFields) {
    if (typeof b[key] === 'number') (camp as any)[key] = Math.max(0, Math.round(b[key]));
  }
  if (b.status) camp.status = b.status;
  if (camp.budgetLimitKZT > 0 && camp.spentKZT >= camp.budgetLimitKZT * 0.9) {
    addNotification({ title: 'Близко к лимиту рекламного бюджета', message: `${camp.name}: ${camp.spentKZT} / ${camp.budgetLimitKZT} ₸.`, severity: 'critical', targetRole: 'founder', linkTab: 'marketing' });
  }
  addAudit(req.authUser!, 'campaign.update', `${camp.name}: spent=${camp.spentKZT}, status=${camp.status}`);
  await scheduleSave();
  res.json({ campaign: camp });
});

app.post('/api/content', requireAuth, requireRoles('founder', 'operations', 'marketer'), async (req: AuthedRequest, res) => {
  const b = req.body || {};
  const title = String(b.title || '').trim();
  if (!title) { res.status(400).json({ error: 'Укажите заголовок материала.' }); return; }
  const item: ContentItem = {
    id: makeId('cnt'),
    title,
    platform: (b.platform || 'Instagram') as ContentItem['platform'],
    type: (b.type || 'Reels') as ContentItem['type'],
    language: (b.language || 'RU') as ContentItem['language'],
    niche: String(b.niche || 'Общее'),
    city: String(b.city || 'Атырау'),
    cta: String(b.cta || 'Написать для демо'),
    scriptOrCopy: String(b.scriptOrCopy || ''),
    status: (b.status || 'idea') as ContentItem['status'],
    dueDate: String(b.dueDate || new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10)),
    ownerName: req.authUser!.fullName,
    isDemo: false,
  };
  db.contentItems.unshift(item);
  addAudit(req.authUser!, 'content.create', item.title);
  await scheduleSave();
  res.status(201).json({ item });
});

app.patch('/api/content/:id', requireAuth, requireRoles('founder', 'operations', 'marketer'), async (req: AuthedRequest, res) => {
  const item = db.contentItems.find(c => c.id === req.params.id);
  if (!item) { res.status(404).json({ error: 'Материал не найден.' }); return; }
  if (req.body?.status) item.status = req.body.status;
  if (typeof req.body?.scriptOrCopy === 'string') item.scriptOrCopy = req.body.scriptOrCopy;
  addAudit(req.authUser!, 'content.update', `${item.title} → ${item.status}`);
  await scheduleSave();
  res.json({ item });
});

app.post('/api/feedback', requireAuth, async (req: AuthedRequest, res) => {
  const b = req.body || {};
  const title = String(b.title || '').trim();
  if (!title) { res.status(400).json({ error: 'Укажите суть обратной связи.' }); return; }
  const item: ProductFeedbackItem = {
    id: makeId('fb'),
    type: (b.type || 'missing_feature') as ProductFeedbackItem['type'],
    title,
    description: String(b.description || ''),
    niche: String(b.niche || ''),
    city: String(b.city || 'Атырау'),
    repeatCount: Math.max(1, Number(b.repeatCount) || 1),
    commercialImpact: (b.commercialImpact || 'medium') as ProductFeedbackItem['commercialImpact'],
    status: 'new',
    reportedBy: req.authUser!.fullName,
    createdAt: new Date().toISOString(),
  };
  db.productFeedback.unshift(item);
  addAudit(req.authUser!, 'feedback.create', title);
  await scheduleSave();
  res.status(201).json({ item });
});

app.patch('/api/feedback/:id', requireAuth, requireRoles('founder', 'operations'), async (req: AuthedRequest, res) => {
  const item = db.productFeedback.find(f => f.id === req.params.id);
  if (!item) { res.status(404).json({ error: 'Запись не найдена.' }); return; }
  if (req.body?.status) item.status = req.body.status;
  if (typeof req.body?.repeatCount === 'number') item.repeatCount = Math.max(1, req.body.repeatCount);
  await scheduleSave();
  res.json({ item });
});

app.patch('/api/automations/:id', requireAuth, requireRoles('founder', 'operations'), async (req: AuthedRequest, res) => {
  const rule = db.automations.find(a => a.id === req.params.id);
  if (!rule) { res.status(404).json({ error: 'Правило не найдено.' }); return; }
  if (typeof req.body?.enabled === 'boolean') rule.enabled = req.body.enabled;
  addAudit(req.authUser!, 'automation.toggle', `${rule.name}: enabled=${rule.enabled}`);
  await scheduleSave();
  res.json({ automation: rule });
});

app.post('/api/automations/:id/run', requireAuth, requireRoles('founder', 'operations'), async (req: AuthedRequest, res) => {
  const rule = db.automations.find(a => a.id === req.params.id);
  if (!rule) { res.status(404).json({ error: 'Правило не найдено.' }); return; }
  if (!rule.isServerActive) {
    res.status(400).json({ error: 'Это правило зависит от внешней интеграции (CRM 6AI / рассылка) и пока не подключено автоматически.' });
    return;
  }
  if (rule.number === 10) {
    const out = await runOpportunitiesCheck(req.authUser!);
    res.json({ ok: true, automation: rule, result: out });
    return;
  }
  if (rule.number === 19) {
    const today = new Date().toISOString().slice(0, 10);
    const overdue = db.delegatedTasks.filter(t => t.status !== 'done' && t.status !== 'cancelled' && t.dueDate < today);
    rule.runCount++;
    rule.lastRunAt = new Date().toISOString();
    rule.lastResult = `Найдено просроченных задач: ${overdue.length}.`;
    await scheduleSave();
    res.json({ ok: true, automation: rule, overdueCount: overdue.length });
    return;
  }
  rule.runCount++;
  rule.lastRunAt = new Date().toISOString();
  rule.lastResult = 'Проверка выполнена вручную без внешних рассылок.';
  await scheduleSave();
  res.json({ ok: true, automation: rule });
});

app.patch('/api/integrations/:id', requireAuth, requireRoles('founder', 'operations'), async (req: AuthedRequest, res) => {
  const item = db.integrations.find(i => i.id === req.params.id);
  if (!item) { res.status(404).json({ error: 'Интеграция не найдена.' }); return; }
  if (req.body?.status) item.status = req.body.status;
  if (typeof req.body?.lastError === 'string') item.lastError = req.body.lastError || undefined;
  addAudit(req.authUser!, 'integration.update', `${item.name} → ${item.status}`);
  await scheduleSave();
  res.json({ integration: item });
});

app.patch('/api/notifications/:id', requireAuth, async (req: AuthedRequest, res) => {
  const n = db.notifications.find(x => x.id === req.params.id);
  if (!n) { res.status(404).json({ error: 'Уведомление не найдено.' }); return; }
  n.read = true;
  await scheduleSave();
  res.json({ notification: n });
});

// ==========================================
// SERVER-SIDE GEMINI AI ASSISTANT
// ==========================================
app.post('/api/ai/assistant', requireAuth, async (req: AuthedRequest, res) => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    res.status(503).json({
      error: 'AI-помощник недоступен: серверный ключ GEMINI_API_KEY не задан в настройках окружения.',
    });
    return;
  }

  const prompt = String(req.body?.prompt || '').trim();
  if (!prompt || prompt.length > 4000) {
    res.status(400).json({ error: 'Введите вопрос длиной до 4000 символов.' });
    return;
  }

  const user = req.authUser!;
  const state = getFilteredStateForUser(user);
  const realPayments = state.payments.filter(p => !p.isDemo);
  const realRevenue = realPayments.reduce((s, p) => s + Math.max(0, p.grossAmountKZT - p.refundedAmountKZT), 0);
  const realBusinesses = state.businesses.filter(b => !b.isDemo);
  const allowedFeatures = state.productFeatures.filter(f => f.allowedToSell).map(f => f.name);
  const restrictedFeatures = state.productFeatures.filter(f => !f.allowedToSell).map(f => f.name);
  const pendingDecisions = state.decisions.filter(d => d.status === 'pending').map(d => d.title);
  const overdueTasks = state.delegatedTasks.filter(t => t.status !== 'done' && t.status !== 'cancelled' && t.dueDate < new Date().toISOString().slice(0, 10)).map(t => `${t.title} (${t.assigneeName}, срок ${t.dueDate})`);
  const openOpportunities = state.opportunities.slice(0, 6).map(o => `${o.title} [${o.stage}, дедлайн: ${o.deadline || 'не указан'}]`);

  const contextSummary = JSON.stringify({
    currentUser: { name: user.fullName, role: user.role, cityId: user.cityId },
    note: 'Все демо/учебные записи исключены из реальных показателей.',
    realConfirmedPaymentsCount: realPayments.length,
    realRevenueKZT: realRevenue,
    realBusinessesCount: realBusinesses.length,
    visitsCount: state.visits.length,
    pendingDecisions,
    overdueDelegatedTasks: overdueTasks.slice(0, 10),
    allowedToSellFeatures: allowedFeatures,
    notAllowedToSellFeatures: restrictedFeatures,
    commissionPlanApproved: state.commissionPlan.approvedByFounder,
    opportunitiesSample: openOpportunities,
    partnerApplicationsCount: state.partnerApplications.length,
    activeCities: state.cities.map(c => ({ name: c.name, status: c.status, paid: c.paidSubscriptionsCount })),
    legacyDealsCount: (state.legacyDeals || []).filter((d: any) => !d.isDemo).length,
    legacyExpensesCount: (state.legacyExpenses || []).length,
  }, null, 2);

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction: `Ты — честный аналитический помощник внутри закрытой системы Growth OS 4.0 (казахстанский B2B SaaS 6AI).
Отвечай на русском языке, кратко, структурированно и строго по фактам из переданного контекста.
Обязательно разделяй:
1. Подтверждённые факты (из данных).
2. Что неизвестно / требует проверки.
3. Конкретные рекомендации (что делать дальше).
ЖЁСТКИЕ ПРАВИЛА:
- Никогда не выдумывай клиентов, оплаты, гранты, дедлайны, выручку или проценты.
- Не советуй обещать клиентам функции из списка notAllowedToSellFeatures.
- Не отправляй сообщения и не принимай финансовые решения автоматически — всё требует подтверждения человека.
- Если реальных оплат 0, честно скажи, что подтверждённых оплат пока 0 ₸.`,
      input: `Контекст пользователя (отфильтрован по правам роли ${user.role}):\n${contextSummary}\n\nЗапрос пользователя: ${prompt}`,
    });

    const raw = interaction as unknown as {
      output_text?: string;
      outputs?: Array<{ type?: string; text?: string }>;
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const lastOutput = raw.outputs && raw.outputs.length > 0 ? raw.outputs[raw.outputs.length - 1] : undefined;
    const answer =
      raw.output_text ||
      (lastOutput?.type === 'text' ? lastOutput.text : undefined) ||
      raw.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') ||
      'Не удалось извлечь текстовый ответ модели.';

    addAudit(user, 'ai.query', prompt.slice(0, 120));
    await scheduleSave();
    res.json({ ok: true, answer, model: 'gemini-helium' });
  } catch (err: any) {
    console.error('Gemini API error:', err?.message || err);
    res.status(502).json({
      error: `Ошибка обращения к AI-сервису: ${String(err?.message || 'неизвестная ошибка').slice(0, 180)}`,
    });
  }
});

// ==========================================
// BACKUP / RESTORE & AUDIT LOGS
// ==========================================
app.get('/api/backup/export', requireAuth, requireRoles('founder'), (_req, res) => {
  const safeExport = {
    exportedAt: new Date().toISOString(),
    schemaVersion: db.schemaVersion,
    // Exclude password hashes and active session tokens
    users: db.users.map(sanitizeUser),
    productFeatures: db.productFeatures,
    decisions: db.decisions,
    delegatedTasks: db.delegatedTasks,
    businesses: db.businesses,
    visits: db.visits,
    attributions: db.attributions,
    onboardingProjects: db.onboardingProjects,
    commissionPlan: db.commissionPlan,
    payments: db.payments,
    commissionEntries: db.commissionEntries,
    disputes: db.disputes,
    partnerApplications: db.partnerApplications,
    academyProgress: db.academyProgress,
    candidates: db.candidates,
    cities: db.cities,
    countries: db.countries,
    companyProfile: db.companyProfile,
    opportunitySources: db.opportunitySources,
    opportunities: db.opportunities,
    opportunityLogs: db.opportunityLogs,
    adCampaigns: db.adCampaigns,
    contentItems: db.contentItems,
    automations: db.automations,
    integrations: db.integrations,
    productFeedback: db.productFeedback,
    legacyTasks: db.legacyTasks,
    legacyDeals: db.legacyDeals,
    legacyEvents: db.legacyEvents,
    legacyPartners: db.legacyPartners,
    legacyAgents: db.legacyAgents,
    legacyExpenses: db.legacyExpenses,
    legacyPlaybooks: db.legacyPlaybooks,
    legacyLegalTemplates: db.legacyLegalTemplates,
    legacyRisks: db.legacyRisks,
  };
  res.json(safeExport);
});

app.get('/api/audit-logs', requireAuth, requireRoles('founder', 'operations', 'finance'), (_req, res) => {
  res.json({ logs: db.auditLogs.slice(0, 200) });
});

// Reject unknown /api routes with JSON 404
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API маршрут не найден.' });
});

// ==========================================
// Lightweight Daily Opportunity Monitor Timer (08:00 Asia/Atyrau = UTC+5)
// ==========================================
setInterval(() => {
  const atyrauNow = new Date(Date.now() + 5 * 3600 * 1000);
  const dateStr = atyrauNow.toISOString().slice(0, 10);
  const hour = atyrauNow.getUTCHours();
  if (hour === 8 && db.lastScheduledOppCheckDate !== dateStr) {
    db.lastScheduledOppCheckDate = dateStr;
    const rule = db.automations.find(a => a.number === 10);
    if (rule?.enabled) {
      void runOpportunitiesCheck({ id: 'scheduler', fullName: 'Планировщик 08:00 Asia/Atyrau', role: 'system' });
    }
  }
}, 5 * 60 * 1000);

// ==========================================
// VITE MIDDLEWARE (Dev) / STATIC (Prod)
// ==========================================
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    // Vite 8 injects /@vite/client even when hmr:false & ws:false, which tries
    // to open a WebSocket to port 24678 behind the preview proxy. Preserve all
    // exports (updateStyle, removeStyle, createHotContext, etc.) while skipping
    // the failing WebSocket connect call.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const patched = result.code
          .replace(
            /transport\.connect\(createHMRHandler\(handleMessage\)\);/g,
            '/* HMR WebSocket disabled in preview mode */'
          )
          .replace(
            /wsTransport\.send\(data\);/g,
            '/* HMR send disabled in preview mode */'
          )
          .replace(
            /else throw new SendBeforeConnectError\("send was called before connect"\);/g,
            'else return;'
          )
          .replace(
            /else throw new SendBeforeConnectError\("invoke was called before connect"\);/g,
            'else return;'
          );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Growth OS 4.0 server running on http://localhost:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
