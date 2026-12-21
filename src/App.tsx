import React, { useState, useEffect, useCallback } from 'react';
import {
  Compass,
  CalendarCheck2,
  ClipboardList,
  MapPin,
  Users,
  Wallet,
  Globe,
  Sparkles,
  Megaphone,
  Shield,
  Search,
  LogOut,
  Sun,
  Moon,
  BookOpen,
  Settings,
  BarChart3,
  Briefcase,
  Cpu,
  Layers,
  GraduationCap,
  Landmark,
  Bell,
} from 'lucide-react';

import { StorageService, AppSettings } from './services/storage';
import { api, setApiToken } from './services/api';
import type {
  Task,
  Deal,
  EventItem,
  Partner,
  SalesAgent,
  ExpenseItem,
  LegalTemplate,
  RiskItem,
  PlaybookSection,
  TaskStatus,
} from './types';
import type { AuthUser, Growth4DataBundle } from './types/growth4';
import { ROLE_LABELS } from './types/growth4';

import { BottomNav } from './components/BottomNav';
import { OfflineIndicator } from './components/OfflineIndicator';
import { GlobalDashboardView } from './components/GlobalDashboardView';
import { TodayView } from './components/TodayView';
import { RoadmapView } from './components/RoadmapView';
import { CrmView } from './components/CrmView';
import { CompanyOpsView } from './components/CompanyOpsView';
import { ProductEngView } from './components/ProductEngView';
import { EventsView } from './components/EventsView';
import { PartnersView } from './components/PartnersView';
import { PlaybooksView } from './components/PlaybooksView';
import { FinanceView } from './components/FinanceView';
import { AnalyticsView } from './components/AnalyticsView';
import { SettingsView } from './components/SettingsView';
import { MenuView } from './components/MenuView';
import { TaskDetailModal } from './components/TaskDetailModal';

// Growth OS 4.0 Modules
import { AuthGateView } from './components/AuthGateView';
import { PublicPartnersPage } from './components/PublicPartnersPage';
import { PublicDemoPage } from './components/PublicDemoPage';
import { ExecutiveHqView } from './components/ExecutiveHqView';
import { DelegationView } from './components/DelegationView';
import { SalesFieldView } from './components/SalesFieldView';
import { OnboardingSuccessView } from './components/OnboardingSuccessView';
import { CommissionsView } from './components/CommissionsView';
import { PartnersAcademyView } from './components/PartnersAcademyView';
import { HiringView } from './components/HiringView';
import { ScalingView } from './components/ScalingView';
import { OpportunitiesView } from './components/OpportunitiesView';
import { MarketingAutomationsView } from './components/MarketingAutomationsView';
import { AiAssistantView } from './components/AiAssistantView';
import { TeamAccessView } from './components/TeamAccessView';
import { GlobalSearchModal } from './components/GlobalSearchModal';

import { getAtyrauDateString, CAMPAIGN_START_DATE, CAMPAIGN_END_DATE } from './utils/dateUtils';

type NavGroup = {
  label: string;
  items: Array<{ id: string; label: string; icon: React.ComponentType<{ className?: string }>; roles?: string[] }>;
};

