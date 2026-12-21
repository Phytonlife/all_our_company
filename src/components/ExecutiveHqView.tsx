import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowRight,
  Users,
  Wallet,
  Building2,
  ShieldAlert,
  LayoutDashboard,
  Sparkles,
  Plus,
} from 'lucide-react';
import type { AuthUser, ExecutiveDecision, Growth4DataBundle } from '../types/growth4';
import { api } from '../services/api';

interface ExecutiveHqViewProps {
  user: AuthUser;
  data: Growth4DataBundle;
  onRefresh: () => Promise<void>;
  onNavigate: (tab: string) => void;
  legacyDealsCount: number;
  legacyExpensesTotal: number;
}

export const ExecutiveHqView: React.FC<ExecutiveHqViewProps> = ({
  user,
  data,
  onRefresh,
  onNavigate,
  legacyDealsCount,
  legacyExpensesTotal,
}) => {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [noteById, setNoteById] = useState<Record<string, string>>({});
  const [showNewDec, setShowNewDec] = useState(false);
  const [decTitle, setDecTitle] = useState('');
  const [decSummary, setDecSummary] = useState('');
  const [decImpact, setDecImpact] = useState('');
  const [error, setError] = useState('');

  // Strictly REAL (non-demo) records for metrics
  const realPayments = data.payments.filter(p => !p.isDemo);
  const realRevenue = realPayments.reduce((sum, p) => sum + Math.max(0, p.grossAmountKZT - p.refundedAmountKZT), 0);
  const realCommissionsOwed = data.commissionEntries
    .filter(c => !c.isDemo && c.status !== 'paid')
    .reduce((sum, c) => sum + c.amountKZT, 0);
  const realBusinesses = data.businesses.filter(b => !b.isDemo);
  const realVisits = data.visits.filter(v => !v.isDemo);
  const realOnboarding = data.onboardingProjects.filter(p => !p.isDemo);
  const activePartners = data.users.filter(u => u.active && u.role !== 'founder' && u.role !== 'operations');
  const pendingDecisions = data.decisions.filter(d => d.status === 'pending');
  const todayStr = new Date().toISOString().slice(0, 10);
  const overdueDelegated = data.delegatedTasks.filter(
    t => t.status !== 'done' && t.status !== 'cancelled' && t.dueDate < todayStr
  );
  const allowedFeaturesCount = data.productFeatures.filter(f => f.allowedToSell).length;
  const restrictedFeaturesCount = data.productFeatures.length - allowedFeaturesCount;
  const activeCitiesCount = data.cities.filter(c => c.status === 'active' || c.status === 'profitable' || c.status === 'pilot').length;
  const noResult48hCount = realOnboarding.filter(o => o.healthStatus === 'no_result_48h').length;

  const canResolve = user.role === 'founder' || user.role === 'operations';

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
    <div className="space-y-6 pb-8">
      {/* Header Banner */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div>
          <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            Growth OS 4.0 · 6AI Business Growth System
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1">
            Кабинет руководителя
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Показатели ниже считаются только по подтверждённым рабочим записям. Учебные примеры исключены.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>90-дневная карта (v3)</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('ai-assistant')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-white"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI-сводка</span>
          </button>
        </div>
      </div>

      {/* Warning Gates */}
      {!data.commissionPlan.approvedByFounder && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-400/50 bg-amber-50 dark:bg-amber-950/30 p-4 text-xs text-amber-900 dark:text-amber-200">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="w-5 h-5 shrink-0 text-amber-500 mt-0.5" />
            <div>
              <strong>Партнёрские ставки ещё не утверждены.</strong> До подтверждения реальные выплаты комиссий заблокированы.
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('commissions')}
            className="shrink-0 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold px-3 py-1.5 text-xs"
          >
            Открыть комиссии
          </button>
        </div>
      )}

      {/* Primary Real KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => onNavigate('commissions')}
          className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-emerald-500/60 transition shadow-sm"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs">
            <span>Подтв. выручка</span>
            <Wallet className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-2">
            {realRevenue.toLocaleString('ru-RU')} ₸
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Оплат: {realPayments.length} · Комиссии: {realCommissionsOwed.toLocaleString('ru-RU')} ₸
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('sales-field')}
          className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-sky-500/60 transition shadow-sm"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs">
            <span>Полевые продажи</span>
            <Building2 className="w-4 h-4 text-sky-500" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-2">
            {realBusinesses.length} точек
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Визитов: {realVisits.length} · CRM-сделок: {legacyDealsCount}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('partners-academy')}
          className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-indigo-500/60 transition shadow-sm"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs">
            <span>Команда и заявки</span>
            <Users className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-2">
            {activePartners.length} актив.
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Заявок партнёров: {data.partnerApplications.length}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('delegation')}
          className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-rose-500/60 transition shadow-sm"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs">
            <span>Просрочено поручений</span>
            <Clock className="w-4 h-4 text-rose-500" />
          </div>
          <div className={`text-xl sm:text-2xl font-bold mt-2 ${overdueDelegated.length > 0 ? 'text-rose-500' : 'text-slate-900 dark:text-white'}`}>
            {overdueDelegated.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Всего делегировано: {data.delegatedTasks.length}
          </div>
        </button>
      </div>

      {/* Autonomy & Readiness Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <button
          type="button"
          onClick={() => onNavigate('onboarding')}
          className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:bg-slate-50 dark:hover:bg-slate-800/70"
        >
          <div className="text-slate-500 dark:text-slate-400">Готовность 6AI к продажам</div>
          <div className="text-base font-bold text-slate-900 dark:text-white mt-1">
            {allowedFeaturesCount} / {data.productFeatures.length} разрешено
          </div>
          <div className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">
            Заблокировано к обещанию: {restrictedFeaturesCount}
          </div>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('onboarding')}
          className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:bg-slate-50 dark:hover:bg-slate-800/70"
        >
          <div className="text-slate-500 dark:text-slate-400">Пилоты и внедрения</div>
          <div className="text-base font-bold text-slate-900 dark:text-white mt-1">
            {realOnboarding.length} реальных
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Без результата 48ч: {noResult48hCount}
          </div>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('scaling')}
          className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:bg-slate-50 dark:hover:bg-slate-800/70"
        >
          <div className="text-slate-500 dark:text-slate-400">Города и расширение</div>
          <div className="text-base font-bold text-slate-900 dark:text-white mt-1">
            {activeCitiesCount} в работе / {data.cities.length} всего
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Сравнение Актобе / Актау готово
          </div>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('opportunities')}
          className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:bg-slate-50 dark:hover:bg-slate-800/70"
        >
          <div className="text-slate-500 dark:text-slate-400">Гранты и расходы</div>
          <div className="text-base font-bold text-slate-900 dark:text-white mt-1">
            {data.opportunities.length} возможностей
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Подтв. расходы (v3): {legacyExpensesTotal.toLocaleString('ru-RU')} ₸
          </div>
        </button>
      </div>

      {/* Founder Decisions Inbox */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              <span>Требует моего решения ({pendingDecisions.length})</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Команда готовит варианты — вы нажимаете действие, и задача автоматически уходит в работу.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowNewDec(v => !v)}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Добавить</span>
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-50 dark:bg-rose-950/40 p-3 text-xs text-rose-700 dark:text-rose-200">
            {error}
          </div>
        )}

        {showNewDec && (
          <form onSubmit={handleCreateDecision} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <input
              required
              value={decTitle}
              onChange={e => setDecTitle(e.target.value)}
              placeholder="Суть решения"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
            <textarea
              value={decSummary}
              onChange={e => setDecSummary(e.target.value)}
              placeholder="Факты и варианты выбора"
              rows={2}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
            <input
              value={decImpact}
              onChange={e => setDecImpact(e.target.value)}
              placeholder="Финансовый эффект"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <button type="submit" className="rounded-xl bg-emerald-600 text-white px-4 py-2 text-xs font-semibold">Создать</button>
              <button type="button" onClick={() => setShowNewDec(false)} className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs">Отмена</button>
            </div>
          </form>
        )}

        {pendingDecisions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-slate-500 flex flex-col items-center gap-2">
            <CheckCircle2 className="w-7 h-7 text-emerald-500" />
            <span>Нет открытых решений, ожидающих вашего подтверждения.</span>
          </div>
        ) : (
          <div className="space-y-3">
            {pendingDecisions.map(dec => (
              <div
                key={dec.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className={`font-semibold uppercase ${dec.priority === 'critical' ? 'text-rose-500' : 'text-amber-500'}`}>
                        {dec.priority === 'critical' ? 'Критично' : 'Высокий приоритет'}
                      </span>
                      <span className="text-slate-400">· Срок: {dec.dueDate}</span>
                    </div>
                    <h4 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">{dec.title}</h4>
                  </div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{dec.summary}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-950 p-2.5 border border-slate-200 dark:border-slate-800">
                    <span className="font-semibold text-slate-500">Факты:</span>{' '}
                    <span className="text-slate-700 dark:text-slate-300">{dec.facts || 'Не указано'}</span>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-950 p-2.5 border border-slate-200 dark:border-slate-800">
                    <span className="font-semibold text-slate-500">Влияние:</span>{' '}
                    <span className="text-slate-700 dark:text-slate-300">{dec.financialImpact}</span>
                  </div>
                </div>
                {canResolve && (
                  <div className="space-y-2 pt-1">
                    <input
                      value={noteById[dec.id] || ''}
                      onChange={e => setNoteById(prev => ({ ...prev, [dec.id]: e.target.value }))}
                      placeholder={`Комментарий (рекомендовано: ${dec.recommendedOption})`}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyId === dec.id}
                        onClick={() => handleResolve(dec, 'approved')}
                        className="rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 text-xs font-semibold"
                      >
                        Одобрить
                      </button>
                      <button
                        type="button"
                        disabled={busyId === dec.id}
                        onClick={() => handleResolve(dec, 'delegated')}
                        className="rounded-xl bg-sky-600 hover:bg-sky-500 text-white px-3 py-1.5 text-xs font-semibold"
                      >
                        Делегировать
                      </button>
                      <button
                        type="button"
                        disabled={busyId === dec.id}
                        onClick={() => handleResolve(dec, 'clarify')}
                        className="rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium"
                      >
                        Уточнить
                      </button>
                      <button
                        type="button"
                        disabled={busyId === dec.id}
                        onClick={() => handleResolve(dec, 'deferred')}
                        className="rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium"
                      >
                        Отложить
                      </button>
                      <button
                        type="button"
                        disabled={busyId === dec.id}
                        onClick={() => handleResolve(dec, 'rejected')}
                        className="rounded-xl border border-rose-400/60 text-rose-600 dark:text-rose-400 px-3 py-1.5 text-xs font-medium"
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

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { label: 'Обучение и партнёры', sub: '28 категорий, анкеты, допуск', tab: 'partners-academy' },
          { label: 'Расчёт найма и часов', sub: 'Дефицит часов и кандидаты', tab: 'hiring' },
          { label: 'Мониторинг грантов', sub: 'Официальные источники и проверка', tab: 'opportunities' },
        ].map(item => (
          <button
            key={item.tab}
            type="button"
            onClick={() => onNavigate(item.tab)}
            className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3.5 text-left hover:border-emerald-500/50 transition"
          >
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">{item.label}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">{item.sub}</div>
            </div>
            <ArrowRight className="w-4 h-4 text-emerald-500 shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
};
