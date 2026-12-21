import React, { useState } from 'react';
import { Users, Plus, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { Growth4DataBundle, HiringCandidate } from '../types/growth4';
import { api } from '../services/api';

interface HiringViewProps {
  data: Growth4DataBundle;
  onRefresh: () => Promise<void>;
}

const STAGES: Array<{ id: HiringCandidate['stage']; label: string }> = [
  { id: 'responses', label: 'Отклики' },
  { id: 'interview', label: 'Интервью' },
  { id: 'test_task', label: 'Тестовое' },
  { id: 'terms_agreed', label: 'Условия согласованы' },
  { id: 'onboarding', label: 'Адаптация' },
  { id: 'active', label: 'Работает' },
  { id: 'rejected', label: 'Отказ' },
];

export const HiringView: React.FC<HiringViewProps> = ({ data, onRefresh }) => {
  const [hoursNeeded, setHoursNeeded] = useState(18);
  const [availableHours, setAvailableHours] = useState(10);
  const [clientsPerWeek, setClientsPerWeek] = useState(5);
  const [hoursPerClient, setHoursPerClient] = useState(1.5);

  const [showAdd, setShowAdd] = useState(false);
  const [fullName, setFullName] = useState('');
  const [roleTitle, setRoleTitle] = useState('Торговый представитель');
  const [city, setCity] = useState('Атырау');
  const [contact, setContact] = useState('');
  const [notes, setNotes] = useState('');

  const deficitHours = Math.max(0, Number((hoursNeeded - availableHours).toFixed(2)));
  const launchWorkload = Number((clientsPerWeek * hoursPerClient).toFixed(2));
  const launchDeficitMinutes = Math.max(0, Math.round((launchWorkload - availableHours) * 60));

  const recommendedAction =
    deficitHours <= 0
      ? 'Текущей мощности достаточно — сначала оптимизируйте шаблоны.'
      : deficitHours <= 10
      ? 'Привлеките внештатного специалиста с оплатой за результат (внедрение или продажи).'
      : 'Открывайте позицию на частичную или полную занятость и делегируйте рутину.';

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.createCandidate({ fullName, roleTitle, city, contact, notes });
    setFullName('');
    setContact('');
    setNotes('');
    setShowAdd(false);
    await onRefresh();
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Найм и расчёт нагрузки</h2>
          <p className="text-xs text-slate-500">Точный расчёт дефицита часов (включая остаток в минутах) и воронка кандидатов.</p>
        </div>
        <button type="button" onClick={() => setShowAdd(v => !v)} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 text-white px-4 py-2 text-xs font-semibold">
          <Plus className="w-4 h-4" /> Добавить кандидата
        </button>
      </div>

      {/* Resource Deficit Engine */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <Users className="w-5 h-5 text-emerald-500" />
          <span>Калькулятор мощности и дефицита времени (в неделю)</span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block text-slate-500 mb-1">Требуется часов всего</label>
            <input type="number" step={0.5} value={hoursNeeded} onChange={e => setHoursNeeded(Math.max(0, Number(e.target.value) || 0))} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-slate-500 mb-1">Доступно часов сейчас</label>
            <input type="number" step={0.5} value={availableHours} onChange={e => setAvailableHours(Math.max(0, Number(e.target.value) || 0))} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-slate-500 mb-1">Новых клиентов / неделю</label>
            <input type="number" value={clientsPerWeek} onChange={e => setClientsPerWeek(Math.max(0, Number(e.target.value) || 0))} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-slate-500 mb-1">Часов на 1 запуск</label>
            <input type="number" step={0.25} value={hoursPerClient} onChange={e => setHoursPerClient(Math.max(0, Number(e.target.value) || 0))} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className={`rounded-2xl border p-4 ${deficitHours > 0 ? 'border-amber-400/60 bg-amber-50 dark:bg-amber-950/30' : 'border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/20'}`}>
            <div className="font-bold flex items-center gap-1.5">
              {deficitHours > 0 ? <AlertTriangle className="w-4 h-4 text-amber-500" /> : <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
              <span>Дефицит: {deficitHours} ч/нед</span>
            </div>
            <p className="mt-1.5 text-slate-700 dark:text-slate-300">{recommendedAction}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4">
            <div className="font-bold text-slate-900 dark:text-white">
              Нагрузка на запуски: {launchWorkload} ч ({clientsPerWeek} × {hoursPerClient} ч)
            </div>
            <p className="mt-1.5 text-slate-600 dark:text-slate-300">
              {launchDeficitMinutes > 0
                ? `В ${availableHours} ч не помещается — не хватает ${Math.floor(launchDeficitMinutes / 60)} ч ${launchDeficitMinutes % 60} мин.`
                : `Укладывается в доступные ${availableHours} ч без перегрузки.`}
            </p>
          </div>
        </div>
      </div>

      {/* Add Candidate */}
      {showAdd && (
        <form onSubmit={handleAdd} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input required value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Имя кандидата *" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
          <input value={roleTitle} onChange={e => setRoleTitle(e.target.value)} placeholder="Роль" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
          <input value={city} onChange={e => setCity(e.target.value)} placeholder="Город" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
          <input value={contact} onChange={e => setContact(e.target.value)} placeholder="Контакт" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
          <input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Заметка / опыт" className="sm:col-span-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
          <button type="submit" className="rounded-xl bg-emerald-600 text-white px-4 py-2 text-xs font-semibold sm:col-span-2 w-fit">Сохранить</button>
        </form>
      )}

      {/* Candidates List */}
      <div className="space-y-2.5">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Кандидаты ({data.candidates.length})</h3>
        {data.candidates.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-xs text-slate-500">
            Список кандидатов пуст. Добавьте первого кандидата на роль торгового представителя или внедренца.
          </div>
        ) : (
          data.candidates.map(c => (
            <div key={c.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <div className="font-bold text-sm text-slate-900 dark:text-white">{c.fullName}</div>
                <div className="text-slate-500">{c.roleTitle} · {c.city} · {c.contact || 'без контакта'}</div>
              </div>
              <select
                value={c.stage}
                onChange={async e => {
                  await api.updateCandidate(c.id, { stage: e.target.value as any });
                  await onRefresh();
                }}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs"
              >
                {STAGES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
