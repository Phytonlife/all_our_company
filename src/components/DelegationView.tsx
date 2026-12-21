import React, { useState } from 'react';
import { Plus, CheckCircle2, Clock, UserCheck, AlertCircle, ArrowRightLeft } from 'lucide-react';
import type { AuthUser, DelegatedTask, ExtendedTaskStatus, Growth4DataBundle, SystemRole } from '../types/growth4';
import { ROLE_LABELS } from '../types/growth4';
import { api } from '../services/api';

interface DelegationViewProps {
  user: AuthUser;
  data: Growth4DataBundle;
  onRefresh: () => Promise<void>;
}

const STATUS_LABELS: Record<ExtendedTaskStatus, string> = {
  planned: 'Запланировано',
  assigned: 'Назначено',
  accepted: 'Принято',
  in_progress: 'В работе',
  waiting_external: 'Ждём внешнего ответа',
  blocked: 'Заблокировано',
  transferred: 'Передано',
  in_review: 'На проверке',
  done: 'Выполнено',
  cancelled: 'Отменено',
};

export const DelegationView: React.FC<DelegationViewProps> = ({ user, data, onRefresh }) => {
  const [filter, setFilter] = useState<'all' | 'overdue' | 'review' | 'waiting' | 'done'>('all');
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [goal, setGoal] = useState('');
  const [assigneeName, setAssigneeName] = useState('Операционный координатор');
  const [assigneeRole, setAssigneeRole] = useState<SystemRole>('operations');
  const [dueDate, setDueDate] = useState(new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10));
  const [priority, setPriority] = useState<'P0' | 'P1' | 'P2' | 'P3'>('P1');
  const [estimateMinutes, setEstimateMinutes] = useState(45);
  const [instructions, setInstructions] = useState('');
  const [error, setError] = useState('');

  const today = new Date().toISOString().slice(0, 10);

  const filtered = data.delegatedTasks.filter(t => {
    if (filter === 'overdue') return t.status !== 'done' && t.status !== 'cancelled' && t.dueDate < today;
    if (filter === 'review') return t.status === 'in_review';
    if (filter === 'waiting') return t.status === 'waiting_external';
    if (filter === 'done') return t.status === 'done';
    return true;
  });

  // Workload summary by assignee
  const workloadMap = new Map<string, { open: number; overdue: number; minutes: number }>();
  for (const t of data.delegatedTasks) {
    if (t.status === 'done' || t.status === 'cancelled') continue;
    const prev = workloadMap.get(t.assigneeName) || { open: 0, overdue: 0, minutes: 0 };
    prev.open += 1;
    if (t.dueDate < today) prev.overdue += 1;
    prev.minutes += t.estimateMinutes || 0;
    workloadMap.set(t.assigneeName, prev);
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.createDelegatedTask({
        title,
        goal,
        assigneeName,
        assigneeRole,
        dueDate,
        priority,
        estimateMinutes,
        instructions,
      });
      setTitle('');
      setGoal('');
      setInstructions('');
      setShowCreate(false);
      await onRefresh();
    } catch (err: any) {
      setError(err?.message || 'Ошибка создания задачи.');
    }
  };

  const handleStatus = async (task: DelegatedTask, status: ExtendedTaskStatus) => {
    setError('');
    try {
      await api.updateDelegatedTask(task.id, { status, acceptedByAssignee: status === 'accepted' ? true : task.acceptedByAssignee });
      await onRefresh();
    } catch (err: any) {
      setError(err?.message || 'Не удалось обновить статус.');
    }
  };

  const handleTransfer = async (task: DelegatedTask) => {
    const targetName = window.prompt('Кому передать задачу (имя или роль)?', 'Операционный координатор');
    if (!targetName || !targetName.trim()) return;
    setError('');
    try {
      await api.updateDelegatedTask(task.id, { assigneeName: targetName.trim() });
      await onRefresh();
    } catch (err: any) {
      setError(err?.message || 'Ошибка передачи.');
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Делегирование и поручения</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            История передач, принятие в работу, отдельная проверка и контроль просрочек.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(v => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white"
        >
          <Plus className="w-4 h-4" />
          <span>Новое поручение</span>
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-50 dark:bg-rose-950/40 p-3 text-xs text-rose-700 dark:text-rose-200">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {showCreate && (
        <form onSubmit={handleCreate} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 shadow-sm">
          <input required value={title} onChange={e => setTitle(e.target.value)} placeholder="Название задачи *" className="sm:col-span-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
          <input value={goal} onChange={e => setGoal(e.target.value)} placeholder="Цель и ожидаемый результат" className="sm:col-span-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
          <input required value={assigneeName} onChange={e => setAssigneeName(e.target.value)} placeholder="Исполнитель" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
          <select value={assigneeRole} onChange={e => setAssigneeRole(e.target.value as SystemRole)} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm">
            {Object.entries(ROLE_LABELS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
          </select>
          <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
          <div className="flex gap-2">
            <select value={priority} onChange={e => setPriority(e.target.value as any)} className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm">
              <option value="P0">P0 Критично</option>
              <option value="P1">P1 Высокий</option>
              <option value="P2">P2 Обычный</option>
              <option value="P3">P3 Низкий</option>
            </select>
            <input type="number" min={5} value={estimateMinutes} onChange={e => setEstimateMinutes(Number(e.target.value) || 30)} placeholder="Мин" className="w-24 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
          </div>
          <textarea value={instructions} onChange={e => setInstructions(e.target.value)} rows={2} placeholder="Инструкция и критерий приёмки" className="sm:col-span-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
          <div className="sm:col-span-2 flex gap-2">
            <button type="submit" className="rounded-xl bg-emerald-600 text-white px-4 py-2 text-xs font-semibold">Поручить</button>
            <button type="button" onClick={() => setShowCreate(false)} className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs">Отмена</button>
          </div>
        </form>
      )}

      {/* Workload Summary */}
      {workloadMap.size > 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
          <div className="text-xs font-semibold text-slate-500">Кому что поручено (текущая нагрузка)</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {Array.from(workloadMap.entries()).map(([name, info]) => (
              <div key={name} className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 text-xs flex items-center justify-between">
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">{name}</div>
                  <div className="text-slate-500">Открыто: {info.open} · ~{(info.minutes / 60).toFixed(1)} ч</div>
                </div>
                {info.overdue > 0 && (
                  <span className="font-semibold text-rose-500">Просроч: {info.overdue}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: `Все (${data.delegatedTasks.length})` },
          { id: 'overdue', label: 'Просроченные' },
          { id: 'review', label: 'На проверке' },
          { id: 'waiting', label: 'Ждём ответа' },
          { id: 'done', label: 'Выполнено' },
        ].map(f => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id as any)}
            className={`rounded-xl px-3 py-1.5 text-xs font-medium border transition ${
              filter === f.id
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500">
          В этом фильтре пока нет поручений. Создайте первое или одобрите решение в кабинете руководителя.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(t => {
            const isOverdue = t.status !== 'done' && t.status !== 'cancelled' && t.dueDate < today;
            return (
              <div key={t.id} className={`rounded-2xl border bg-white dark:bg-slate-900 p-4 space-y-2.5 ${isOverdue ? 'border-rose-400/70' : 'border-slate-200 dark:border-slate-800'}`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="font-mono font-semibold text-slate-500">{t.priority}</span>
                      <span className="font-medium text-emerald-600 dark:text-emerald-400">{STATUS_LABELS[t.status]}</span>
                      <span className={`inline-flex items-center gap-1 ${isOverdue ? 'text-rose-500 font-semibold' : 'text-slate-500'}`}>
                        <Clock className="w-3 h-3" /> {t.dueDate}
                      </span>
                      <span className="text-slate-500">· {t.assigneeName}</span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">{t.title}</h4>
                  </div>
                  <div className="text-[11px] text-slate-500">{t.estimateMinutes} мин</div>
                </div>
                {t.instructions && <p className="text-xs text-slate-600 dark:text-slate-300">{t.instructions}</p>}
                <div className="flex flex-wrap gap-2 pt-1">
                  {t.status === 'assigned' && (
                    <button type="button" onClick={() => handleStatus(t, 'accepted')} className="inline-flex items-center gap-1 rounded-xl bg-sky-600 text-white px-3 py-1.5 text-xs font-medium">
                      <UserCheck className="w-3.5 h-3.5" /> Принять
                    </button>
                  )}
                  {t.status !== 'done' && t.status !== 'in_review' && (
                    <button type="button" onClick={() => handleStatus(t, 'in_review')} className="rounded-xl bg-amber-500 text-slate-950 px-3 py-1.5 text-xs font-semibold">
                      На проверку
                    </button>
                  )}
                  {t.status !== 'waiting_external' && t.status !== 'done' && (
                    <button type="button" onClick={() => handleStatus(t, 'waiting_external')} className="rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs">
                      Ждём ответа
                    </button>
                  )}
                  {t.status !== 'done' && (
                    <button type="button" onClick={() => handleTransfer(t)} className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs">
                      <ArrowRightLeft className="w-3 h-3" /> Передать
                    </button>
                  )}
                  {t.status !== 'done' && (user.role === 'founder' || user.role === 'operations' || t.status === 'in_review') && (
                    <button type="button" onClick={() => handleStatus(t, 'done')} className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 text-white px-3 py-1.5 text-xs font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Готово
                    </button>
                  )}
                </div>
                {t.history?.length > 0 && (
                  <div className="text-[11px] text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-2">
                    Последнее изменение: {t.history[0].actor} — {t.history[0].action}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
