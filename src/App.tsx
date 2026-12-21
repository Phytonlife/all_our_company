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
  Presentation,
  Network,
  TrendingUp,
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

// Growth OS Core Modules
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

// Growth OS 5.0 Visual Modules
import { GrowthLogoMark } from './components/GrowthIllustrations';
import { InteractiveClientDemoModal } from './components/InteractiveClientDemoModal';
import { OnboardingTourModal } from './components/OnboardingTourModal';
import { CompanyMapView } from './components/CompanyMapView';

// Growth OS 6.0 Modules
import type { Growth6State } from './types/growth6';
import { Growth6Store } from './services/growth6Store';
import { PromotionMachineView } from './components/PromotionMachineView';
import { OrgAndPartnersHubView } from './components/OrgAndPartnersHubView';
import { PracticumClubView } from './components/PracticumClubView';
import { GrowthControlCenterView } from './components/GrowthControlCenterView';

import { getAtyrauDateString, CAMPAIGN_START_DATE, CAMPAIGN_END_DATE } from './utils/dateUtils';

type NavGroup = {
  label: string;
  items: Array<{ id: string; label: string; icon: React.ComponentType<{ className?: string }> }>;
};

const SIDEBAR_GROUPS: NavGroup[] = [
  {
    label: 'Главная',
    items: [
      { id: 'hq', label: 'Кабинет руководителя', icon: Compass },
      { id: 'today', label: 'Мой день', icon: CalendarCheck2 },
      { id: 'company-map', label: 'Как работает компания', icon: Network },
    ],
  },
  {
    label: 'Продвижение',
    items: [
      { id: 'promotion-machine', label: 'Машина продвижения (30)', icon: Megaphone },
      { id: 'practicum-club', label: 'Практикум, клуб и сети', icon: Presentation },
      { id: 'marketing', label: 'Реклама и автоматизация', icon: Sparkles },
      { id: 'events', label: 'Мероприятия', icon: CalendarCheck2 },
    ],
  },
  {
    label: 'Продажи',
    items: [
      { id: 'sales-field', label: 'Маршруты и точки', icon: MapPin },
      { id: 'client-demo', label: 'Показать клиенту', icon: Presentation },
      { id: 'crm', label: 'CRM и сделки', icon: Users },
      { id: 'onboarding', label: 'Запуски и готовность', icon: Layers },
    ],
  },
  {
    label: 'Команда',
    items: [
      { id: 'org-partners', label: 'Оргструктура и SMM', icon: Users },
      { id: 'delegation', label: 'Поручения команде', icon: ClipboardList },
      { id: 'hiring', label: 'Найм и загрузка', icon: Briefcase },
      { id: 'team-access', label: 'Доступ и данные', icon: Shield },
    ],
  },
  {
    label: 'Партнёры',
    items: [
      { id: 'partners-academy', label: 'Академия и заявки', icon: GraduationCap },
      { id: 'partners', label: 'Реестр партнёров', icon: Users },
    ],
  },
  {
    label: 'Финансы',
    items: [
      { id: 'commissions', label: 'Комиссии и доход', icon: Wallet },
      { id: 'finance', label: 'Расходы', icon: Wallet },
      { id: 'analytics', label: 'Аналитика', icon: BarChart3 },
    ],
  },
  {
    label: 'Развитие',
    items: [
      { id: 'growth-control', label: 'Как развивается 6AI', icon: TrendingUp },
      { id: 'scaling', label: 'Города и страны', icon: Globe },
      { id: 'opportunities', label: 'Гранты и субсидии', icon: Landmark },
      { id: 'roadmap', label: 'План на 90 дней', icon: Layers },
      { id: 'product_eng', label: 'Разработка продукта', icon: Cpu },
    ],
  },
  {
    label: 'Ещё',
    items: [
      { id: 'overview', label: 'Обзор направлений', icon: BarChart3 },
      { id: 'company_ops', label: 'Юридические задачи', icon: Shield },
      { id: 'playbooks', label: 'База знаний', icon: BookOpen },
      { id: 'ai-assistant', label: 'AI-помощник', icon: Sparkles },
      { id: 'settings', label: 'Настройки', icon: Settings },
    ],
  },
];

