import React, { useState } from 'react';
import {
  TrendingUp,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Target,
  Plus,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import type { Growth6State } from '../types/growth6';
import type { Growth4DataBundle } from '../types/growth4';
import { SectionIllustration } from './GrowthIllustrations';

interface GrowthControlCenterViewProps {
  g6: Growth6State;
  data: Growth4DataBundle;
  onUpdateG6: (next: Growth6State) => void;
  onCreateDelegatedTask: (title: string, goal: string, direction: string, assigneeName: string) => Promise<void>;
  onNavigate: (tab: string) => void;
  founderDailyLimitMinutes: number;
  operationsDailyLimitMinutes: number;
}

export const GrowthControlCenterView: React.FC<GrowthControlCenterViewProps> = ({
  g6,
  data,
  onUpdateG6,
  onCreateDelegatedTask,
  onNavigate,
  founderDailyLimitMinutes,
  operationsDailyLimitMinutes,
}) => {
  const [notice, setNotice] = useState('');
  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 2800);
  };

  // Real non-demo records only
  const realPayments = data.payments.filter(p => !p.isDemo);
  const confirmedPaidCount = realPayments.filter(p => p.status === 'confirmed').length;
  const confirmedRevenueKZT = realPayments
    .filter(p => p.status === 'confirmed')
    .reduce((s, p) => s + Math.max(0, p.grossAmountKZT - p.refundedAmountKZT), 0);
  const realBusinesses = data.businesses.filter(b => !b.isDemo);
  const realVisits = data.visits.filter(v => !v.isDemo);
  const realDemos = realVisits.filter(v => v.outcome === 'demo_done' || v.outcome === 'pilot_requested').length;
  const realPilots = data.onboardingProjects.filter(o => !o.isDemo).length;
  const realTasks = data.delegatedTasks.filter(t => !t.isDemo);
  const doneTasks = realTasks.filter(t => t.status === 'done').length;
  const pendingDecisions = data.decisions.filter(d => !d.isDemo && d.status === 'pending');

  // 4 independent progress levels
  const lpDone = g6.launchPlan30.filter(x => x.done).length;
  const lpPct = g6.launchPlan30.length > 0 ? Math.round((lpDone / g6.launchPlan30.length) * 100) : 0;

  const actionsScore = Math.min(100, Math.round((lpDone / Math.max(1, g6.launchPlan30.length)) * 60 + Math.min(40, (realVisits.length / 20) * 40)));
  const resultsScore = Math.min(100, Math.round(Math.min(50, (realDemos / 10) * 50) + Math.min(50, (realPilots / 5) * 50)));
  const moneyScore = Math.min(100, Math.round((confirmedPaidCount / 5) * 100));
  const assignedRoles = g6.orgRoles.filter(r => r.assignedTo.trim()).length;
  const channelsWithOwner = g6.channels.filter(c => c.passport.ownerName.trim()).length;
  const nonFounderRoles = g6.orgRoles.filter(
    r => r.assignedTo.trim() && !r.assignedTo.includes('Основатель')
  ).length;
  const autonomyScore = Math.min(
    100,
    Math.round((channelsWithOwner / g6.channels.length) * 45 + (nonFounderRoles / 10) * 55)
  );

  // Real bottleneck detector
  const bottlenecks: Array<{ id: string; title: string; reason: string; actionLabel: string; direction: string; assignee: string }> = [];
  if (g6.channels.some(c => !c.passport.ownerName.trim())) {
    const missing = g6.channels.filter(c => !c.passport.ownerName.trim()).length;
    bottlenecks.push({
      id: 'bn-owners',
      title: `У ${missing} направлений продвижения нет ответственного`,
      reason: 'Каналы без владельца стоят на месте и не дают заявок.',
      actionLabel: 'Назначить владельцев',
      direction: 'Управление',
      assignee: 'Операционный директор (Супруга)',
    });
  }
  if (realBusinesses.length < 10) {
    bottlenecks.push({
      id: 'bn-base',
      title: 'Недостаточно точек для маршрутов в Атырау',
      reason: `Сейчас в базе ${realBusinesses.length} реальных точек (ориентир запуска: 50).`,
      actionLabel: 'Собрать 20 точек района',
      direction: 'Продажи',
      assignee: 'Операционный директор (Супруга)',
    });
  }
  if (g6.marketingPartners.length === 0) {
    bottlenecks.push({
      id: 'bn-smm',
      title: 'Не запущена воронка SMM-агентств и мобилографов',
      reason: 'Нет ни одного активного партнёрского контакта с датой следующего шага.',
      actionLabel: 'Добавить 10 агентств',
      direction: 'Партнёры',
      assignee: 'Операционный директор (Супруга)',
    });
  }
  if (realDemos > 0 && realPilots === 0) {
    bottlenecks.push({
      id: 'bn-pilot',
      title: 'Демонстрации не переходят в пилоты',
      reason: `Проведено демо: ${realDemos}, запущено пилотов: 0.`,
      actionLabel: 'Проверить сценарий закрытия',
      direction: 'Продажи',
      assignee: 'Основатель (CEO)',
    });
  }
  if (realPilots > 0 && confirmedPaidCount === 0) {
    bottlenecks.push({
      id: 'bn-paid',
      title: 'Нет подтверждённых оплат после пилотов',
      reason: `Активных пилотов: ${realPilots}, подтверждённых оплат: 0.`,
      actionLabel: 'Провести разбор пилотов',
      direction: 'Внедрение',
      assignee: 'Основатель (CEO)',
    });
  }

  const overdueTasks = realTasks.filter(
    t => t.status !== 'done' && t.status !== 'cancelled' && t.dueDate && t.dueDate < new Date().toISOString().slice(0, 10)
  );
  const founderBusy = g6.orgRoles
    .filter(r => r.assignedTo.includes('Основатель'))
    .reduce((s, r) => s + r.busyHoursWeek, 0);
  const opsBusy = g6.orgRoles
    .filter(r => r.assignedTo.includes('Супруга'))
    .reduce((s, r) => s + r.busyHoursWeek, 0);
  const founderLimitWeek = Math.round((founderDailyLimitMinutes * 6) / 60);
  const opsLimitWeek = Math.round((operationsDailyLimitMinutes * 6) / 60);

  const toggleLaunchItem = (id: string) => {
    onUpdateG6({
      ...g6,
      launchPlan30: g6.launchPlan30.map(item => (item.id === id ? { ...item, done: !item.done } : item)),
    });
  };

  return (
    <div className="space-y-6 pb-8 animate-gos-in">
      {/* Header */}
      <section className="gos-card p-6 sm:p-7 bg-gradient-to-br from-[#DBF5E9] via-[#F2F8F6] to-[#E2EEFF] dark:from-[#123B32] dark:via-[#11262A] dark:to-[#152D46]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-[18px] bg-white/80 dark:bg-[#112124]/80 p-1.5 shrink-0 hidden sm:flex items-center justify-center">
              <SectionIllustration kind="roadmap" className="w-full h-full" />
            </div>
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#122F33] dark:text-[#EDF6F3] tracking-tight">
                Как развивается 6AI
              </h2>
              <p className="text-sm text-[#506864] dark:text-[#B3CCC6] mt-1 max-w-2xl">
                4 независимых уровня прогресса без фиктивных цифр, поиск узких мест, 15-минутный режим руководителя и план запуска на 30 дней.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('promotion-machine')}
              className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#007459] text-white px-4 py-2.5 text-xs font-bold"
            >
              <span>Машина продвижения</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {notice && (
        <div className="rounded-[14px] bg-[#007459] text-white px-4 py-3 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* 4 Independent Progress Levels */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: '1. Действия',
            pct: actionsScore,
            detail: `План 30 дней: ${lpDone}/${g6.launchPlan30.length} · Визиты: ${realVisits.length}`,
            color: 'bg-[#1D4ED8]',
          },
          {
            label: '2. Результаты',
            pct: resultsScore,
            detail: `Демо: ${realDemos} · Пилоты: ${realPilots}`,
            color: 'bg-[#007459]',
          },
          {
            label: '3. Деньги',
            pct: moneyScore,
            detail: `${confirmedRevenueKZT.toLocaleString('ru-RU')} ₸ · Опл.: ${confirmedPaidCount}`,
            color: 'bg-[#E68A00]',
          },
          {
            label: '4. Самостоятельность',
            pct: autonomyScore,
            detail: `Роли: ${assignedRoles}/${g6.orgRoles.length} · Каналы с отв.: ${channelsWithOwner}/30`,
            color: 'bg-[#8069DD]',
          },
        ].map(level => (
          <div key={level.label} className="gos-card p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#506864] dark:text-[#9CB7B1]">{level.label}</span>
              <span className="text-2xl font-extrabold tabular-nums text-[#122F33] dark:text-[#EDF6F3]">
                {level.pct}%
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[#F0F5F1] dark:bg-[#162B2E] overflow-hidden">
              <div className={`h-full rounded-full ${level.color} transition-all`} style={{ width: `${level.pct}%` }} />
            </div>
            <div className="text-[11px] text-[#506864] dark:text-[#9CB7B1] tabular-nums">{level.detail}</div>
          </div>
        ))}
      </div>

      {/* 15-Minute Founder Mode + Bottlenecks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="gos-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-extrabold text-[#122F33] dark:text-[#EDF6F3] flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#007459]" />
              <span>Режим руководителя — 15 минут в день</span>
            </h3>
            <span className="rounded-[8px] bg-[#DBF5E9] dark:bg-[#123B32] text-[#005E48] dark:text-[#6EE7B7] px-2 py-0.5 text-[11px] font-bold">
              Сводка
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
            <div className="rounded-[14px] bg-[#F6F9F6] dark:bg-[#0B181A] p-3">
              <div className="text-[#506864] dark:text-[#9CB7B1]">Решений ждёт</div>
              <div className="text-xl font-extrabold mt-0.5">{pendingDecisions.length}</div>
            </div>
            <div className="rounded-[14px] bg-[#F6F9F6] dark:bg-[#0B181A] p-3">
              <div className="text-[#C83D47]">Просрочено задач</div>
              <div className="text-xl font-extrabold text-[#C83D47] mt-0.5">{overdueTasks.length}</div>
            </div>
            <div className="rounded-[14px] bg-[#F6F9F6] dark:bg-[#0B181A] p-3">
              <div className="text-[#506864] dark:text-[#9CB7B1]">Моя загрузка/нед</div>
              <div className={`text-lg font-extrabold mt-0.5 ${founderBusy > founderLimitWeek ? 'text-[#C83D47]' : ''}`}>
                {founderBusy}ч / {founderLimitWeek}ч
              </div>
            </div>
            <div className="rounded-[14px] bg-[#F6F9F6] dark:bg-[#0B181A] p-3">
              <div className="text-[#506864] dark:text-[#9CB7B1]">Загрузка супруги</div>
              <div className={`text-lg font-extrabold mt-0.5 ${opsBusy > opsLimitWeek ? 'text-[#C83D47]' : ''}`}>
                {opsBusy}ч / {opsLimitWeek}ч
              </div>
            </div>
          </div>

          <div className="rounded-[14px] border border-[#DBE6E1] dark:border-[#203A3E] p-3.5 text-xs space-y-1.5">
            <div className="font-bold flex items-center gap-1.5 text-[#122F33] dark:text-[#EDF6F3]">
              <ShieldCheck className="w-4 h-4 text-[#007459]" />
              <span>Сигнал к найму / передаче</span>
            </div>
            <p className="text-[#506864] dark:text-[#9CB7B1]">
              {founderBusy > founderLimitWeek || opsBusy > opsLimitWeek
                ? 'Загрузка выше лимита — рекомендуется передать повторяющиеся задачи в «Найм и загрузка».'
                : `Загрузка в пределах нормы. Задачи в системе: выполнено ${doneTasks} из ${realTasks.length}.`}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('hq')}
                className="rounded-[10px] bg-[#007459] text-white px-3 py-1.5 font-bold"
              >
                Открыть решения
              </button>
              <button
                type="button"
                onClick={() => onNavigate('hiring')}
                className="rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] px-3 py-1.5 font-bold"
              >
                Найм и загрузка
              </button>
            </div>
          </div>
        </div>

        {/* Bottleneck Detector */}
        <div className="gos-card p-5 space-y-3">
          <h3 className="text-lg font-extrabold text-[#122F33] dark:text-[#EDF6F3] flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-[#E68A00]" />
            <span>Что мешает росту</span>
          </h3>
          {bottlenecks.length === 0 ? (
            <div className="rounded-[14px] bg-[#DBF5E9] dark:bg-[#123B32] p-4 text-xs font-bold text-[#005E48] dark:text-[#6EE7B7]">
              Критических узких мест по текущим данным не обнаружено. Продолжайте плановый запуск.
            </div>
          ) : (
            <div className="space-y-2.5">
              {bottlenecks.map(bn => (
                <div
                  key={bn.id}
                  className="rounded-[14px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-extrabold text-[#122F33] dark:text-[#EDF6F3]">{bn.title}</div>
                    <div className="text-[#506864] dark:text-[#9CB7B1] mt-0.5">{bn.reason}</div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await onCreateDelegatedTask(bn.actionLabel, bn.reason, bn.direction, bn.assignee);
                      flash(`Создано поручение: ${bn.actionLabel}`);
                    }}
                    className="inline-flex items-center gap-1 rounded-[10px] bg-[#007459] text-white px-3 py-2 font-bold shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Создать поручение</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 30-Day Atyrau Launch Plan */}
      <div className="gos-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-extrabold text-[#122F33] dark:text-[#EDF6F3] flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[#007459]" />
              <span>Начальный план запуска в Атырау на 30 дней</span>
            </h3>
            <p className="text-xs text-[#506864] dark:text-[#9CB7B1]">
              Рабочая гипотеза запуска — отметьте реальные шаги по мере выполнения. Выполнено: {lpPct}%.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {([1, 2, 3, 4] as const).map(week => {
            const items = g6.launchPlan30.filter(i => i.week === week);
            return (
              <div key={week} className="rounded-[16px] bg-[#F6F9F6] dark:bg-[#0B181A] border border-[#DBE6E1] dark:border-[#203A3E] p-3.5 space-y-2.5">
                <div className="text-xs font-extrabold text-[#007459] dark:text-[#6EE7B7]">Неделя {week}</div>
                <div className="space-y-2">
                  {items.map(item => (
                    <label key={item.id} className="flex items-start gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.done}
                        onChange={() => toggleLaunchItem(item.id)}
                        className="mt-0.5 accent-[#007459]"
                      />
                      <span className={item.done ? 'line-through text-[#506864] dark:text-[#9CB7B1]' : 'text-[#122F33] dark:text-[#EDF6F3]'}>
                        {item.title}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Growth Goals Ladder (5 -> 1000 clients) */}
      <div className="gos-card p-5 space-y-4">
        <h3 className="text-lg font-extrabold text-[#122F33] dark:text-[#EDF6F3] flex items-center gap-2">
          <Target className="w-5 h-5 text-[#007459]" />
          <span>Цели роста 6AI (5 → 1 000 платящих клиентов)</span>
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          {g6.growthGoals.map(goal => {
            const pct = Math.min(100, Math.round((confirmedPaidCount / goal.targetClients) * 100));
            return (
              <div key={goal.id} className="rounded-[14px] border border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6] dark:bg-[#0B181A] p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-sm text-[#122F33] dark:text-[#EDF6F3]">{goal.label}</span>
                  <span className="font-bold text-[#007459] dark:text-[#6EE7B7] tabular-nums">{pct}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-white dark:bg-[#162B2E] overflow-hidden">
                  <div className="h-full rounded-full bg-[#007459]" style={{ width: `${pct}%` }} />
                </div>
                <p className="text-[11px] text-[#506864] dark:text-[#9CB7B1] leading-snug">{goal.actionHint}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