const SIDEBAR_GROUPS: NavGroup[] = [
  {
    label: '1. Главное',
    items: [
      { id: 'hq', label: 'Кабинет руководителя', icon: Compass },
      { id: 'overview', label: 'Карта 90 дней (v3)', icon: BarChart3 },
      { id: 'today', label: 'Сегодня', icon: CalendarCheck2 },
      { id: 'delegation', label: 'Поручения', icon: ClipboardList },
    ],
  },
  {
    label: '2. Продажи',
    items: [
      { id: 'sales-field', label: 'Территории, визиты, QR', icon: MapPin },
      { id: 'crm', label: 'CRM-сделки (v3)', icon: Users },
    ],
  },
  {
    label: '3. Партнёры',
    items: [
      { id: 'partners-academy', label: 'Академия и заявки', icon: GraduationCap },
      { id: 'partners', label: 'Реестр партнёров (v3)', icon: Users },
    ],
  },
  {
    label: '4. Внедрение и продукт',
    items: [
      { id: 'onboarding', label: 'Запуски и готовность 6AI', icon: Layers },
      { id: 'product_eng', label: 'Product Engineering (v3)', icon: Cpu },
    ],
  },
  {
    label: '5. Маркетинг и рост',
    items: [
      { id: 'marketing', label: 'Реклама, контент, авто', icon: Megaphone },
      { id: 'events', label: 'Мероприятия (v3)', icon: CalendarCheck2 },
    ],
  },
  {
    label: '6. Финансы',
    items: [
      { id: 'commissions', label: 'Комиссии и экономика', icon: Wallet },
      { id: 'finance', label: 'Расходы (v3)', icon: Wallet },
      { id: 'analytics', label: 'Аналитика (v3)', icon: BarChart3 },
    ],
  },
  {
    label: '7. Расширение и гранты',
    items: [
      { id: 'scaling', label: 'Города и страны', icon: Globe },
      { id: 'opportunities', label: 'Гранты и конкурсы', icon: Landmark },
      { id: 'hiring', label: 'Найм и часы', icon: Briefcase },
    ],
  },
  {
    label: '8. Компания и знания',
    items: [
      { id: 'roadmap', label: 'План 90 дней (237 задач)', icon: Layers },
      { id: 'company_ops', label: 'Юридическое и риски', icon: Shield },
      { id: 'playbooks', label: 'База знаний', icon: BookOpen },
    ],
  },
  {
    label: '9. Система и AI',
    items: [
      { id: 'ai-assistant', label: 'AI-помощник', icon: Sparkles },
      { id: 'team-access', label: 'Команда и доступ', icon: Shield },
      { id: 'settings', label: 'Настройки PWA', icon: Settings },
    ],
  },
];

