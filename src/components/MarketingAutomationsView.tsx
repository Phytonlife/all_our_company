import React, { useState } from 'react';
import { Megaphone, Zap, Plug, MessageSquarePlus, Plus, Play, CheckCircle2, AlertCircle } from 'lucide-react';
import type { Growth4DataBundle } from '../types/growth4';
import { EXTRA_CHANNELS_35 } from '../data/growth4Seed';
import { api } from '../services/api';

interface MarketingAutomationsViewProps {
  data: Growth4DataBundle;
  onRefresh: () => Promise<void>;
}

export const MarketingAutomationsView: React.FC<MarketingAutomationsViewProps> = ({ data, onRefresh }) => {
  const [subTab, setSubTab] = useState<'ads' | 'content' | 'automations' | 'integrations' | 'feedback'>('ads');
  const [campName, setCampName] = useState('');
  const [campChannel, setCampChannel] = useState<'Instagram Ads' | 'Facebook Ads' | 'TikTok Ads' | 'Google Ads'>('Instagram Ads');
  const [campLimit, setCampLimit] = useState(50000);
  const [campSpent, setCampSpent] = useState(0);
  const [campLeads, setCampLeads] = useState(0);

  const [cntTitle, setCntTitle] = useState('');
  const [cntPlatform, setCntPlatform] = useState<'Instagram' | 'TikTok' | 'YouTube' | 'Telegram' | 'LinkedIn'>('Instagram');
  const [cntLang, setCntLang] = useState<'RU' | 'KZ' | 'RU+KZ'>('RU');

  const [fbTitle, setFbTitle] = useState('');
  const [fbDesc, setFbDesc] = useState('');

  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const handleAddCamp = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.createCampaign({ name: campName, channel: campChannel, budgetLimitKZT: campLimit, spentKZT: campSpent, leads: campLeads, status: 'active' });
    setCampName('');
    setMsg('Рекламная кампания сохранена (ручной импорт).');
    await onRefresh();
  };

  const handleAddContent = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.createContent({ title: cntTitle, platform: cntPlatform, language: cntLang });
    setCntTitle('');
    setMsg('Материал добавлен в контент-календарь.');
    await onRefresh();
  };

  const handleAddFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.createFeedback({ title: fbTitle, description: fbDesc });
    setFbTitle('');
    setFbDesc('');
    setMsg('Обратная связь зафиксирована.');
    await onRefresh();
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Маркетинг, автоматизации и интеграции</h2>
          <p className="text-xs text-slate-500">Честный статус подключений, ручной импорт рекламы, 20 правил автоматизации и обратная связь по продукту.</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'ads', label: 'Реклама и 35 каналов' },
            { id: 'content', label: 'Контент' },
            { id: 'automations', label: `Автоматизации (${data.automations.length})` },
            { id: 'integrations', label: `Интеграции (${data.integrations.length})` },
            { id: 'feedback', label: `Фидбек (${data.productFeedback.length})` },
          ].map(t => (
            <button key={t.id} type="button" onClick={() => setSubTab(t.id as any)} className={`rounded-xl px-3 py-1.5 text-xs font-medium border ${subTab === t.id ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 dark:border-slate-700'}`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {msg && <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/30 p-3 text-xs text-emerald-700 dark:text-emerald-200"><CheckCircle2 className="w-4 h-4" />{msg}</div>}
      {err && <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-200"><AlertCircle className="w-4 h-4" />{err}</div>}

      {subTab === 'ads' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-amber-400/50 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-900 dark:text-amber-200">
            API Meta / TikTok / Google Ads не подключены. Цифры вносятся вручную из кабинетов рекламы (без выдуманных показателей).
          </div>
          <form onSubmit={handleAddCamp} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs">
            <input required value={campName} onChange={e => setCampName(e.target.value)} placeholder="Название теста *" className="sm:col-span-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
            <select value={campChannel} onChange={e => setCampChannel(e.target.value as any)} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm">
              <option>Instagram Ads</option>
              <option>Facebook Ads</option>
              <option>TikTok Ads</option>
              <option>Google Ads</option>
            </select>
            <input type="number" value={campLimit} onChange={e => setCampLimit(Number(e.target.value) || 0)} placeholder="Лимит ₸" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
            <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-600 text-white px-4 py-2 font-semibold"><Plus className="w-3.5 h-3.5" /> Добавить</button>
          </form>

          {data.adCampaigns.map(c => (
            <div key={c.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap justify-between gap-2 text-xs">
              <div>
                <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2"><Megaphone className="w-4 h-4 text-emerald-500" />{c.name}</div>
                <div className="text-slate-500">{c.channel} · Лимит: {c.budgetLimitKZT.toLocaleString('ru-RU')} ₸ · Потрачено: {c.spentKZT.toLocaleString('ru-RU')} ₸ · Заявок: {c.leads}</div>
              </div>
              <span className="text-[11px] text-slate-400">{c.sourceLabel}</span>
            </div>
          ))}

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <h3 className="text-sm font-bold mb-3">Библиотека 35 дополнительных каналов роста</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
              {EXTRA_CHANNELS_35.map((ch, idx) => (
                <div key={ch} className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3 py-2">
                  <span className="text-slate-400 font-mono mr-1.5">{idx + 1}.</span>{ch}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'content' && (
        <div className="space-y-4">
          <form onSubmit={handleAddContent} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap gap-3">
            <input required value={cntTitle} onChange={e => setCntTitle(e.target.value)} placeholder="Идея / заголовок публикации" className="flex-1 min-w-[200px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
            <select value={cntPlatform} onChange={e => setCntPlatform(e.target.value as any)} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm">
              <option>Instagram</option><option>TikTok</option><option>YouTube</option><option>Telegram</option><option>LinkedIn</option>
            </select>
            <select value={cntLang} onChange={e => setCntLang(e.target.value as any)} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm">
              <option>RU</option><option>KZ</option><option>RU+KZ</option>
            </select>
            <button type="submit" className="rounded-xl bg-emerald-600 text-white px-4 py-2 text-xs font-semibold">Добавить</button>
          </form>
          {data.contentItems.map(item => (
            <div key={item.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between text-xs">
              <div>
                <div className="font-bold text-sm text-slate-900 dark:text-white">{item.title}</div>
                <div className="text-slate-500">{item.platform} · {item.language} · Срок: {item.dueDate}</div>
              </div>
              <span className="font-medium text-emerald-600">{item.status}</span>
            </div>
          ))}
        </div>
      )}

      {subTab === 'automations' && (
        <div className="space-y-2.5">
          {data.automations.map(rule => (
            <div key={rule.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Zap className={`w-4 h-4 ${rule.isServerActive ? 'text-emerald-500' : 'text-slate-400'}`} />
                  <span className="font-bold text-sm text-slate-900 dark:text-white">{rule.number}. {rule.name}</span>
                  <span className={`text-[11px] font-medium ${rule.isServerActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'}`}>
                    {rule.isServerActive ? 'Активно на сервере' : 'Ожидает внешней интеграции'}
                  </span>
                </div>
                <p className="text-slate-500">{rule.description}</p>
                {rule.lastResult && <div className="text-[11px] text-sky-600 dark:text-sky-400">Последний запуск ({rule.runCount}): {rule.lastResult}</div>}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    await api.toggleAutomation(rule.id, !rule.enabled);
                    await onRefresh();
                  }}
                  className={`rounded-xl px-3 py-1.5 font-medium border ${rule.enabled ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 dark:border-slate-700'}`}
                >
                  {rule.enabled ? 'Вкл' : 'Выкл'}
                </button>
                {rule.isServerActive && (
                  <button
                    type="button"
                    onClick={async () => {
                      setErr('');
                      try {
                        await api.runAutomation(rule.id);
                        setMsg(`Правило «${rule.name}» выполнено.`);
                        await onRefresh();
                      } catch (e: any) {
                        setErr(e?.message || 'Ошибка запуска.');
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5"
                  >
                    <Play className="w-3 h-3" /> Запустить
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === 'integrations' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {data.integrations.map(intItem => (
            <div key={intItem.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
                  <Plug className={`w-4 h-4 ${intItem.status === 'connected' ? 'text-emerald-500' : 'text-amber-500'}`} />
                  <span>{intItem.name}</span>
                </div>
                <span className="font-mono text-[11px] text-slate-500">{intItem.status}</span>
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{intItem.setupInstruction}</p>
              <div className="text-slate-500">Стоимость: {intItem.costNote}</div>
              {intItem.contractEvents && (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-950 p-2.5 font-mono text-[10px] text-slate-600 dark:text-slate-300 break-words">
                  События webhook: {intItem.contractEvents.join(', ')}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {subTab === 'feedback' && (
        <div className="space-y-4">
          <form onSubmit={handleAddFeedback} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <input required value={fbTitle} onChange={e => setFbTitle(e.target.value)} placeholder="Какую проблему или запрос назвал клиент?" className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
            <input value={fbDesc} onChange={e => setFbDesc(e.target.value)} placeholder="Ниша, город и влияние на продажу" className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 text-white px-4 py-2 text-xs font-semibold">
              <MessageSquarePlus className="w-3.5 h-3.5" /> Зафиксировать запрос
            </button>
          </form>
          {data.productFeedback.map(f => (
            <div key={f.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-xs">
              <div className="font-bold text-sm text-slate-900 dark:text-white">{f.title}</div>
              <div className="text-slate-500 mt-0.5">{f.description} · Автор: {f.reportedBy}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
