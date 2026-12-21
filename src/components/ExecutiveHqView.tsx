import React, { useState } from 'react';
import {
  MapPin,
  ArrowRight,
  Wallet,
  Building2,
  Users,
  Clock,
  ShieldAlert,
  AlertTriangle,
  Plus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  PlayCircle,
  Compass,
  Lightbulb,
} from 'lucide-react';
import type { AuthUser, ExecutiveDecision, Growth4DataBundle } from '../types/growth4';
import { api } from '../services/api';
import { floorKzt } from '../utils/financeEngine';
import {
  GROWTH_ASSETS,
  IllustrationImg,
  SalonLotusIcon,
  MarketingMegaphoneArt,
  AcademyLaptopArt,
  SectionIllustration,
} from './GrowthIllustrations';

interface ExecutiveHqViewProps {
  user: AuthUser;
  data: Growth4DataBundle;
  onRefresh: () => Promise<void>;
  onNavigate: (tab: string) => void;
  onOpenClientDemo: (niche?: string, initialTime?: string) => void;
  onOpenTour: () => void;
  legacyDealsCount: number;
  legacyExpensesTotal: number;
  sandboxMode: boolean;
  onToggleSandbox: (val: boolean) => void;
  activeCity?: string;
}

export const ExecutiveHqView: React.FC<ExecutiveHqViewProps> = ({
  user,
  data,
  onRefresh,
  onNavigate,
  onOpenClientDemo,
  onOpenTour,
  legacyDealsCount,
  legacyExpensesTotal,
  sandboxMode,
  onToggleSandbox,
  activeCity = 'Атырау',
}) => {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [noteById, setNoteById] = useState<Record<string, string>>({});
  const [showNewDec, setShowNewDec] = useState(false);
  const [showMoreMetrics, setShowMoreMetrics] = useState(false);
  const [decTitle, setDecTitle] = useState('');
  const [decSummary, setDecSummary] = useState('');
  const [decImpact, setDecImpact] = useState('');
  const [error, setError] = useState('');

  // Strictly REAL (non-demo) records for metrics
  const realPayments = data.payments.filter(p => !p.isDemo);
  const realRevenue = realPayments.reduce(
    (sum, p) => sum + Math.max(0, p.grossAmountKZT - p.refundedAmountKZT),
    0
  );
  const realCommissionsOwed = data.commissionEntries
    .filter(c => !c.isDemo && c.status !== 'paid')
    .reduce((sum, c) => sum + c.amountKZT, 0);
  const realBusinesses = data.businesses.filter(b => !b.isDemo);
  const realVisits = data.visits.filter(v => !v.isDemo);
  const realOnboarding = data.onboardingProjects.filter(p => !p.isDemo);
  const activePartners = data.users.filter(
    u => u.active && u.role !== 'founder' && u.role !== 'operations'
  );
  const pendingDecisions = data.decisions.filter(d => d.status === 'pending');
  const todayStr = new Date().toISOString().slice(0, 10);
  const overdueDelegated = data.delegatedTasks.filter(
    t => t.status !== 'done' && t.status !== 'cancelled' && t.dueDate < todayStr
  );
  const allowedFeaturesCount = data.productFeatures.filter(f => f.allowedToSell).length;
  const activeCitiesCount = data.cities.filter(
    c => c.status === 'active' || c.status === 'profitable' || c.status === 'pilot'
  ).length;
  const noResult48hCount = realOnboarding.filter(o => o.healthStatus === 'no_result_48h').length;

  // Dynamic commission preview from active plan (45 000 ₸ reference tariff)
  const sampleTariff = 45000;
  const sampleFee = floorKzt((sampleTariff * data.commissionPlan.paymentFeePercent) / 100);
  const sampleBase = sampleTariff - sampleFee;
  const sampleRepPayout = floorKzt((sampleBase * data.commissionPlan.salesRepPercent) / 100);

  const canResolve = user.role === 'founder' || user.role === 'operations';

  // Smart real hero & next step calculation
  const getNextStep = () => {
    if (pendingDecisions.length > 0) {
      return {
        location: `${activeCity} · Требуется решение`,
        title: pendingDecisions[0].title,
        subtitle: `Открытых решений: ${pendingDecisions.length} · Срок: ${pendingDecisions[0].dueDate}`,
        cta: 'Принять решение',
        onClick: () => {
          document.getElementById('decisions-inbox')?.scrollIntoView({ behavior: 'smooth' });
        },
        reason: 'Команда ждёт подтверждения, чтобы продолжить работу без пауз.',
      };
    }
    if (realBusinesses.length === 0) {
      return {
        location: `${activeCity} · Старт продаж`,
        title: 'Найдите первых клиентов',
        subtitle: 'Добавьте бизнесы в Атырау и назначьте первый визит',
        cta: 'Открыть точки',
        onClick: () => onNavigate('sales-field'),
        reason: 'В рабочей базе ещё нет бизнесов для обхода торговых представителей.',
      };
    }
    if (realVisits.length === 0) {
      return {
        location: `${activeCity} · Полевые продажи`,
        title: 'Проведите первый визит',
        subtitle: `В базе ${realBusinesses.length} точек — выберите первую и покажите 6AI`,
        cta: 'Открыть маршрут',
        onClick: () => onNavigate('sales-field'),
        reason: 'Точки добавлены, следующий шаг — провести встречу и демонстрацию.',
      };
    }
    if (realPayments.length === 0) {
      return {
        location: `${activeCity} · Первые оплаты`,
        title: 'Доведите пилот до оплаты',
        subtitle: `Визитов: ${realVisits.length} · Запусков: ${realOnboarding.length}`,
        cta: 'Открыть внедрения',
        onClick: () => onNavigate('onboarding'),
        reason: 'Есть контакты и визиты — сфокусируйтесь на первом подтверждённом платеже.',
      };
    }
    return {
      location: `${activeCity} · Масштабирование`,
      title: 'Проверьте результаты команды',
      subtitle: `Подтв. выручка: ${realRevenue.toLocaleString('ru-RU')} ₸ · Городов в работе: ${activeCitiesCount}`,
      cta: 'Открыть карту роста',
      onClick: () => onNavigate('scaling'),
      reason: 'Базовые продажи работают — время передавать районы и готовить следующий город.',
    };
  };

  const realNext = getNextStep();

  const heroContent = sandboxMode
    ? {
        location: 'Атырау · Авангард',
        title: 'Первый визит в салон «Аяла»',
        subtitle: 'Сегодня в 15:00',
        cta: 'Выбрать торгового',
        onClick: () => onNavigate('sales-field'),
      }
    : realNext;

  const handleResolve = async (dec: ExecutiveDecision, status: ExecutiveDecision['status']) => {
    setError('');
    const note = (noteById[dec.id] || '').trim();
    if (status === 'rejected' && !note) {
      setError('При отказе обязательно укажите причину в поле комментария.');
      return;
    }
    setBusyId(dec.id);
    try {
      await api.resolveDecision(dec.id, {
        status,
        decisionNote: note || dec.recommendedOption,
        delegateTo: status === 'delegated' ? 'Операционный координатор' : undefined,
      });
      await onRefresh();
    } catch (err: any) {
      setError(err?.message || 'Ошибка при обработке решения.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.createDecision({
        title: decTitle,
        summary: decSummary,
        financialImpact: decImpact || 'Требует оценки',
        priority: 'high',
      });
      setDecTitle('');
      setDecSummary('');
      setDecImpact('');
      setShowNewDec(false);
      await onRefresh();
    } catch (err: any) {
      setError(err?.message || 'Не удалось создать запрос решения.');
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6 pb-8 animate-gos-in">
      {/* Compact Mode & Tour Toolbar (kept below header per clean top bar design) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-[14px] bg-white dark:bg-[#112124] border border-[#DBE6E1] dark:border-[#203A3E]">
          <button
            type="button"
            onClick={() => onToggleSandbox(false)}
            className={`px-3.5 py-2 rounded-[10px] text-xs font-bold transition whitespace-nowrap ${
              !sandboxMode
                ? 'bg-[#007459] text-white shadow-sm'
                : 'text-[#506864] dark:text-[#9CB7B1] hover:text-[#122F33] dark:hover:text-white'
            }`}
          >
            Рабочий режим
          </button>
          <button
            type="button"
            onClick={() => onToggleSandbox(true)}
            className={`px-3.5 py-2 rounded-[10px] text-xs font-bold transition whitespace-nowrap ${
              sandboxMode
                ? 'bg-[#DBF5E9] dark:bg-[#123B32] text-[#005E48] dark:text-[#6EE7B7]'
                : 'text-[#506864] dark:text-[#9CB7B1] hover:text-[#122F33] dark:hover:text-white'
            }`}
          >
            Учебный пример
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenTour}
            className="inline-flex items-center gap-1.5 rounded-[12px] border border-[#DBE6E1] dark:border-[#203A3E] bg-white dark:bg-[#112124] px-3.5 py-2 text-xs font-bold text-[#122F33] dark:text-[#EDF6F3] hover:border-[#007459] min-h-[40px] whitespace-nowrap"
          >
            <PlayCircle className="w-4 h-4 text-[#007459] dark:text-[#6EE7B7]" />
            <span>Как всё работает</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('company-map')}
            className="inline-flex items-center gap-1.5 rounded-[12px] border border-[#DBE6E1] dark:border-[#203A3E] bg-white dark:bg-[#112124] px-3.5 py-2 text-xs font-bold text-[#122F33] dark:text-[#EDF6F3] hover:border-[#007459] min-h-[40px] whitespace-nowrap"
          >
            <Compass className="w-4 h-4 text-[#007459] dark:text-[#6EE7B7]" />
            <span className="hidden sm:inline">Карта компании</span>
          </button>
        </div>
      </div>

      {/* HERO VISUAL BANNER — Matches Reference Screenshot Composition */}
      <section className="relative overflow-hidden rounded-[26px] border border-[#CBE6DA] dark:border-[#20453E] bg-gradient-to-br from-[#DBF5E9] via-[#EBF7F4] to-[#D8EEFB] dark:from-[#123830] dark:via-[#11272B] dark:to-[#132E45] shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 p-6 sm:p-8 lg:p-9 flex flex-col justify-center gap-4 z-10">
            <div className="flex items-center gap-2 text-sm font-bold text-[#005E48] dark:text-[#6EE7B7]">
              <MapPin className="w-4 h-4 shrink-0" />
              <span>{heroContent.location}</span>
            </div>

            <h1 className="text-[28px] sm:text-[34px] font-extrabold leading-[1.12] tracking-tight text-[#122F33] dark:text-[#EDF6F3] [text-wrap:balance]">
              {heroContent.title}
            </h1>

            <p className="text-[15px] sm:text-[17px] font-semibold text-[#506864] dark:text-[#B3CCC6]">
              {heroContent.subtitle}
            </p>

            <div className="pt-1 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={heroContent.onClick}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-[14px] bg-[#007459] hover:bg-[#005E48] text-white text-[15px] font-bold shadow-sm transition active:scale-[0.98] whitespace-nowrap"
              >
                <span>{heroContent.cta}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              {sandboxMode && (
                <span className="text-xs font-semibold text-[#005E48] dark:text-[#6EE7B7]">
                  Показан учебный сценарий
                </span>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 relative min-h-[200px] sm:min-h-[240px] lg:min-h-[270px] overflow-hidden">
            <IllustrationImg
              src={GROWTH_ASSETS.heroFirstVisit}
              alt="Торговый представитель идёт к салону в Атырау"
              className="w-full h-full object-cover object-center lg:object-right"
              fallback={<SectionIllustration kind="route" className="w-32 h-32" />}
            />
            <div className="hidden lg:block absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#EBF7F4] to-transparent dark:from-[#11272B]" />
          </div>
        </div>
      </section>

      {/* 8 ILLUSTRATED QUICK ACCESS CARDS — Matches Reference Screenshot 2-Column Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {/* 1. Мой маршрут */}
        <div className="gos-card gos-card-interactive p-5 sm:p-6 flex items-center justify-between gap-4 overflow-hidden">
          <div className="flex flex-col justify-between gap-3 min-w-0 z-10">
            <div>
              <h2 className="text-[20px] sm:text-[23px] font-extrabold text-[#122F33] dark:text-[#EDF6F3] leading-tight">
                Мой маршрут
              </h2>
              <p className="text-[14px] text-[#506864] dark:text-[#9CB7B1] mt-1 font-medium">
                {sandboxMode ? '3 точки рядом' : `${realBusinesses.length} точек в базе`}
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('sales-field')}
                className="inline-flex items-center justify-center min-h-[46px] px-5 rounded-[14px] bg-[#007459] hover:bg-[#005E48] text-white text-[14px] font-bold transition active:scale-[0.98] whitespace-nowrap"
              >
                Открыть визит
              </button>
            </div>
          </div>
          <div className="w-36 sm:w-44 h-28 sm:h-32 shrink-0 flex items-center justify-end">
            <IllustrationImg
              src={GROWTH_ASSETS.cardRouteMap}
              alt="Карта маршрута торгового"
              className="w-full h-full object-contain"
              blendLight
            />
          </div>
        </div>

        {/* 2. Показать клиенту — LIVE Interactive Mini Chat Card */}
        <div className="gos-card gos-card-interactive p-5 sm:p-6 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[20px] sm:text-[23px] font-extrabold text-[#122F33] dark:text-[#EDF6F3] leading-tight">
              Показать клиенту
            </h2>
            <button
              type="button"
              onClick={() => onOpenClientDemo('massage')}
              className="text-xs font-bold text-[#007459] dark:text-[#6EE7B7] hover:underline whitespace-nowrap shrink-0"
            >
              На весь экран
            </button>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center gap-3">
              <SalonLotusIcon className="w-11 h-11 shrink-0" />
              <div className="rounded-[14px] rounded-tl-[4px] bg-[#E2EEFF] dark:bg-[#152D46] px-4 py-2 text-[14px] font-semibold text-[#122F33] dark:text-[#EDF6F3]">
                Есть время сегодня?
              </div>
            </div>
            <div className="flex justify-end">
              <div className="rounded-[14px] rounded-tr-[4px] bg-[#DBF5E9] dark:bg-[#123B32] px-4 py-2 text-[14px] font-semibold text-[#122F33] dark:text-[#EDF6F3]">
                Да! Когда вам удобно?
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-0.5">
              {['16:00', '18:30'].map(slot => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => onOpenClientDemo('massage', slot)}
                  className="min-h-[44px] rounded-[12px] border-2 border-[#007459] dark:border-[#149A78] bg-white dark:bg-[#112124] text-[#122F33] dark:text-[#EDF6F3] hover:bg-[#007459] hover:text-white text-[15px] font-extrabold tabular-nums transition"
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 3. Мой процент */}
        <button
          type="button"
          onClick={() => onNavigate('commissions')}
          className="gos-card gos-card-interactive p-5 sm:p-6 flex items-center justify-between gap-4 text-left overflow-hidden"
        >
          <div className="min-w-0 space-y-1 z-10">
            <h2 className="text-[20px] sm:text-[23px] font-extrabold text-[#122F33] dark:text-[#EDF6F3] leading-tight">
              Мой процент
            </h2>
            <p className="text-[14px] text-[#506864] dark:text-[#9CB7B1] font-medium">
              Торговый · {data.commissionPlan.salesRepPercent}%
            </p>
            <div className="text-[30px] sm:text-[36px] font-extrabold text-[#122F33] dark:text-[#EDF6F3] tracking-tight tabular-nums leading-none pt-1">
              {sampleRepPayout.toLocaleString('ru-RU')} ₸
            </div>
            <p className="text-[13px] text-[#506864] dark:text-[#9CB7B1] font-medium pt-0.5">
              За одну оплату
            </p>
          </div>
          <div className="w-36 sm:w-44 h-28 sm:h-32 shrink-0 flex items-center justify-end">
            <IllustrationImg
              src={GROWTH_ASSETS.cardPartnerIncome}
              alt="Кошелёк с доходом в тенге"
              className="w-full h-full object-contain"
              blendLight
            />
          </div>
        </button>

        {/* 4. Города и страны */}
        <div className="gos-card gos-card-interactive p-5 sm:p-6 flex items-center justify-between gap-4 overflow-hidden">
          <div className="flex flex-col justify-between gap-3 min-w-0 z-10">
            <div>
              <h2 className="text-[20px] sm:text-[23px] font-extrabold text-[#122F33] dark:text-[#EDF6F3] leading-tight">
                Города и страны
              </h2>
              <p className="text-[14px] text-[#506864] dark:text-[#9CB7B1] mt-1 font-medium">
                {sandboxMode ? 'Команда и охват' : `${data.cities.length} городов · ${data.countries.length} стран`}
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('scaling')}
                className="inline-flex items-center justify-center min-h-[46px] px-5 rounded-[14px] bg-[#007459] hover:bg-[#005E48] text-white text-[14px] font-bold transition active:scale-[0.98] whitespace-nowrap"
              >
                Открыть карту
              </button>
            </div>
          </div>
          <div className="w-36 sm:w-44 h-28 sm:h-32 shrink-0 flex items-center justify-end">
            <IllustrationImg
              src={GROWTH_ASSETS.cardCitiesGlobe}
              alt="Глобус с городами Казахстана и мира"
              className="w-full h-full object-contain"
              blendLight
            />
          </div>
        </div>

        {/* 5. Гранты и субсидии */}
        <div className="gos-card gos-card-interactive p-5 sm:p-6 flex items-center justify-between gap-4 overflow-hidden">
          <div className="flex flex-col justify-between gap-3 min-w-0 z-10">
            <div>
              <h2 className="text-[20px] sm:text-[23px] font-extrabold text-[#122F33] dark:text-[#EDF6F3] leading-tight">
                Гранты и субсидии
              </h2>
              <p className="text-[14px] text-[#506864] dark:text-[#9CB7B1] mt-1 font-medium">
                {sandboxMode ? 'Проверить условия' : `${data.opportunities.length} программ`}
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('opportunities')}
                className="inline-flex items-center justify-center min-h-[46px] px-5 rounded-[14px] bg-[#007459] hover:bg-[#005E48] text-white text-[14px] font-bold transition active:scale-[0.98] whitespace-nowrap"
              >
                Поручить
              </button>
            </div>
          </div>
          <div className="w-36 sm:w-44 h-28 sm:h-32 shrink-0 flex items-center justify-end">
            <IllustrationImg
              src={GROWTH_ASSETS.cardGrantsFolder}
              alt="Папка с грантами и документами"
              className="w-full h-full object-contain"
              blendLight
            />
          </div>
        </div>

        {/* 6. Моя команда */}
        <div className="gos-card gos-card-interactive p-5 sm:p-6 flex items-center justify-between gap-4 overflow-hidden">
          <div className="flex flex-col justify-between gap-3 min-w-0 z-10">
            <div>
              <h2 className="text-[20px] sm:text-[23px] font-extrabold text-[#122F33] dark:text-[#EDF6F3] leading-tight">
                Моя команда
              </h2>
              <p className="text-[14px] text-[#506864] dark:text-[#9CB7B1] mt-1 font-medium">
                {sandboxMode ? 'Задачи и сроки' : `${data.delegatedTasks.length} поручений`}
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('delegation')}
                className="inline-flex items-center justify-center min-h-[46px] px-5 rounded-[14px] bg-[#007459] hover:bg-[#005E48] text-white text-[14px] font-bold transition active:scale-[0.98] whitespace-nowrap"
              >
                Назначить
              </button>
            </div>
          </div>
          <div className="w-36 sm:w-44 h-28 sm:h-32 shrink-0 flex items-center justify-end">
            <IllustrationImg
              src={GROWTH_ASSETS.cardTeamShowcase}
              alt="Дружелюбная команда 6AI"
              className="w-full h-full object-contain"
              blendLight
            />
          </div>
        </div>

        {/* 7. Продвижение */}
        <div className="gos-card gos-card-interactive p-5 sm:p-6 flex items-center justify-between gap-4 overflow-hidden">
          <div className="flex flex-col justify-between gap-3 min-w-0 z-10">
            <div>
              <h2 className="text-[20px] sm:text-[23px] font-extrabold text-[#122F33] dark:text-[#EDF6F3] leading-tight">
                Продвижение
              </h2>
              <p className="text-[14px] text-[#506864] dark:text-[#9CB7B1] mt-1 font-medium">
                От рекламы до оплаты
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('promotion-machine')}
                className="inline-flex items-center justify-center min-h-[46px] px-5 rounded-[14px] bg-[#007459] hover:bg-[#005E48] text-white text-[14px] font-bold transition active:scale-[0.98] whitespace-nowrap"
              >
                Выбрать канал
              </button>
            </div>
          </div>
          <div className="w-36 sm:w-44 h-28 sm:h-32 shrink-0 flex items-center justify-end">
            <MarketingMegaphoneArt className="w-full h-full" />
          </div>
        </div>

        {/* 8. Академия 6AI */}
        <div className="gos-card gos-card-interactive p-5 sm:p-6 flex items-center justify-between gap-4 overflow-hidden">
          <div className="flex flex-col justify-between gap-3 min-w-0 z-10">
            <div>
              <h2 className="text-[20px] sm:text-[23px] font-extrabold text-[#122F33] dark:text-[#EDF6F3] leading-tight">
                Академия 6AI
              </h2>
              <p className="text-[14px] text-[#506864] dark:text-[#9CB7B1] mt-1 font-medium">
                Как провести встречу
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('partners-academy')}
                className="inline-flex items-center justify-center min-h-[46px] px-5 rounded-[14px] bg-[#007459] hover:bg-[#005E48] text-white text-[14px] font-bold transition active:scale-[0.98] whitespace-nowrap"
              >
                Начать урок
              </button>
            </div>
          </div>
          <div className="w-36 sm:w-44 h-28 sm:h-32 shrink-0 flex items-center justify-end">
            <AcademyLaptopArt className="w-full h-full" />
          </div>
        </div>
      </section>

      {/* Warning Gate if Commission Plan not yet approved */}
      {!data.commissionPlan.approvedByFounder && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[18px] border border-[#F5C66D] dark:border-[#6A521C] bg-[#FFF1D5] dark:bg-[#3B3014] px-5 py-4 text-sm text-[#5C3D00] dark:text-[#FDE68A]">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-[#D97706] dark:text-[#FBBF24]" />
            <span>
              <strong>Партнёрские ставки ещё не утверждены.</strong> До подтверждения реальные выплаты комиссий заблокированы.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('commissions')}
            className="shrink-0 min-h-[42px] rounded-[12px] bg-[#122F33] text-white hover:bg-[#007459] font-bold px-4 py-2 text-xs transition"
          >
            Проверить ставки
          </button>
        </div>
      )}

      {/* 4 Clean Real KPIs (strictly non-demo data) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[19px] sm:text-[22px] font-extrabold text-[#122F33] dark:text-[#EDF6F3]">
              Реальные показатели компании
            </h2>
            <p className="text-xs text-[#506864] dark:text-[#9CB7B1]">
              Только подтверждённые рабочие записи. Учебные примеры сюда не входят.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowMoreMetrics(v => !v)}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#007459] dark:text-[#6EE7B7] hover:underline whitespace-nowrap shrink-0"
          >
            <span>{showMoreMetrics ? 'Скрыть' : 'Подробнее'}</span>
            {showMoreMetrics ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => onNavigate('commissions')}
            className="gos-card gos-card-interactive p-4 sm:p-5 text-left"
          >
            <div className="flex items-center justify-between text-xs font-semibold text-[#506864] dark:text-[#9CB7B1]">
              <span>Выручка</span>
              <Wallet className="w-4 h-4 text-[#007459] dark:text-[#6EE7B7]" />
            </div>
            <div className="text-[22px] sm:text-[28px] font-extrabold text-[#122F33] dark:text-[#EDF6F3] mt-2 tabular-nums">
              {realRevenue.toLocaleString('ru-RU')} ₸
            </div>
            <div className="text-xs text-[#506864] dark:text-[#9CB7B1] mt-1">
              {realPayments.length === 0 ? 'Добавьте первую оплату' : `Оплат: ${realPayments.length}`}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('sales-field')}
            className="gos-card gos-card-interactive p-4 sm:p-5 text-left"
          >
            <div className="flex items-center justify-between text-xs font-semibold text-[#506864] dark:text-[#9CB7B1]">
              <span>Полевые точки</span>
              <Building2 className="w-4 h-4 text-[#3B82F6]" />
            </div>
            <div className="text-[22px] sm:text-[28px] font-extrabold text-[#122F33] dark:text-[#EDF6F3] mt-2 tabular-nums">
              {realBusinesses.length}
            </div>
            <div className="text-xs text-[#506864] dark:text-[#9CB7B1] mt-1">
              {realVisits.length === 0 ? 'Запланируйте визит' : `Визитов: ${realVisits.length}`}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('partners-academy')}
            className="gos-card gos-card-interactive p-4 sm:p-5 text-left"
          >
            <div className="flex items-center justify-between text-xs font-semibold text-[#506864] dark:text-[#9CB7B1]">
              <span>Партнёры</span>
              <Users className="w-4 h-4 text-[#8069DD]" />
            </div>
            <div className="text-[22px] sm:text-[28px] font-extrabold text-[#122F33] dark:text-[#EDF6F3] mt-2 tabular-nums">
              {activePartners.length}
            </div>
            <div className="text-xs text-[#506864] dark:text-[#9CB7B1] mt-1">
              Заявок: {data.partnerApplications.length}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('delegation')}
            className="gos-card gos-card-interactive p-4 sm:p-5 text-left"
          >
            <div className="flex items-center justify-between text-xs font-semibold text-[#506864] dark:text-[#9CB7B1]">
              <span>Просрочено</span>
              <Clock className={`w-4 h-4 ${overdueDelegated.length > 0 ? 'text-[#C83D47]' : 'text-[#007459]'}`} />
            </div>
            <div className={`text-[22px] sm:text-[28px] font-extrabold mt-2 tabular-nums ${overdueDelegated.length > 0 ? 'text-[#C83D47]' : 'text-[#122F33] dark:text-[#EDF6F3]'}`}>
              {overdueDelegated.length}
            </div>
            <div className="text-xs text-[#506864] dark:text-[#9CB7B1] mt-1">
              Поручений: {data.delegatedTasks.length}
            </div>
          </button>
        </div>

        {showMoreMetrics && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1 animate-gos-in">
            <div className="gos-card p-4 text-xs">
              <div className="text-[#506864] dark:text-[#9CB7B1]">Комиссии к выплате</div>
              <div className="text-lg font-extrabold mt-1 tabular-nums">{realCommissionsOwed.toLocaleString('ru-RU')} ₸</div>
            </div>
            <div className="gos-card p-4 text-xs">
              <div className="text-[#506864] dark:text-[#9CB7B1]">Готовность 6AI</div>
              <div className="text-lg font-extrabold mt-1 tabular-nums">{allowedFeaturesCount} / {data.productFeatures.length}</div>
            </div>
            <div className="gos-card p-4 text-xs">
              <div className="text-[#506864] dark:text-[#9CB7B1]">Пилоты без результата 48ч</div>
              <div className="text-lg font-extrabold mt-1 tabular-nums">{noResult48hCount}</div>
            </div>
            <div className="gos-card p-4 text-xs">
              <div className="text-[#506864] dark:text-[#9CB7B1]">Расходы (CRM сделок: {legacyDealsCount})</div>
              <div className="text-lg font-extrabold mt-1 tabular-nums">{legacyExpensesTotal.toLocaleString('ru-RU')} ₸</div>
            </div>
          </div>
        )}
      </section>

      {/* What to do next smart hint */}
      <section className="gos-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#E2EEFF]/50 dark:bg-[#152D46]/50">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-[12px] bg-[#E2EEFF] dark:bg-[#1D3E60] text-[#1D4ED8] dark:text-[#93C5FD] flex items-center justify-center shrink-0">
            <Lightbulb className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-[#1D4ED8] dark:text-[#93C5FD]">Что делать дальше?</div>
            <div className="text-[15px] font-extrabold text-[#122F33] dark:text-[#EDF6F3] mt-0.5">{realNext.title}</div>
            <p className="text-xs text-[#506864] dark:text-[#9CB7B1] mt-0.5">{realNext.reason}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={realNext.onClick}
          className="shrink-0 min-h-[44px] rounded-[12px] bg-[#007459] hover:bg-[#005E48] text-white px-5 py-2.5 text-xs font-bold whitespace-nowrap"
        >
          {realNext.cta}
        </button>
      </section>

      {/* Founder Decisions Inbox */}
      <section id="decisions-inbox" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[19px] sm:text-[22px] font-extrabold text-[#122F33] dark:text-[#EDF6F3] flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-[#FF975C]" />
              <span>Требует моего решения ({pendingDecisions.length})</span>
            </h2>
            <p className="text-xs text-[#506864] dark:text-[#9CB7B1]">
              Команда готовит варианты — вы выбираете решение одним нажатием.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowNewDec(v => !v)}
            className="inline-flex items-center gap-1.5 min-h-[40px] rounded-[12px] border border-[#DBE6E1] dark:border-[#203A3E] bg-white dark:bg-[#112124] px-3.5 py-2 text-xs font-bold hover:border-[#007459]"
          >
            <Plus className="w-4 h-4" />
            <span>Добавить</span>
          </button>
        </div>

        {error && (
          <div className="rounded-[14px] border border-[#C83D47]/40 bg-[#FDECEC] dark:bg-[#3A191D] p-3 text-xs font-medium text-[#9F1D26] dark:text-[#FCA5A5]">
            {error}
          </div>
        )}

        {showNewDec && (
          <form onSubmit={handleCreateDecision} className="gos-card p-5 space-y-3">
            <input
              required
              value={decTitle}
              onChange={e => setDecTitle(e.target.value)}
              placeholder="Суть решения"
              className="w-full rounded-[12px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] px-3.5 py-2.5 text-sm"
            />
            <textarea
              value={decSummary}
              onChange={e => setDecSummary(e.target.value)}
              placeholder="Факты и варианты выбора"
              rows={2}
              className="w-full rounded-[12px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] px-3.5 py-2.5 text-sm"
            />
            <input
              value={decImpact}
              onChange={e => setDecImpact(e.target.value)}
              placeholder="Финансовый эффект"
              className="w-full rounded-[12px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] px-3.5 py-2.5 text-sm"
            />
            <div className="flex gap-2">
              <button type="submit" className="min-h-[42px] rounded-[12px] bg-[#007459] text-white px-5 py-2 text-xs font-bold">
                Создать
              </button>
              <button
                type="button"
                onClick={() => setShowNewDec(false)}
                className="min-h-[42px] rounded-[12px] border border-[#DBE6E1] dark:border-[#203A3E] px-5 py-2 text-xs font-bold"
              >
                Отмена
              </button>
            </div>
          </form>
        )}

        {pendingDecisions.length === 0 ? (
          <div className="gos-card p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-center gap-4 text-center sm:text-left">
            <SectionIllustration kind="done" className="w-24 h-20 shrink-0" />
            <div>
              <div className="text-base font-extrabold text-[#122F33] dark:text-[#EDF6F3] flex items-center justify-center sm:justify-start gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#007459]" />
                <span>Открытых решений нет</span>
              </div>
              <p className="text-sm text-[#506864] dark:text-[#9CB7B1] mt-1">
                Все согласования закрыты. Можно заняться продажами или запустить следующий этап.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {pendingDecisions.map(dec => (
              <div key={dec.id} className="gos-card p-5 space-y-3">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#506864] dark:text-[#9CB7B1]">
                    <span className={`font-bold ${dec.priority === 'critical' ? 'text-[#C83D47]' : 'text-[#D97706]'}`}>
                      {dec.priority === 'critical' ? 'Критично' : 'Высокий приоритет'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Срок: {dec.dueDate}</span>
                  </div>
                  <h3 className="text-lg font-extrabold mt-0.5">{dec.title}</h3>
                </div>
                <p className="text-sm text-[#506864] dark:text-[#9CB7B1] leading-relaxed">{dec.summary}</p>
                {canResolve && (
                  <div className="space-y-2 pt-1">
                    <input
                      value={noteById[dec.id] || ''}
                      onChange={e => setNoteById(prev => ({ ...prev, [dec.id]: e.target.value }))}
                      placeholder={`Комментарий (рекомендовано: ${dec.recommendedOption})`}
                      className="w-full rounded-[12px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] px-3.5 py-2.5 text-xs"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyId === dec.id}
                        onClick={() => handleResolve(dec, 'approved')}
                        className="min-h-[40px] rounded-[12px] bg-[#007459] hover:bg-[#005E48] text-white px-4 py-2 text-xs font-bold"
                      >
                        Одобрить
                      </button>
                      <button
                        type="button"
                        disabled={busyId === dec.id}
                        onClick={() => handleResolve(dec, 'delegated')}
                        className="min-h-[40px] rounded-[12px] bg-[#E2EEFF] dark:bg-[#152D46] text-[#1D4ED8] dark:text-[#93C5FD] px-4 py-2 text-xs font-bold"
                      >
                        Делегировать
                      </button>
                      <button
                        type="button"
                        disabled={busyId === dec.id}
                        onClick={() => handleResolve(dec, 'clarify')}
                        className="min-h-[40px] rounded-[12px] border border-[#DBE6E1] dark:border-[#203A3E] px-4 py-2 text-xs font-bold"
                      >
                        Уточнить
                      </button>
                      <button
                        type="button"
                        disabled={busyId === dec.id}
                        onClick={() => handleResolve(dec, 'deferred')}
                        className="min-h-[40px] rounded-[12px] border border-[#DBE6E1] dark:border-[#203A3E] px-4 py-2 text-xs font-bold"
                      >
                        Отложить
                      </button>
                      <button
                        type="button"
                        disabled={busyId === dec.id}
                        onClick={() => handleResolve(dec, 'rejected')}
                        className="min-h-[40px] rounded-[12px] border border-[#C83D47]/50 text-[#C83D47] px-4 py-2 text-xs font-bold"
                      >
                        Отклонить
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