export default function App() {
  // Public route handling (/partners and /demo/:niche?ref=CODE)
  const [publicRoute, setPublicRoute] = useState<{ view: 'none' | 'partners' | 'demo'; niche?: string; refCode?: string }>(() => {
    const path = window.location.pathname;
    if (path === '/partners') return { view: 'partners' };
    if (path.startsWith('/demo/')) {
      const niche = path.replace('/demo/', '').split('/')[0] || 'massage';
      const params = new URLSearchParams(window.location.search);
      return { view: 'demo', niche, refCode: params.get('ref') || '' };
    }
    return { view: 'none' };
  });

  // Auth & Server State
  const [authChecked, setAuthChecked] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [hasEnvPasscode, setHasEnvPasscode] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [serverData, setServerData] = useState<Growth4DataBundle | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  // Navigation & Legacy v3 State
  const [activeTab, setActiveTab] = useState<string>('hq');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<'all' | 'founder' | 'operations'>('all');
  const [settings, setSettings] = useState<AppSettings>(StorageService.getSettings());
  const [theme, setTheme] = useState<'dark' | 'light'>(settings.theme || 'dark');
  const [selectedTaskForModal, setSelectedTaskForModal] = useState<Task | null>(null);
  const [roadmapProjectIdFilter, setRoadmapProjectIdFilter] = useState<string | null>(null);

  const [tasks, setTasks] = useState<Task[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [agents, setAgents] = useState<SalesAgent[]>([]);
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [legalTemplates, setLegalTemplates] = useState<LegalTemplate[]>([]);
  const [risks, setRisks] = useState<RiskItem[]>([]);
  const [playbooks, setPlaybooks] = useState<PlaybookSection[]>([]);

  const currentDateStr = getAtyrauDateString(settings.simulatedDate);
  const startDateStr = settings.startDate || CAMPAIGN_START_DATE;
  const endDateStr = settings.endDate || CAMPAIGN_END_DATE;

  // Load local v3 state on mount
  useEffect(() => {
    setTasks(StorageService.getTasks());
    setDeals(StorageService.getDeals(true));
    setEvents(StorageService.getEvents());
    setPartners(StorageService.getPartners(true));
    setAgents(StorageService.getAgents(true));
    setExpenses(StorageService.getExpenses());
    setLegalTemplates(StorageService.getLegalTemplates());
    setRisks(StorageService.getRisks());
    setPlaybooks(StorageService.getPlaybooks());
    const loadedSettings = StorageService.getSettings();
    setSettings(loadedSettings);
    setSelectedRoleFilter(loadedSettings.selectedRoleFilter || 'all');
    setTheme(loadedSettings.theme || 'dark');
  }, []);

  // Automatically enter workspace without password (personal Founder & Operations mode)
  useEffect(() => {
    const preferredRole: 'founder' | 'operations' =
      window.localStorage.getItem('growth_os_family_role') === 'operations' ? 'operations' : 'founder';
    api.autoEnter(preferredRole)
      .then(async res => {
        setApiToken(res.token);
        setUser(res.user);
        setSelectedRoleFilter(preferredRole);
        const stateRes = await api.getState();
        setUser(stateRes.user);
        setServerData(stateRes.data);
      })
      .catch(() => {
        // Fallback: keep login screen available if server is unreachable
        api.authStatus()
          .then(s => {
            setNeedsSetup(s.needsSetup);
            setHasEnvPasscode(s.hasEnvPasscode);
          })
          .catch(() => {});
      })
      .finally(() => setAuthChecked(true));
  }, []);

  const switchFamilyRole = async (role: 'founder' | 'operations') => {
    try {
      const res = await api.autoEnter(role);
      setApiToken(res.token);
      setUser(res.user);
      setSelectedRoleFilter(role);
      window.localStorage.setItem('growth_os_family_role', role);
      const stateRes = await api.getState();
      setUser(stateRes.user);
      setServerData(stateRes.data);
    } catch {
      // ignore transient error
    }
  };

  // Ctrl/Cmd + K global search shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Theme sync
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    }
  }, [theme]);

  const refreshServerState = useCallback(async () => {
    const res = await api.getState();
    setUser(res.user);
    setServerData(res.data);
  }, []);

  const handleAuthenticated = async (authUser: AuthUser) => {
    setUser(authUser);
    setNeedsSetup(false);
    setPublicRoute({ view: 'none' });
    if (authUser.role === 'sales_rep' || authUser.role === 'referral_partner') {
      setActiveTab('sales-field');
    } else {
      setActiveTab('hq');
    }
    await refreshServerState();
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    setApiToken(null);
    setUser(null);
    setServerData(null);
  };

  const handleImportLocalToServer = async () => {
    const res = await api.syncLegacy({
      tasks,
      deals,
      events,
      partners,
      agents,
      expenses,
      playbooks,
      legalTemplates,
      risks,
    });
    setServerData(res.data);
    return { added: res.added };
  };

  const handleToggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    StorageService.saveSettings({ theme: next });
  };

  const handleUpdateTaskStatus = (taskId: string, status: TaskStatus, note?: string) => {
    const updates: Partial<Task> = { status };
    if (note) updates.notes = note;
    const updated = StorageService.updateTask(taskId, updates);
    setTasks(updated);
    if (selectedTaskForModal && selectedTaskForModal.id === taskId) {
      setSelectedTaskForModal({ ...selectedTaskForModal, ...updates });
    }
  };

  const handleToggleTaskStep = (taskId: string, stepId: string, done: boolean) => {
    const updated = StorageService.toggleGuidedChecklistStep(taskId, stepId, done);
    setTasks(updated);
    if (selectedTaskForModal && selectedTaskForModal.id === taskId) {
      const refreshed = updated.find(t => t.id === taskId);
      if (refreshed) setSelectedTaskForModal(refreshed);
    }
  };

  const handlePostponeTask = (taskId: string, newDate: string, reason: string) => {
    const updated = StorageService.postponeTask(taskId, newDate, reason);
    setTasks(updated);
    if (selectedTaskForModal && selectedTaskForModal.id === taskId) {
      const refreshed = updated.find(t => t.id === taskId);
      if (refreshed) setSelectedTaskForModal(refreshed);
    }
  };

  const handleSaveEvidence = (taskId: string, evidenceNote: string, proofUrl?: string) => {
    const updated = StorageService.updateTask(taskId, { evidenceNote, proofUrls: proofUrl ? [proofUrl] : [] });
    setTasks(updated);
  };

  const handleRequestHelp = (taskId: string, note: string) => {
    const task = tasks.find(t => t.id === taskId);
    const updated = StorageService.updateTask(taskId, { notes: `${task?.notes ? task.notes + '\n' : ''}${note}` });
    setTasks(updated);
  };

  const navigate = (tabId: string, params?: { projectId?: string }) => {
    setRoadmapProjectIdFilter(params?.projectId || null);
    setActiveTab(tabId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openPublicPartners = () => {
    window.history.pushState({}, '', '/partners');
    setPublicRoute({ view: 'partners' });
  };

  const openPublicDemo = () => {
    window.history.pushState({}, '', '/demo/massage');
    setPublicRoute({ view: 'demo', niche: 'massage', refCode: '' });
  };

  const backFromPublic = () => {
    window.history.pushState({}, '', '/');
    setPublicRoute({ view: 'none' });
  };

  // Public pages (no auth required)
  if (publicRoute.view === 'partners') {
    return <PublicPartnersPage onBackToLogin={backFromPublic} />;
  }
  if (publicRoute.view === 'demo') {
    return <PublicDemoPage niche={publicRoute.niche || 'massage'} refCode={publicRoute.refCode || ''} onBack={backFromPublic} />;
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 text-sm">
        Загрузка Growth OS 4.0...
      </div>
    );
  }

  if (!user || !serverData) {
    return (
      <AuthGateView
        needsSetup={needsSetup}
        hasEnvPasscode={hasEnvPasscode}
        onAuthenticated={handleAuthenticated}
        onOpenPublicPartners={openPublicPartners}
        onOpenPublicDemo={openPublicDemo}
      />
    );
  }

  const todayTasksCount = tasks.filter(t => t.scheduledDate === currentDateStr && t.status !== 'done').length;
  const unreadNotifs = serverData.notifications.filter(n => !n.read);
  const serverRealRevenueKZT = serverData.payments
    .filter(p => !p.isDemo)
    .reduce((s, p) => s + Math.max(0, p.grossAmountKZT - p.refundedAmountKZT), 0);
  const realExpensesTotal = expenses.reduce((s, e) => s + e.amountKZT, 0);
  const realDealsCount = deals.filter(d => !d.isDemo).length;

  return (
    <div className={`min-h-screen flex transition-colors duration-200 ${theme === 'dark' ? 'bg-[#090e1c] text-slate-100' : 'bg-slate-100 text-slate-900'}`}>
      <OfflineIndicator />

      {/* Desktop Collapsible Sidebar (9 structured groups) */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1322] h-screen sticky top-0">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800">
          <div className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">Growth OS 4.0</div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 truncate">{ROLE_LABELS[user.role]}</div>
        </div>
        <div className="flex-1 overflow-y-auto p-2.5 space-y-4">
          {SIDEBAR_GROUPS.map(group => (
            <div key={group.label} className="space-y-0.5">
              <div className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                {group.label}
              </div>
              {group.items.map(item => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium transition ${
                      active
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2 text-xs">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 dark:bg-slate-900 p-1">
            <button
              type="button"
              onClick={() => void switchFamilyRole('founder')}
              className={`rounded-lg py-1.5 text-[11px] font-semibold transition ${
                user.role === 'founder' ? 'bg-emerald-600 text-white' : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Founder
            </button>
            <button
              type="button"
              onClick={() => void switchFamilyRole('operations')}
              className={`rounded-lg py-1.5 text-[11px] font-semibold transition ${
                user.role === 'operations' ? 'bg-emerald-600 text-white' : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Супруга
            </button>
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="truncate">
              <div className="font-semibold text-slate-900 dark:text-white truncate">{user.fullName}</div>
              <div className="text-[10px] text-slate-500 truncate">Вход без пароля</div>
            </div>
            <button type="button" onClick={handleLogout} title="Экран входа" className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800">
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Compact Top Bar */}
        <header className="sticky top-0 z-30 h-14 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0c1322]/90 backdrop-blur px-3 sm:px-6 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="lg:hidden text-sm font-bold text-slate-900 dark:text-white truncate">Growth OS 4.0</span>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hidden sm:inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-500 hover:border-emerald-500"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Поиск (Ctrl+K)...</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="flex lg:hidden rounded-xl bg-slate-100 dark:bg-slate-900 p-0.5 border border-slate-200 dark:border-slate-700 text-[11px]">
              <button
                type="button"
                onClick={() => void switchFamilyRole('founder')}
                className={`px-2 py-1 rounded-lg font-semibold ${user.role === 'founder' ? 'bg-emerald-600 text-white' : 'text-slate-500'}`}
              >
                Я
              </button>
              <button
                type="button"
                onClick={() => void switchFamilyRole('operations')}
                className={`px-2 py-1 rounded-lg font-semibold ${user.role === 'operations' ? 'bg-emerald-600 text-white' : 'text-slate-500'}`}
              >
                Супруга
              </button>
            </div>
            <button type="button" onClick={() => setSearchOpen(true)} className="sm:hidden p-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-500">
              <Search className="w-4 h-4" />
            </button>
            <button type="button" onClick={() => navigate('ai-assistant')} className="inline-flex items-center gap-1 rounded-xl bg-emerald-600/15 text-emerald-600 dark:text-emerald-400 px-2.5 py-1.5 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">AI</span>
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen(v => !v)}
                className="relative p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifs.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                    {unreadNotifs.length}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl p-3 space-y-2 z-50">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>Уведомления ({unreadNotifs.length})</span>
                    <button type="button" onClick={() => setNotifOpen(false)} className="text-slate-400">✕</button>
                  </div>
                  <div className="max-h-72 overflow-y-auto space-y-1.5">
                    {serverData.notifications.slice(0, 10).map(n => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={async () => {
                          await api.markNotificationRead(n.id);
                          await refreshServerState();
                          if (n.linkTab) navigate(n.linkTab);
                          setNotifOpen(false);
                        }}
                        className={`w-full text-left rounded-xl p-2.5 text-xs ${n.read ? 'opacity-60' : 'bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800'}`}
                      >
                        <div className="font-semibold text-slate-900 dark:text-white">{n.title}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{n.message}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <button type="button" onClick={handleToggleTheme} className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button type="button" onClick={handleLogout} className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500" title="Выйти">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 pt-4 sm:pt-6 pb-20 lg:pb-8">
          {/* Growth OS 4.0 Views */}
          {activeTab === 'hq' && (
            <ExecutiveHqView
              user={user}
              data={serverData}
              onRefresh={refreshServerState}
              onNavigate={navigate}
              legacyDealsCount={realDealsCount}
              legacyExpensesTotal={realExpensesTotal}
            />
          )}
          {activeTab === 'delegation' && (
            <DelegationView user={user} data={serverData} onRefresh={refreshServerState} />
          )}
          {activeTab === 'sales-field' && (
            <SalesFieldView user={user} data={serverData} onRefresh={refreshServerState} />
          )}
          {activeTab === 'onboarding' && (
            <OnboardingSuccessView user={user} data={serverData} onRefresh={refreshServerState} />
          )}
          {activeTab === 'commissions' && (
            <CommissionsView user={user} data={serverData} onRefresh={refreshServerState} />
          )}
          {activeTab === 'partners-academy' && (
            <PartnersAcademyView
              user={user}
              data={serverData}
              onRefresh={refreshServerState}
              onOpenPublicPartners={openPublicPartners}
            />
          )}
          {activeTab === 'hiring' && (
            <HiringView data={serverData} onRefresh={refreshServerState} />
          )}
          {activeTab === 'scaling' && (
            <ScalingView data={serverData} onRefresh={refreshServerState} />
          )}
          {activeTab === 'opportunities' && (
            <OpportunitiesView data={serverData} onRefresh={refreshServerState} />
          )}
          {activeTab === 'marketing' && (
            <MarketingAutomationsView data={serverData} onRefresh={refreshServerState} />
          )}
          {activeTab === 'ai-assistant' && <AiAssistantView />}
          {activeTab === 'team-access' && (
            <TeamAccessView
              user={user}
              data={serverData}
              onRefresh={refreshServerState}
              onImportLocalToServer={handleImportLocalToServer}
            />
          )}

          {/* Preserved v3 Views */}
          {activeTab === 'overview' && (
            <GlobalDashboardView
              tasks={tasks}
              deals={deals}
              expenses={expenses}
              currentDateStr={currentDateStr}
              startDateStr={startDateStr}
              endDateStr={endDateStr}
              onOpenTaskModal={t => setSelectedTaskForModal(t)}
              onNavigateToTab={navigate}
              onUpdatePeriod={(start, end) => {
                const updated = { ...settings, startDate: start, endDate: end };
                StorageService.saveSettings(updated);
                setSettings(updated);
              }}
            />
          )}
          {activeTab === 'today' && (
            <TodayView
              tasks={tasks}
              onTasksUpdated={setTasks}
              selectedRoleFilter={selectedRoleFilter}
              onNavigate={navigate}
              founderDailyLimit={settings.founderDailyLimitMinutes}
              operationsDailyLimit={settings.operationsDailyLimitMinutes}
              onOpenTaskModal={t => setSelectedTaskForModal(t)}
              currentDateStr={currentDateStr}
            />
          )}
          {activeTab === 'roadmap' && (
            <RoadmapView
              tasks={tasks}
              onTasksUpdated={setTasks}
              selectedRoleFilter={selectedRoleFilter}
              onOpenTaskModal={t => setSelectedTaskForModal(t)}
              initialProjectId={roadmapProjectIdFilter}
            />
          )}
          {activeTab === 'crm' && (
            <CrmView deals={deals} onDealsUpdated={setDeals} selectedRoleFilter={selectedRoleFilter} />
          )}
          {activeTab === 'company_ops' && (
            <CompanyOpsView
              legalTemplates={legalTemplates}
              onTemplatesUpdated={setLegalTemplates}
              risks={risks}
              onRisksUpdated={setRisks}
            />
          )}
          {activeTab === 'product_eng' && <ProductEngView />}
          {activeTab === 'events' && <EventsView events={events} onEventsUpdated={setEvents} />}
          {activeTab === 'partners' && (
            <PartnersView
              partners={partners}
              onPartnersUpdated={setPartners}
              agents={agents}
              onAgentsUpdated={setAgents}
            />
          )}
          {activeTab === 'playbooks' && (
            <PlaybooksView playbooks={playbooks} onPlaybooksUpdated={setPlaybooks} />
          )}
          {activeTab === 'finance' && (
            <FinanceView expenses={expenses} deals={deals} onExpensesUpdated={setExpenses} />
          )}
          {activeTab === 'analytics' && (
            <AnalyticsView
              tasks={tasks}
              deals={deals}
              expenses={expenses}
              serverRevenueKZT={serverRealRevenueKZT}
            />
          )}
          {activeTab === 'settings' && (
            <SettingsView
              settings={settings}
              onSettingsUpdated={setSettings}
              onDataReset={() => {
                setTasks(StorageService.getTasks());
                setDeals(StorageService.getDeals(true));
                setEvents(StorageService.getEvents());
                setPartners(StorageService.getPartners(true));
                setAgents(StorageService.getAgents(true));
                setExpenses(StorageService.getExpenses());
              }}
            />
          )}
          {activeTab === 'menu' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {SIDEBAR_GROUPS.flatMap(g => g.items).map(item => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(item.id)}
                      className="flex items-center gap-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 text-left text-xs font-semibold hover:border-emerald-500"
                    >
                      <Icon className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
              <MenuView onNavigate={navigate} activeTab={activeTab} />
            </div>
          )}
        </main>
      </div>

      {/* Task Detail Modal (v3) */}
      {selectedTaskForModal && (
        <TaskDetailModal
          task={selectedTaskForModal}
          onClose={() => setSelectedTaskForModal(null)}
          onUpdateStatus={handleUpdateTaskStatus}
          onToggleStep={handleToggleTaskStep}
          onPostpone={handlePostponeTask}
          onSaveEvidence={handleSaveEvidence}
          onRequestHelp={handleRequestHelp}
        />
      )}

      {/* Global Search Modal */}
      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} data={serverData} onNavigate={navigate} />

      {/* Mobile Bottom Navigation */}
      <BottomNav activeTab={activeTab} onNavigate={navigate} todayCount={todayTasksCount} userRole={user.role} />
    </div>
  );
}
