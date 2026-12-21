import React, { useState } from 'react';
import {
  MapPin,
  Plus,
  QrCode,
  Upload,
  CheckCircle2,
  MessageSquare,
  ShieldCheck,
  AlertCircle,
  Play,
  Copy,
} from 'lucide-react';
import type { AuthUser, FieldVisit, Growth4DataBundle, TerritoryBusiness } from '../types/growth4';
import { DEMO_SCENARIOS, SALES_SCRIPTS } from '../data/growth4Seed';
import { api } from '../services/api';
import { QrCodeSvg } from './QrCodeSvg';

interface SalesFieldViewProps {
  user: AuthUser;
  data: Growth4DataBundle;
  onRefresh: () => Promise<void>;
}

const OUTCOME_LABELS: Record<FieldVisit['outcome'], string> = {
  owner_absent: 'Владельца нет',
  meeting_done: 'Встреча проведена',
  interested: 'Есть интерес',
  demo_scheduled: 'Назначено демо',
  demo_done: 'Демо проведено',
  pilot_requested: 'Запрошен пилот',
  handoff_implementer: 'Передан внедренцу',
  refused: 'Отказ',
  return_later: 'Вернуться позже',
};

export const SalesFieldView: React.FC<SalesFieldViewProps> = ({ user, data, onRefresh }) => {
  const [subTab, setSubTab] = useState<'route' | 'demo' | 'scripts' | 'qr'>('route');
  const [includeDemo, setIncludeDemo] = useState(true);
  const [showAddBiz, setShowAddBiz] = useState(false);
  const [bizName, setBizName] = useState('');
  const [bizDistrict, setBizDistrict] = useState('Центр');
  const [bizNiche, setBizNiche] = useState('Массаж');
  const [bizAddress, setBizAddress] = useState('');
  const [bizSource, setBizSource] = useState('Ручной обход');

  // Quick visit modal/drawer inline
  const [activeVisitBiz, setActiveVisitBiz] = useState<TerritoryBusiness | null>(null);
  const [visitOutcome, setVisitOutcome] = useState<FieldVisit['outcome']>('demo_done');
  const [visitNote, setVisitNote] = useState('');
  const [visitNextDate, setVisitNextDate] = useState(new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10));

  // Demo mode
  const [demoNiche, setDemoNiche] = useState(DEMO_SCENARIOS[0].id);
  const [demoLen, setDemoLen] = useState<'60s' | '5m'>('60s');

  // QR
  const [qrNiche, setQrNiche] = useState('massage');
  const [protectBizName, setProtectBizName] = useState('');

  // CSV
  const [csvText, setCsvText] = useState('');
  const [showCsv, setShowCsv] = useState(false);

  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const businesses = data.businesses.filter(b => includeDemo || !b.isDemo);
  const realBiz = data.businesses.filter(b => !b.isDemo);
  const visitedCount = realBiz.filter(b => b.lastVisitAt).length;
  const coveragePct = realBiz.length > 0 ? Math.round((visitedCount / realBiz.length) * 100) : 0;

  const refCode = user.referralCode || '6AI';
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://allourcompany.vercel.app';
  const personalDemoUrl = `${origin}/demo/${qrNiche}?ref=${encodeURIComponent(refCode)}`;

  const allowedFeatures = data.productFeatures.filter(f => f.allowedToSell);
  const blockedFeatures = data.productFeatures.filter(f => !f.allowedToSell);

  const handleAddBiz = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await api.createBusiness({
        name: bizName,
        district: bizDistrict,
        niche: bizNiche,
        address: bizAddress,
        publicSource: bizSource,
        cityId: user.cityId || 'city-atyrau',
      });
      setBizName('');
      setBizAddress('');
      setShowAddBiz(false);
      setMsg('Точка бизнеса добавлена.');
      await onRefresh();
    } catch (e: any) {
      setErr(e?.message || 'Ошибка добавления точки.');
    }
  };

  const handleSaveVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVisitBiz) return;
    setErr('');
    setMsg('');
    try {
      await api.createVisit({
        businessId: activeVisitBiz.id,
        outcome: visitOutcome,
        note: visitNote,
        nextStepDate: visitNextDate,
      });
      setActiveVisitBiz(null);
      setVisitNote('');
      setMsg('Визит сохранён. При необходимости создан follow-up и проект внедрения.');
      await onRefresh();
    } catch (e: any) {
      setErr(e?.message || 'Не удалось сохранить визит.');
    }
  };

  const handleImportCsv = async () => {
    setErr('');
    setMsg('');
    const lines = csvText.split('\n').map(l => l.trim()).filter(Boolean);
    const rows = lines.map(line => {
      const [name, district, niche, address, publicSource] = line.split(/[;,]/).map(s => s?.trim() || '');
      return { name, district, niche, address, publicSource };
    }).filter(r => r.name);
    try {
      const res = await api.importBusinessesCsv(user.cityId || 'city-atyrau', rows);
      setMsg(`Импорт завершён: добавлено ${res.added}, дублей пропущено ${res.skippedDuplicates}.`);
      setCsvText('');
      setShowCsv(false);
      await onRefresh();
    } catch (e: any) {
      setErr(e?.message || 'Ошибка импорта CSV.');
    }
  };

  const handleProtectBiz = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await api.confirmAttribution({ businessName: protectBizName, refCode, niche: qrNiche });
      setMsg(`Бизнес «${protectBizName}» закреплён на ${data.commissionPlan.protectionDays} дней за кодом ${refCode}.`);
      setProtectBizName('');
      await onRefresh();
    } catch (e: any) {
      setErr(e?.message || 'Конфликт или ошибка закрепления.');
    }
  };

  const copyText = (text: string) => {
    navigator.clipboard?.writeText(text).then(() => setMsg('Скопировано в буфер обмена.')).catch(() => {});
  };

  const selectedScenario = DEMO_SCENARIOS.find(s => s.id === demoNiche) || DEMO_SCENARIOS[0];

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Полевые продажи и демо</h2>
          <p className="text-xs text-slate-500">
            Реальный охват точек: {coveragePct}% ({visitedCount} из {realBiz.length}). Учебные точки помечены отдельно.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'route', label: 'Территории и визиты' },
            { id: 'demo', label: 'Показать клиенту' },
            { id: 'scripts', label: 'Скрипты RU/KZ' },
            { id: 'qr', label: 'Мой QR и защита' },
          ].map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as any)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium border ${
                subTab === t.id
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {msg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/30 p-3 text-xs text-emerald-700 dark:text-emerald-200">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}
      {err && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-200">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {/* ROUTE & TERRITORIES */}
      {subTab === 'route' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input type="checkbox" checked={includeDemo} onChange={e => setIncludeDemo(e.target.checked)} className="accent-emerald-500" />
              <span>Показывать учебные примеры (песочница)</span>
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowCsv(v => !v)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium"
              >
                <Upload className="w-3.5 h-3.5" /> CSV
              </button>
              <button
                type="button"
                onClick={() => setShowAddBiz(v => !v)}
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 text-white px-3 py-1.5 text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> Точка
              </button>
            </div>
          </div>

          {showCsv && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
              <div className="text-xs font-semibold">Импорт CSV (формат: Название; Район; Ниша; Адрес; Источник)</div>
              <textarea
                rows={4}
                value={csvText}
                onChange={e => setCsvText(e.target.value)}
                placeholder="Салон Нур; Авангард; Салон красоты; ул. Абая 10; 2GIS вручную"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-2.5 text-xs font-mono"
              />
              <button type="button" onClick={handleImportCsv} className="rounded-xl bg-emerald-600 text-white px-4 py-2 text-xs font-semibold">
                Импортировать с проверкой дублей
              </button>
            </div>
          )}

          {showAddBiz && (
            <form onSubmit={handleAddBiz} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input required value={bizName} onChange={e => setBizName(e.target.value)} placeholder="Название бизнеса *" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
              <input value={bizDistrict} onChange={e => setBizDistrict(e.target.value)} placeholder="Район / микрорайон" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
              <input value={bizNiche} onChange={e => setBizNiche(e.target.value)} placeholder="Ниша" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
              <input value={bizAddress} onChange={e => setBizAddress(e.target.value)} placeholder="Адрес" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
              <input value={bizSource} onChange={e => setBizSource(e.target.value)} placeholder="Источник данных" className="sm:col-span-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
              <div className="sm:col-span-2 flex gap-2">
                <button type="submit" className="rounded-xl bg-emerald-600 text-white px-4 py-2 text-xs font-semibold">Добавить</button>
                <button type="button" onClick={() => setShowAddBiz(false)} className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs">Отмена</button>
              </div>
            </form>
          )}

          {activeVisitBiz && (
            <form onSubmit={handleSaveVisit} className="rounded-2xl border-2 border-emerald-500 bg-white dark:bg-slate-900 p-4 space-y-3 shadow-lg">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">Фиксация визита: {activeVisitBiz.name}</h4>
                <button type="button" onClick={() => setActiveVisitBiz(null)} className="text-xs text-slate-400">Закрыть</button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select value={visitOutcome} onChange={e => setVisitOutcome(e.target.value as any)} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm">
                  {Object.entries(OUTCOME_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                <input type="date" value={visitNextDate} onChange={e => setVisitNextDate(e.target.value)} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
              </div>
              <input value={visitNote} onChange={e => setVisitNote(e.target.value)} placeholder="Итог разговора / возражение / нужная функция" className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
              <button type="submit" className="rounded-xl bg-emerald-600 text-white px-4 py-2 text-xs font-semibold">Сохранить исход визита</button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {businesses.map(biz => (
              <div key={biz.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <span className="font-mono">{biz.code}</span>
                      <span>· {biz.district}</span>
                      {biz.isDemo && <span className="font-semibold text-amber-500">Учебный пример</span>}
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">{biz.name}</h4>
                  </div>
                  <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">{biz.status}</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>{biz.niche} · {biz.address || 'Адрес не указан'}</span>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveVisitBiz(biz)}
                    className="rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 text-xs font-semibold"
                  >
                    Отметить визит
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubTab('demo')}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs"
                  >
                    <Play className="w-3 h-3" /> Демо
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SHOW CLIENT DEMO MODE */}
      {subTab === 'demo' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {DEMO_SCENARIOS.map(s => (
              <button
                key={s.id}
                type="button"
                onClick={() => setDemoNiche(s.id)}
                className={`rounded-xl px-3 py-2 text-xs font-medium border ${
                  demoNiche === s.id
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'border-slate-300 dark:border-slate-700'
                }`}
              >
                {s.niche}
              </button>
            ))}
          </div>

          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">Режим «Показать клиенту»</div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">{selectedScenario.niche}</h3>
                <div className="text-xs text-slate-500">{selectedScenario.tariff}</div>
              </div>
              <div className="flex rounded-xl bg-slate-100 dark:bg-slate-950 p-1 text-xs">
                <button type="button" onClick={() => setDemoLen('60s')} className={`px-3 py-1.5 rounded-lg font-medium ${demoLen === '60s' ? 'bg-white dark:bg-slate-800 shadow-sm' : ''}`}>60 секунд</button>
                <button type="button" onClick={() => setDemoLen('5m')} className={`px-3 py-1.5 rounded-lg font-medium ${demoLen === '5m' ? 'bg-white dark:bg-slate-800 shadow-sm' : ''}`}>5 минут</button>
              </div>
            </div>

            <p className="text-sm text-slate-700 dark:text-slate-300">{selectedScenario.problem}</p>

            <ol className="space-y-2 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 text-sm list-decimal list-inside">
              {(demoLen === '60s' ? selectedScenario.demo60s : selectedScenario.demo5m).map((step, i) => (
                <li key={i} className="text-slate-800 dark:text-slate-200">{step}</li>
              ))}
            </ol>

            {/* Readiness Warning inside demo mode! */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-50/70 dark:bg-emerald-950/20 p-3">
                <div className="font-semibold text-emerald-700 dark:text-emerald-300 mb-1">Можно продавать ({allowedFeatures.length})</div>
                <p className="text-slate-600 dark:text-slate-300">{allowedFeatures.slice(0, 4).map(f => f.name).join(' · ')}...</p>
              </div>
              <div className="rounded-xl border border-rose-500/40 bg-rose-50/70 dark:bg-rose-950/20 p-3">
                <div className="font-semibold text-rose-700 dark:text-rose-300 mb-1">Не обещать клиенту ({blockedFeatures.length})</div>
                <p className="text-slate-600 dark:text-slate-300">{blockedFeatures.slice(0, 5).map(f => f.name).join(' · ')}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SCRIPTS & OBJECTIONS */}
      {subTab === 'scripts' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-600 flex items-center gap-1"><MessageSquare className="w-3.5 h-3.5" /> Первое обращение (RU)</span>
                <button type="button" onClick={() => copyText(SALES_SCRIPTS.ruFirstContact)} className="text-xs text-slate-400 hover:text-emerald-500"><Copy className="w-3.5 h-3.5" /></button>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{SALES_SCRIPTS.ruFirstContact}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-sky-600 flex items-center gap-1"><MessageSquare className="w-3.5 h-3.5" /> Бірінші хабарласу (KZ)</span>
                <button type="button" onClick={() => copyText(SALES_SCRIPTS.kzFirstContact)} className="text-xs text-slate-400 hover:text-sky-500"><Copy className="w-3.5 h-3.5" /></button>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{SALES_SCRIPTS.kzFirstContact}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {SALES_SCRIPTS.objections.map((obj, idx) => (
              <div key={idx} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-1">
                <div className="text-xs font-bold text-slate-900 dark:text-white">«{obj.q}»</div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{obj.a}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PERSONAL QR & ATTRIBUTION */}
      {subTab === 'qr' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col items-center text-center gap-4">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <QrCode className="w-4 h-4 text-emerald-500" />
              <span>Ваш персональный QR-код</span>
            </div>
            <select value={qrNiche} onChange={e => setQrNiche(e.target.value)} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs">
              {DEMO_SCENARIOS.map(s => <option key={s.id} value={s.id}>Демо: {s.niche}</option>)}
            </select>
            <QrCodeSvg value={personalDemoUrl} size={200} label={`Код партнёра: ${refCode}`} />
            <div className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-2.5 text-[11px] font-mono break-all text-slate-600 dark:text-slate-300">
              {personalDemoUrl}
            </div>
            <button type="button" onClick={() => copyText(personalDemoUrl)} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 text-white px-4 py-2 text-xs font-semibold">
              <Copy className="w-3.5 h-3.5" /> Копировать ссылку
            </button>
          </div>

          <div className="space-y-4">
            <form onSubmit={handleProtectBiz} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span>Закрепить бизнес на {data.commissionPlan.protectionDays} дней</span>
              </div>
              <p className="text-xs text-slate-500">Защита предотвращает перехват клиента и двойную комиссию. При конфликте автоматически создаётся спор.</p>
              <input
                required
                value={protectBizName}
                onChange={e => setProtectBizName(e.target.value)}
                placeholder="Название бизнеса"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              />
              <button type="submit" className="rounded-xl bg-emerald-600 text-white px-4 py-2 text-xs font-semibold">
                Закрепить за {refCode}
              </button>
            </form>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
              <div className="text-xs font-bold text-slate-900 dark:text-white">Последние переходы и закрепления ({data.attributions.length})</div>
              {data.attributions.length === 0 ? (
                <p className="text-xs text-slate-500">Пока нет зафиксированных переходов по QR.</p>
              ) : (
                <div className="space-y-1.5 max-h-60 overflow-y-auto">
                  {data.attributions.slice(0, 20).map(a => (
                    <div key={a.id} className="rounded-xl bg-slate-50 dark:bg-slate-950 p-2.5 text-xs flex items-center justify-between">
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">{a.businessName || `Клик (${a.niche})`}</div>
                        <div className="text-[11px] text-slate-500">{a.refCode} · {a.clickedAt.slice(0, 10)}</div>
                      </div>
                      <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">{a.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
