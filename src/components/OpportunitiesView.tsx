import React, { useState } from 'react';
import { RefreshCw, ExternalLink, Calendar, FileText, AlertCircle, CheckCircle2, Plus } from 'lucide-react';
import type { CompanyProfile6AI, Growth4DataBundle } from '../types/growth4';
import { api } from '../services/api';

interface OpportunitiesViewProps {
  data: Growth4DataBundle;
  onRefresh: () => Promise<void>;
}

export const OpportunitiesView: React.FC<OpportunitiesViewProps> = ({ data, onRefresh }) => {
  const [subTab, setSubTab] = useState<'opportunities' | 'sources' | 'profile'>('opportunities');
  const [checking, setChecking] = useState(false);
  const [profileDraft, setProfileDraft] = useState<CompanyProfile6AI>(data.companyProfile);
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [organizer, setOrganizer] = useState('');
  const [url, setUrl] = useState('');
  const [deadline, setDeadline] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const handleCheckNow = async () => {
    setChecking(true);
    setMsg('');
    setErr('');
    try {
      const res = await api.checkOpportunitiesNow();
      setMsg(`Проверка завершена: проверено ${res.checked} источников, сигналов по ключевым словам: ${res.found}, ошибок/недоступно: ${res.errors}, требуют ручной проверки: ${res.manual}.`);
      await onRefresh();
    } catch (e: any) {
      setErr(e?.message || 'Ошибка проверки источников.');
    } finally {
      setChecking(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    await api.updateCompanyProfile(profileDraft);
    setMsg('Профиль компании 6AI сохранён для оценки соответствия грантам.');
    await onRefresh();
  };

  const handleAddOpp = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.createOpportunity({ title, organizer, officialUrl: url, deadline: deadline || undefined });
    setTitle('');
    setOrganizer('');
    setUrl('');
    setDeadline('');
    setShowAdd(false);
    await onRefresh();
  };

  const daysUntil = (d?: string) => {
    if (!d) return null;
    return Math.ceil((new Date(d).getTime() - Date.now()) / 86400000);
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Гранты и возможности для стартапов</h2>
          <p className="text-xs text-slate-500">
            Ежедневная проверка официальных источников (08:00 Asia/Atyrau). Недоступные или SPA-сайты честно помечаются.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={checking}
            onClick={handleCheckNow}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white px-3.5 py-2 text-xs font-semibold"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
            <span>{checking ? 'Проверяю...' : 'Проверить сейчас'}</span>
          </button>
          {[
            { id: 'opportunities', label: `Возможности (${data.opportunities.length})` },
            { id: 'sources', label: `Источники (${data.opportunitySources.length})` },
            { id: 'profile', label: 'Профиль 6AI' },
          ].map(t => (
            <button key={t.id} type="button" onClick={() => setSubTab(t.id as any)} className={`rounded-xl px-3 py-1.5 text-xs font-medium border ${subTab === t.id ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 border-slate-900 dark:border-white' : 'border-slate-300 dark:border-slate-700'}`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {msg && <div className="flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/30 p-3 text-xs text-emerald-700 dark:text-emerald-200"><CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />{msg}</div>}
      {err && <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-200"><AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />{err}</div>}

      {subTab === 'opportunities' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button type="button" onClick={() => setShowAdd(v => !v)} className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium">
              <Plus className="w-3.5 h-3.5" /> Добавить вручную
            </button>
          </div>
          {showAdd && (
            <form onSubmit={handleAddOpp} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input required value={title} onChange={e => setTitle(e.target.value)} placeholder="Название конкурса / гранта *" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
              <input value={organizer} onChange={e => setOrganizer(e.target.value)} placeholder="Организатор" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
              <input required type="url" value={url} onChange={e => setUrl(e.target.value)} placeholder="Официальная ссылка *" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
              <input type="date" value={deadline} onChange={e => setDeadline(e.target.value)} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
              <button type="submit" className="rounded-xl bg-emerald-600 text-white px-4 py-2 text-xs font-semibold sm:col-span-2 w-fit">Сохранить</button>
            </form>
          )}
          <div className="space-y-3">
            {data.opportunities.map(o => {
              const dl = daysUntil(o.deadline);
              return (
                <div key={o.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">{o.organizer}</span>
                        <span>· {o.region}</span>
                        <span>· {o.supportAmountLabel}</span>
                        <span>· проверено: {o.lastCheckedAt}</span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">{o.title}</h3>
                    </div>
                    {o.deadline && (
                      <span className={`inline-flex items-center gap-1 font-semibold ${dl !== null && dl <= 7 ? 'text-rose-500' : 'text-slate-500'}`}>
                        <Calendar className="w-3.5 h-3.5" /> {o.deadline}
                      </span>
                    )}
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">{o.matchReason}</p>
                  <div className="text-slate-500">Следующий шаг: <strong className="text-slate-800 dark:text-slate-200">{o.nextStep}</strong></div>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <a href={o.officialUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sky-500 hover:underline font-medium">
                      Официальная страница <ExternalLink className="w-3 h-3" />
                    </a>
                    <select
                      value={o.stage}
                      onChange={async e => {
                        await api.updateOpportunity(o.id, { stage: e.target.value as any });
                        await onRefresh();
                      }}
                      className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1 text-xs"
                    >
                      <option value="found">Найдено</option>
                      <option value="needs_check">Требует проверки</option>
                      <option value="suitable">Подходит</option>
                      <option value="preparing">Готовим документы</option>
                      <option value="submitted">Подано</option>
                      <option value="won">Победа</option>
                      <option value="rejected">Отказ</option>
                      <option value="next_batch">Следующий поток</option>
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'sources' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.opportunitySources.map(s => (
              <div key={s.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-1.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="font-bold text-slate-900 dark:text-white">{s.name}</div>
                  <span className={`text-[11px] font-semibold ${s.lastStatus === 'error' ? 'text-rose-500' : s.lastStatus === 'manual_required' ? 'text-amber-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
                    {s.lastStatus === 'never' ? 'не проверялся' : s.lastStatus === 'manual_required' ? 'ручная проверка' : s.lastStatus === 'error' ? 'ошибка' : 'доступен'}
                  </span>
                </div>
                <div className="text-slate-500">{s.region} · {s.category} · {s.note}</div>
                {s.lastError && <div className="text-rose-500 text-[11px]">{s.lastError}</div>}
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sky-500 hover:underline pt-1">
                  Открыть источник <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
            <div className="text-xs font-bold text-slate-900 dark:text-white">Журнал последних проверок ({data.opportunityLogs.length})</div>
            {data.opportunityLogs.length === 0 ? (
              <p className="text-xs text-slate-500">Проверки ещё не запускались. Нажмите «Проверить сейчас».</p>
            ) : (
              <div className="space-y-1.5 max-h-72 overflow-y-auto text-[11px]">
                {data.opportunityLogs.slice(0, 30).map(l => (
                  <div key={l.id} className="rounded-xl bg-slate-50 dark:bg-slate-950 p-2.5 flex flex-wrap justify-between gap-2">
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-white">{l.sourceName}</span>
                      <span className="text-slate-500"> — {l.message}</span>
                    </div>
                    <span className="text-[#506864] dark:text-[#9CB7B1] shrink-0">{l.checkedAt.slice(0, 16).replace('T', ' ')}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <FileText className="w-5 h-5 text-emerald-500" />
            <span>Профиль компании 6AI (для точной оценки грантов)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {([
              ['legalName', 'Юридическое название'],
              ['legalForm', 'Форма (ИП / ТОО)'],
              ['oked', 'ОКЭД'],
              ['registrationDate', 'Дата регистрации'],
              ['teamSize', 'Размер команды'],
              ['ipRightsStatus', 'Права на ПО / товарный знак'],
            ] as const).map(([k, label]) => (
              <div key={k}>
                <label className="block text-slate-500 mb-1">{label}</label>
                <input
                  value={profileDraft[k]}
                  onChange={e => setProfileDraft(prev => ({ ...prev, [k]: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-5 text-xs">
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={profileDraft.canCofinance} onChange={e => setProfileDraft(p => ({ ...p, canCofinance: e.target.checked }))} className="accent-emerald-500" /> Готовы к софинансированию</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={profileDraft.acceptsCredit} onChange={e => setProfileDraft(p => ({ ...p, acceptsCredit: e.target.checked }))} className="accent-emerald-500" /> Рассматриваем льготные кредиты</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={profileDraft.acceptsEquityInvestor} onChange={e => setProfileDraft(p => ({ ...p, acceptsEquityInvestor: e.target.checked }))} className="accent-emerald-500" /> Рассматриваем инвестора за долю</label>
          </div>
          <button type="submit" className="rounded-xl bg-emerald-600 text-white px-5 py-2 text-xs font-semibold">Сохранить профиль</button>
        </form>
      )}
    </div>
  );
};
