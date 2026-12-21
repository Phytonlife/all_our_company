import React, { useState } from 'react';
import {
  ArrowRight,
  X,
  UserCheck,
  AlertCircle,
  CheckCircle2,
  SlidersHorizontal,
  Sparkles,
  Search,
} from 'lucide-react';
import type { Growth6State, PromotionChannel, ChannelStatus } from '../types/growth6';
import { CHANNEL_STATUS_LABELS } from '../types/growth6';
import { GrowthLogoMark, SectionIllustration } from './GrowthIllustrations';

interface PromotionMachineViewProps {
  g6: Growth6State;
  onUpdateG6: (next: Growth6State) => void;
  onCreateDelegatedTask: (title: string, goal: string, direction: string, assigneeName: string) => Promise<void>;
  onNavigate: (tab: string) => void;
}

const GROUP_LABELS: Record<PromotionChannel['group'] | 'all', string> = {
  all: 'Все 30 направлений',
  sales: 'Продажи',
  partners: 'Партнёры',
  digital: 'Реклама и контент',
  events: 'Мероприятия',
  ecosystem: 'Госорганы и гранты',
  retention: 'Внедрение и удержание',
};

function statusTone(status: ChannelStatus, hasOwner: boolean): string {
  if (!hasOwner || status === 'needs_owner') {
    return 'bg-[#FDECEC] dark:bg-[#3A191D] text-[#C83D47] dark:text-[#FCA5A5]';
  }
  if (status === 'working' || status === 'automated' || status === 'scaling_ready') {
    return 'bg-[#DBF5E9] dark:bg-[#123B32] text-[#005E48] dark:text-[#6EE7B7]';
  }
  if (status === 'testing' || status === 'preparing') {
    return 'bg-[#E2EEFF] dark:bg-[#152D46] text-[#1D4ED8] dark:text-[#93C5FD]';
  }
  if (status === 'finding_partner' || status === 'needs_staff' || status === 'attention') {
    return 'bg-[#FFF1D5] dark:bg-[#3B3014] text-[#9A5B00] dark:text-[#FDE68A]';
  }
  return 'bg-[#F0F5F1] dark:bg-[#162B2E] text-[#506864] dark:text-[#9CB7B1]';
}