export default function App() {
  // Public route handling (/partners and /demo/:niche?ref=CODE)
  const [publicRoute, setPublicRoute] = useState<{
    view: 'none' | 'partners' | 'demo';
    niche?: string;
    refCode?: string;
  }>(() => {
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

  // Growth OS 5.0 interactive modals & mode
  const [demoModal, setDemoModal] = useState<{ open: boolean; niche: string; initialTime?: string }>({
    open: false,
    niche: 'massage',
  });
  const [tourOpen, setTourOpen] = useState(false);

  // Navigation & Existing State
  const [activeTab, setActiveTab] = useState<string>('hq');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<'all' | 'founder' | 'operations'>('all');
  const [settings, setSettings] = useState<AppSettings>(() => StorageService.getSettings());
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = window.localStorage.getItem('growth_os_5_theme_pref');
    if (saved === 'dark' || saved === 'light') return saved;
    return 'light';
  });
  const [sandboxMode, setSandboxMode] = useState<boolean>(false);
  const [selectedTaskForModal, setSelectedTaskForModal] = useState<Task | null>(null);
  const [roadmapProjectIdFilter, setRoadmapProjectIdFilter] = useState<string | null>(null);
  const [g6, setG6] = useState<Growth6State>(() => Growth6Store.load());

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

  // Load local data on mount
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

  // Sync Tailwind dark class on <html>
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

  const handleUpdateG6 = useCallback((next: Growth6State) => {
    setG6(next);
    Growth6Store.save(next);
  }, []);

  const handleCreateDelegatedFromG6 = useCallback(
    async (title: string, goal: string, direction: string, assigneeName: string) => {
      const dueDate = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
      try {
        await api.createDelegatedTask({
          title,
          goal,
          expectedResult: 'Подтверждённый результат и отметка в системе',
          direction,
          assigneeName,
          priority: 'P1',
          dueDate,
        });
        await refreshServerState();
      } catch {
        // local mode continues safely with handoff record
      }
      const dedupKey = `${direction}:${title}:${assigneeName}`.toLowerCase();
      setG6(prev =>
        Growth6Store.pushHandoff(prev, {
          dedupKey,
          title,
          fromPerson: user?.fullName || 'Основатель',
          toPerson: assigneeName,
          payloadSummary: goal,
          dueDate,
          expectedResult: 'Задача принята и выполнен следующий шаг',
        })
      );
    },
    [refreshServerState, user?.fullName]
  );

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
    window.localStorage.setItem('growth_os_5_theme_pref', next);
    StorageService.saveSettings({ theme: next });
  };

  const handleToggleSandbox = (val: boolean) => {
    setSandboxMode(val);
    StorageService.saveSettings({ showDemoSandbox: val });
  };

  const handleOpenClientDemo = (niche = 'massage', initialTime?: string) => {
    setDemoModal({ open: true, niche, initialTime });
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
    const updated = StorageService.updateTask(taskId, {
      evidenceNote,
      proofUrls: proofUrl ? [proofUrl] : [],
    });
    setTasks(updated);
  };

  const handleRequestHelp = (taskId: string, note: string) => {
    const task = tasks.find(t => t.id === taskId);
    const updated = StorageService.updateTask(taskId, {
      notes: `${task?.notes ? task.notes + '\n' : ''}${note}`,
    });
    setTasks(updated);
  };

  const navigate = (tabId: string, params?: { projectId?: string }) => {
    if (tabId === 'client-demo') {
      handleOpenClientDemo('massage');
      return;
    }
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
    return (
      <PublicDemoPage
        niche={publicRoute.niche || 'massage'}
        refCode={publicRoute.refCode || ''}
        onBack={backFromPublic}
      />
    );
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#F6F9F6] dark:bg-[#091416] flex flex-col items-center justify-center gap-3 text-[#506864] dark:text-[#9CB7B1] text-sm font-semibold">
        <GrowthLogoMark className="w-12 h-12" />
        <span>Открываем 6AI Growth OS...</span>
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
    <div className="min-h-screen flex bg-[#F6F9F6] dark:bg-[#091416] text-[#122F33] dark:text-[#EDF6F3] transition-colors duration-200">
      <OfflineIndicator />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-[#DBE6E1] dark:border-[#203A3E] bg-white dark:bg-[#112124] h-screen sticky top-0">
        <div className="p-4 border-b border-[#DBE6E1] dark:border-[#203A3E] flex items-center gap-3">
          <GrowthLogoMark className="w-9 h-9" />
          <div className="min-w-0">
            <div className="text-[15px] font-extrabold text-[#122F33] dark:text-[#EDF6F3] tracking-tight leading-none">
              Growth OS
            </div>
            <div className="text-[11px] font-semibold text-[#007459] dark:text-[#6EE7B7] truncate mt-1">
              {ROLE_LABELS[user.role]}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 space-y-4">
          {SIDEBAR_GROUPS.map(group => (
            <div key={group.label} className="space-y-0.5">
              <div className="px-2.5 text-[11px] font-bold text-[#506864]/80 dark:text-[#9CB7B1]/80 mb-1">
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
                    className={`w-full flex items-center gap-2.5 rounded-[12px] px-2.5 py-2 text-[13px] font-semibold transition ${
                      active
                        ? 'bg-[#007459] text-white shadow-sm'
                        : 'text-[#506864] dark:text-[#B3CCC6] hover:bg-[#F0F5F1] dark:hover:bg-[#162B2E] hover:text-[#122F33] dark:hover:text-white'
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

        {/* Family Role Switcher (passwordless personal mode) */}
        <div className="p-3 border-t border-[#DBE6E1] dark:border-[#203A3E] space-y-2 text-xs">
          <div className="grid grid-cols-2 gap-1 rounded-[12px] bg-[#F0F5F1] dark:bg-[#0B181A] p-1">
            <button
              type="button"
              onClick={() => void switchFamilyRole('founder')}
              className={`rounded-[9px] py-1.5 text-[11px] font-bold transition ${
                user.role === 'founder'
                  ? 'bg-[#007459] text-white shadow-sm'
                  : 'text-[#506864] dark:text-[#9CB7B1] hover:text-[#122F33] dark:hover:text-white'
              }`}
            >
              Founder
            </button>
            <button
              type="button"
              onClick={() => void switchFamilyRole('operations')}
              className={`rounded-[9px] py-1.5 text-[11px] font-bold transition ${
                user.role === 'operations'
                  ? 'bg-[#007459] text-white shadow-sm'
                  : 'text-[#506864] dark:text-[#9CB7B1] hover:text-[#122F33] dark:hover:text-white'
              }`}
            >
              Супруга
            </button>
          </div>
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="truncate">
              <div className="font-bold text-[#122F33] dark:text-[#EDF6F3] truncate">{user.fullName}</div>
              <div className="text-[10px] text-[#506864] dark:text-[#9CB7B1] truncate">Свободный вход</div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Экран входа"
              className="p-1.5 rounded-[10px] text-[#506864] hover:text-[#C83D47] hover:bg-[#F0F5F1] dark:hover:bg-[#162B2E]"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Bright Top Header matching reference screenshot */}
        <header className="sticky top-0 z-30 h-16 border-b border-[#DBE6E1] dark:border-[#203A3E] bg-white/95 dark:bg-[#112124]/95 backdrop-blur px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex lg:hidden items-center gap-2.5 shrink-0">
              <GrowthLogoMark className="w-9 h-9" />
              <span className="text-[17px] font-extrabold text-[#122F33] dark:text-[#EDF6F3] whitespace-nowrap">
                Growth OS
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hidden sm:inline-flex items-center gap-2 rounded-[12px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] px-3.5 py-2 text-xs font-semibold text-[#506864] dark:text-[#9CB7B1] hover:border-[#007459] min-h-[40px]"
            >
              <Search className="w-4 h-4" />
              <span>Поиск по системе...</span>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {sandboxMode && (
              <button
                type="button"
                onClick={() => handleToggleSandbox(false)}
                className="hidden sm:inline-flex items-center rounded-[12px] bg-[#DBF5E9] dark:bg-[#123B32] px-3.5 py-2 text-xs font-extrabold text-[#005E48] dark:text-[#6EE7B7] whitespace-nowrap"
              >
                Учебный пример
              </button>
            )}
            <div className="flex lg:hidden rounded-[12px] bg-[#F0F5F1] dark:bg-[#0B181A] p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => void switchFamilyRole('founder')}
                className={`px-2.5 py-1.5 rounded-[9px] ${
                  user.role === 'founder' ? 'bg-[#007459] text-white' : 'text-[#506864] dark:text-[#9CB7B1]'
                }`}
              >
                Я
              </button>
              <button
                type="button"
                onClick={() => void switchFamilyRole('operations')}
                className={`px-2.5 py-1.5 rounded-[9px] ${
                  user.role === 'operations' ? 'bg-[#007459] text-white' : 'text-[#506864] dark:text-[#9CB7B1]'
                }`}
              >
                Супр.
              </button>
            </div>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="sm:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-[12px] border border-[#DBE6E1] dark:border-[#203A3E] text-[#506864] dark:text-[#9CB7B1]"
              aria-label="Поиск"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('ai-assistant')}
              className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#DBF5E9] dark:bg-[#123B32] text-[#005E48] dark:text-[#6EE7B7] px-3 py-2 text-xs font-bold min-h-[40px] whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              <span className="hidden sm:inline">AI</span>
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen(v => !v)}
                className="relative min-w-[40px] min-h-[40px] flex items-center justify-center rounded-[12px] border border-[#DBE6E1] dark:border-[#203A3E] text-[#122F33] dark:text-[#EDF6F3] hover:bg-[#F0F5F1] dark:hover:bg-[#162B2E]"
                aria-label="Уведомления"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifs.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-[#C83D47] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                    {unreadNotifs.length}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-[18px] border border-[#DBE6E1] dark:border-[#203A3E] bg-white dark:bg-[#112124] shadow-xl p-3 space-y-2 z-50">
                  <div className="flex items-center justify-between text-xs font-extrabold">
                    <span>Уведомления ({unreadNotifs.length})</span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-[#506864] dark:text-[#9CB7B1] px-1"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto space-y-1.5">
                    {serverData.notifications.length === 0 ? (
                      <div className="text-xs text-[#506864] dark:text-[#9CB7B1] py-4 text-center">
                        Новых уведомлений нет
                      </div>
                    ) : (
                      serverData.notifications.slice(0, 10).map(n => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={async () => {
                            await api.markNotificationRead(n.id);
                            await refreshServerState();
                            if (n.linkTab) navigate(n.linkTab);
                            setNotifOpen(false);
                          }}
                          className={`w-full text-left rounded-[12px] p-2.5 text-xs ${
                            n.read
                              ? 'opacity-60'
                              : 'bg-[#F6F9F6] dark:bg-[#0B181A] border border-[#DBE6E1] dark:border-[#203A3E]'
                          }`}
                        >
                          <div className="font-bold text-[#122F33] dark:text-[#EDF6F3]">{n.title}</div>
                          <div className="text-[11px] text-[#506864] dark:text-[#9CB7B1] mt-0.5">{n.message}</div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={handleToggleTheme}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-[12px] border border-[#DBE6E1] dark:border-[#203A3E] text-[#122F33] dark:text-[#EDF6F3] hover:bg-[#F0F5F1] dark:hover:bg-[#162B2E]"
              aria-label="Переключить тему"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 sm:pt-6 pb-24 lg:pb-10">
          {activeTab === 'hq' && (
            <ExecutiveHqView
              user={user}
              data={serverData}
              onRefresh={refreshServerState}
              onNavigate={navigate}
              onOpenClientDemo={handleOpenClientDemo}
              onOpenTour={() => setTourOpen(true)}
              legacyDealsCount={realDealsCount}
              legacyExpensesTotal={realExpensesTotal}
              sandboxMode={sandboxMode}
              onToggleSandbox={handleToggleSandbox}
              activeCity={settings.activeCity || 'Атырау'}
            />
          )}
          {activeTab === 'company-map' && (
            <CompanyMapView
              data={serverData}
              legacyDealsCount={realDealsCount}
              legacyTasksCount={tasks.length}
              onNavigate={navigate}
              onOpenDemo={() => handleOpenClientDemo('massage')}
            />
          )}
          {activeTab === 'promotion-machine' && (
            <PromotionMachineView
              g6={g6}
              onUpdateG6={handleUpdateG6}
              onCreateDelegatedTask={handleCreateDelegatedFromG6}
              onNavigate={navigate}
            />
          )}
          {activeTab === 'org-partners' && (
            <OrgAndPartnersHubView
              g6={g6}
              onUpdateG6={handleUpdateG6}
              onCreateDelegatedTask={handleCreateDelegatedFromG6}
            />
          )}
          {activeTab === 'practicum-club' && (
            <PracticumClubView
              g6={g6}
              onUpdateG6={handleUpdateG6}
              onCreateDelegatedTask={handleCreateDelegatedFromG6}
            />
          )}
          {activeTab === 'growth-control' && (
            <GrowthControlCenterView
              g6={g6}
              data={serverData}
              onUpdateG6={handleUpdateG6}
              onCreateDelegatedTask={handleCreateDelegatedFromG6}
              onNavigate={navigate}
              founderDailyLimitMinutes={settings.founderDailyLimitMinutes}
              operationsDailyLimitMinutes={settings.operationsDailyLimitMinutes}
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
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {SIDEBAR_GROUPS.flatMap(g => g.items).map(item => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(item.id)}
                      className="gos-card gos-card-interactive flex items-center gap-2.5 p-4 text-left text-xs font-bold"
                    >
                      <Icon className="w-4 h-4 text-[#007459] dark:text-[#6EE7B7] shrink-0" />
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

      {/* Task Detail Modal */}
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

      {/* Client-Facing Interactive Demo Modal */}
      <InteractiveClientDemoModal
        open={demoModal.open}
        initialNiche={demoModal.niche}
        initialTime={demoModal.initialTime}
        onClose={() => setDemoModal(prev => ({ ...prev, open: false }))}
        onOutcomeSelected={async (outcome, nicheLabel) => {
          try {
            await api.createDelegatedTask({
              title: `Итог демо (${nicheLabel}): ${outcome}`,
              goal: 'Зафиксировать следующий шаг после показа 6AI',
              expectedResult: 'Обновлённый статус сделки в CRM',
              direction: 'Продажи',
              priority: 'P1',
            });
            await refreshServerState();
          } catch {
            // ignore
          }
        }}
      />

      {/* 10-Step Interactive Onboarding Tour */}
      <OnboardingTourModal open={tourOpen} onClose={() => setTourOpen(false)} onNavigate={navigate} />

      {/* Global Search Modal */}
      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} data={serverData} onNavigate={navigate} />

      {/* Mobile Bottom Navigation */}
      <BottomNav
        activeTab={activeTab}
        onNavigate={navigate}
        onOpenClientDemo={() => handleOpenClientDemo('massage')}
        todayCount={todayTasksCount}
        userRole={user.role}
      />
    </div>
  );
}