export const PromotionMachineView: React.FC<PromotionMachineViewProps> = ({
  g6,
  onUpdateG6,
  onCreateDelegatedTask,
  onNavigate,
}) => {
  const [group, setGroup] = useState<PromotionChannel['group'] | 'all'>('all');
  const [onlyMissingOwner, setOnlyMissingOwner] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  const filtered = g6.channels.filter(ch => {
    if (group !== 'all' && ch.group !== group) return false;
    if (onlyMissingOwner && ch.passport.ownerName.trim()) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      if (!ch.name.toLowerCase().includes(q) && !ch.shortDesc.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const selected = g6.channels.find(c => c.id === selectedId) || null;
  const withOwnerCount = g6.channels.filter(c => c.passport.ownerName.trim()).length;
  const missingOwnerCount = g6.channels.length - withOwnerCount;
  const workingCount = g6.channels.filter(
    c => c.status === 'working' || c.status === 'automated' || c.status === 'scaling_ready'
  ).length;
  const totalLeads = g6.channels.reduce((s, c) => s + c.leads, 0);
  const totalRevenue = g6.channels.reduce((s, c) => s + c.revenueKZT, 0);

  const showNotice = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  };

  const updateChannel = (id: string, updater: (ch: PromotionChannel) => PromotionChannel) => {
    const next: Growth6State = {
      ...g6,
      channels: g6.channels.map(ch => (ch.id === id ? updater(ch) : ch)),
    };
    onUpdateG6(next);
  };

  const assignQuickOwner = async (ch: PromotionChannel, owner: string, actionLabel: string, targetTab?: string) => {
    updateChannel(ch.id, prev => ({
      ...prev,
      status: prev.status === 'needs_owner' ? 'preparing' : prev.status,
      passport: { ...prev.passport, ownerName: owner, executorName: owner },
    }));
    await onCreateDelegatedTask(
      `Запустить канал: ${ch.name}`,
      ch.passport.benefit,
      GROUP_LABELS[ch.group],
      owner
    );
    showNotice(`${actionLabel}: ответственный назначен (${owner})`);
    if (targetTab) onNavigate(targetTab);
  };

  return (
    <div className="space-y-6 pb-8 animate-gos-in">
      {/* Center Visual Hub Banner */}
      <section className="gos-card p-6 sm:p-8 bg-gradient-to-br from-[#DBF5E9] via-[#EFF8F5] to-[#E2EEFF] dark:from-[#123B32] dark:via-[#11262A] dark:to-[#152D46]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <GrowthLogoMark className="w-12 h-12 mt-0.5" />
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#122F33] dark:text-[#EDF6F3] tracking-tight">
                Машина продвижения 6AI
              </h2>
              <p className="text-sm text-[#506864] dark:text-[#B3CCC6] mt-1 max-w-2xl">
                Все 30 направлений привлечения и роста в единой системе. У каждого канала есть паспорт процесса, владелец результата и следующий шаг.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0 text-xs">
            <div className="rounded-[16px] bg-white/90 dark:bg-[#112124]/90 border border-[#DBE6E1] dark:border-[#203A3E] p-3.5">
              <div className="text-[#506864] dark:text-[#9CB7B1]">С владельцем</div>
              <div className="text-xl font-extrabold tabular-nums mt-0.5">{withOwnerCount}/{g6.channels.length}</div>
            </div>
            <div className="rounded-[16px] bg-white/90 dark:bg-[#112124]/90 border border-[#DBE6E1] dark:border-[#203A3E] p-3.5">
              <div className="text-[#C83D47]">Без отв.</div>
              <div className="text-xl font-extrabold tabular-nums text-[#C83D47] mt-0.5">{missingOwnerCount}</div>
            </div>
            <div className="rounded-[16px] bg-white/90 dark:bg-[#112124]/90 border border-[#DBE6E1] dark:border-[#203A3E] p-3.5">
              <div className="text-[#506864] dark:text-[#9CB7B1]">Работает</div>
              <div className="text-xl font-extrabold tabular-nums text-[#007459] dark:text-[#6EE7B7] mt-0.5">{workingCount}</div>
            </div>
            <div className="rounded-[16px] bg-white/90 dark:bg-[#112124]/90 border border-[#DBE6E1] dark:border-[#203A3E] p-3.5">
              <div className="text-[#506864] dark:text-[#9CB7B1]">Лиды / Выручка</div>
              <div className="text-sm font-extrabold tabular-nums mt-1">{totalLeads} · {totalRevenue.toLocaleString('ru-RU')} ₸</div>
            </div>
          </div>
        </div>
      </section>

      {toast && (
        <div className="rounded-[14px] bg-[#007459] text-white px-4 py-3 text-xs font-bold flex items-center gap-2 shadow-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Filters Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
          {(Object.keys(GROUP_LABELS) as Array<PromotionChannel['group'] | 'all'>).map(key => (
            <button
              key={key}
              type="button"
              onClick={() => setGroup(key)}
              className={`px-3.5 py-2 rounded-[12px] text-xs font-bold whitespace-nowrap shrink-0 border transition ${
                group === key
                  ? 'bg-[#007459] text-white border-[#007459]'
                  : 'bg-white dark:bg-[#112124] text-[#506864] dark:text-[#9CB7B1] border-[#DBE6E1] dark:border-[#203A3E] hover:border-[#007459]'
              }`}
            >
              {GROUP_LABELS[key]}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-[#506864] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Найти канал..."
              className="pl-9 pr-3 py-2 rounded-[12px] border border-[#DBE6E1] dark:border-[#203A3E] bg-white dark:bg-[#112124] text-xs w-44 sm:w-52"
            />
          </div>
          <button
            type="button"
            onClick={() => setOnlyMissingOwner(v => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-[12px] text-xs font-bold border whitespace-nowrap ${
              onlyMissingOwner
                ? 'bg-[#C83D47] text-white border-[#C83D47]'
                : 'bg-white dark:bg-[#112124] text-[#C83D47] border-[#DBE6E1] dark:border-[#203A3E]'
            }`}
          >
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Нет отв. ({missingOwnerCount})</span>
          </button>
        </div>
      </div>

      {/* 30 Channel Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map(ch => {
          const hasOwner = Boolean(ch.passport.ownerName.trim());
          const pct = ch.monthlyGoal > 0 ? Math.min(100, Math.round((ch.actualCount / ch.monthlyGoal) * 100)) : 0;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => setSelectedId(ch.id)}
              className="gos-card gos-card-interactive p-5 text-left flex flex-col justify-between gap-4 group"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                    <span className="text-[#506864] dark:text-[#9CB7B1] tabular-nums">
                      {String(ch.number).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={`px-2 py-0.5 rounded-[8px] ${statusTone(ch.status, hasOwner)}`}>
                      {hasOwner ? CHANNEL_STATUS_LABELS[ch.status] : 'Нет ответственного'}
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold leading-snug text-[#122F33] dark:text-[#EDF6F3]">
                    {ch.name}
                  </h3>
                  <p className="text-xs text-[#506864] dark:text-[#9CB7B1]">{ch.shortDesc}</p>
                </div>
                <div className="w-16 h-14 rounded-[14px] bg-[#F6F9F6] dark:bg-[#0B181A] p-1 flex items-center justify-center shrink-0">
                  <SectionIllustration kind={ch.illustrationKey} className="w-full h-full" />
                </div>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between text-[#506864] dark:text-[#9CB7B1]">
                  <span className="truncate font-semibold">
                    {hasOwner ? ch.passport.ownerName : 'Назначьте ответственного'}
                  </span>
                  <span className="font-extrabold tabular-nums text-[#122F33] dark:text-[#EDF6F3] shrink-0">
                    {ch.actualCount}/{ch.monthlyGoal} ({pct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#F0F5F1] dark:bg-[#162B2E] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#007459] dark:bg-[#149A78] transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] tabular-nums">
                  <div>
                    <span className="text-[#506864] dark:text-[#9CB7B1]">Лиды: </span>
                    <strong>{ch.leads}</strong>
                  </div>
                  <div>
                    <span className="text-[#506864] dark:text-[#9CB7B1]">Демо: </span>
                    <strong>{ch.demos}</strong>
                  </div>
                  <div>
                    <span className="text-[#506864] dark:text-[#9CB7B1]">Оплаты: </span>
                    <strong>{ch.payments}</strong>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#DBE6E1] dark:border-[#203A3E] text-xs">
                <span className="text-[#506864] dark:text-[#9CB7B1] truncate">{ch.nextAction}</span>
                <span className="inline-flex items-center gap-1 font-bold text-[#007459] dark:text-[#6EE7B7] shrink-0">
                  Паспорт
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Process Passport Drawer / Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-[#122F33]/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-[26px] border border-[#DBE6E1] dark:border-[#203A3E] bg-white dark:bg-[#112124] text-[#122F33] dark:text-[#EDF6F3] shadow-2xl p-5 sm:p-7 space-y-5 animate-gos-in">
            <div className="flex items-start justify-between gap-4 border-b border-[#DBE6E1] dark:border-[#203A3E] pb-4">
              <div className="space-y-1">
                <div className="text-xs font-bold text-[#007459] dark:text-[#6EE7B7]">
                  Паспорт процесса · #{String(selected.number).padStart(2, '0')} · {GROUP_LABELS[selected.group]}
                </div>
                <h3 className="text-2xl font-extrabold">{selected.name}</h3>
                <p className="text-sm text-[#506864] dark:text-[#9CB7B1]">{selected.passport.benefit}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="p-2 rounded-[10px] hover:bg-[#F0F5F1] dark:hover:bg-[#162B2E] text-[#506864]"
                aria-label="Закрыть паспорт"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Delegation Buttons */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-[#506864] dark:text-[#9CB7B1] flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-[#007459]" />
                <span>Назначение владельца результата</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void assignQuickOwner(selected, 'Основатель (CEO)', 'Взял на себя')}
                  className="rounded-[12px] bg-[#007459] hover:bg-[#005E48] text-white px-3.5 py-2 text-xs font-bold"
                >
                  Взять на себя
                </button>
                <button
                  type="button"
                  onClick={() => void assignQuickOwner(selected, 'Операционный директор (Супруга)', 'Передано супруге')}
                  className="rounded-[12px] bg-[#DBF5E9] dark:bg-[#123B32] text-[#005E48] dark:text-[#6EE7B7] px-3.5 py-2 text-xs font-bold"
                >
                  Передать супруге
                </button>
                <button
                  type="button"
                  onClick={() => void assignQuickOwner(selected, 'Партнёр', 'Передано в партнёры', 'org-partners')}
                  className="rounded-[12px] bg-[#E2EEFF] dark:bg-[#152D46] text-[#1D4ED8] dark:text-[#93C5FD] px-3.5 py-2 text-xs font-bold"
                >
                  Передать партнёру
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('hiring')}
                  className="rounded-[12px] border border-[#DBE6E1] dark:border-[#203A3E] px-3.5 py-2 text-xs font-bold hover:border-[#007459]"
                >
                  Нанять специалиста
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateChannel(selected.id, prev => ({ ...prev, status: 'automated' }));
                    showNotice('Канал помечен как автоматизируемый — проверьте правила в разделе Маркетинг.');
                  }}
                  className="inline-flex items-center gap-1 rounded-[12px] border border-[#DBE6E1] dark:border-[#203A3E] px-3.5 py-2 text-xs font-bold hover:border-[#007459]"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#007459]" />
                  <span>Автоматизировать</span>
                </button>
              </div>
            </div>

            {/* Editable Status & Actuals */}
            <div className="rounded-[18px] bg-[#F6F9F6] dark:bg-[#0B181A] border border-[#DBE6E1] dark:border-[#203A3E] p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="font-bold text-[#506864] dark:text-[#9CB7B1] flex items-center gap-1 mb-1">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Статус
                </label>
                <select
                  value={selected.status}
                  onChange={e => updateChannel(selected.id, prev => ({ ...prev, status: e.target.value as ChannelStatus }))}
                  className="w-full rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-white dark:bg-[#112124] px-3 py-2 font-semibold"
                >
                  {(Object.keys(CHANNEL_STATUS_LABELS) as ChannelStatus[]).map(st => (
                    <option key={st} value={st}>{CHANNEL_STATUS_LABELS[st]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold text-[#506864] dark:text-[#9CB7B1] block mb-1">Цель/мес</label>
                <input
                  type="number"
                  min={0}
                  value={selected.monthlyGoal}
                  onChange={e => updateChannel(selected.id, prev => ({ ...prev, monthlyGoal: Math.max(0, Number(e.target.value) || 0) }))}
                  className="w-full rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-white dark:bg-[#112124] px-3 py-2 tabular-nums font-bold"
                />
              </div>
              <div>
                <label className="font-bold text-[#506864] dark:text-[#9CB7B1] block mb-1">Факт</label>
                <input
                  type="number"
                  min={0}
                  value={selected.actualCount}
                  onChange={e => updateChannel(selected.id, prev => ({ ...prev, actualCount: Math.max(0, Number(e.target.value) || 0) }))}
                  className="w-full rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-white dark:bg-[#112124] px-3 py-2 tabular-nums font-bold"
                />
              </div>
              <div>
                <label className="font-bold text-[#506864] dark:text-[#9CB7B1] block mb-1">Лиды</label>
                <input
                  type="number"
                  min={0}
                  value={selected.leads}
                  onChange={e => updateChannel(selected.id, prev => ({ ...prev, leads: Math.max(0, Number(e.target.value) || 0) }))}
                  className="w-full rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-white dark:bg-[#112124] px-3 py-2 tabular-nums font-bold"
                />
              </div>
              <div>
                <label className="font-bold text-[#506864] dark:text-[#9CB7B1] block mb-1">Демо</label>
                <input
                  type="number"
                  min={0}
                  value={selected.demos}
                  onChange={e => updateChannel(selected.id, prev => ({ ...prev, demos: Math.max(0, Number(e.target.value) || 0) }))}
                  className="w-full rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-white dark:bg-[#112124] px-3 py-2 tabular-nums font-bold"
                />
              </div>
              <div>
                <label className="font-bold text-[#506864] dark:text-[#9CB7B1] block mb-1">Оплаты</label>
                <input
                  type="number"
                  min={0}
                  value={selected.payments}
                  onChange={e => updateChannel(selected.id, prev => ({ ...prev, payments: Math.max(0, Number(e.target.value) || 0) }))}
                  className="w-full rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-white dark:bg-[#112124] px-3 py-2 tabular-nums font-bold"
                />
              </div>
              <div>
                <label className="font-bold text-[#506864] dark:text-[#9CB7B1] block mb-1">Выручка ₸</label>
                <input
                  type="number"
                  min={0}
                  value={selected.revenueKZT}
                  onChange={e => updateChannel(selected.id, prev => ({ ...prev, revenueKZT: Math.max(0, Number(e.target.value) || 0) }))}
                  className="w-full rounded-[10px] border border-[#DBE6E1] dark:border-[#203A3E] bg-white dark:bg-[#112124] px-3 py-2 tabular-nums font-bold"
                />
              </div>
            </div>

            {/* 20-Field Passport Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {[
                ['Запуск (триггер)', selected.passport.triggerEvent],
                ['Входные данные', selected.passport.inputsRequired],
                ['Владелец результата', selected.passport.ownerName || 'Нет ответственного'],
                ['Резервный исполнитель', selected.passport.backupName],
                ['Ожидаемый результат', selected.passport.expectedOutput],
                ['Передача дальше', `${selected.passport.handoffTo} → ${selected.passport.nextProcess}`],
                ['Срок / Бюджет', `${selected.passport.slaLabel} · ${selected.passport.budgetLabel}`],
                ['Инструменты', selected.passport.tools],
                ['Автоматизировано', selected.passport.automatedPart],
                ['Требует согласования', selected.passport.requiresApproval],
                ['Если остановилось', selected.passport.ifStalled],
                ['Инструкции', selected.passport.instructionsHint],
              ].map(([label, val]) => (
                <div key={label} className="rounded-[14px] border border-[#DBE6E1] dark:border-[#203A3E] p-3">
                  <div className="text-[11px] font-bold text-[#506864] dark:text-[#9CB7B1]">{label}</div>
                  <div className="font-semibold mt-0.5 leading-snug">{val}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
