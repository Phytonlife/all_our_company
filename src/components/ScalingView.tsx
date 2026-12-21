import React, { useState } from 'react';
import { Globe, MapPin, CheckCircle2, ExternalLink, Plus, Award } from 'lucide-react';
import type { CityLaunchRecord, Growth4DataBundle } from '../types/growth4';
import { api } from '../services/api';

const CITY_STEPS_15 = [
  'Проверить рынок и 50–100 точек', 'Выбрать 2 приоритетные ниши', 'Найти IT-хаб / бизнес-сообщество',
  'Найти кандидата руководителя города', 'Отобрать 2 торговых представителей', 'Найти локального внедренца',
  'Провести обучение и допуск', 'Настроить районы без дублей', 'Подготовить RU/KZ материалы и QR',
  'Согласовать первый практикум / встречу', 'Провести 10 демо-встреч', 'Запустить 3 первых пилота',
  'Получить 5 оплаченных подписок', 'Проверить продления 4 из 5', '2 запуска без основателя',
];

interface ScalingViewProps {
  data: Growth4DataBundle;
  onRefresh: () => Promise<void>;
}

export const ScalingView: React.FC<ScalingViewProps> = ({ data, onRefresh }) => {
  const [subTab, setSubTab] = useState<'cities' | 'compare' | 'countries'>('cities');
  const [selectedCityId, setSelectedCityId] = useState(data.cities[0]?.id || 'city-atyrau');
  const [newCityName, setNewCityName] = useState('');
  const [showAddCity, setShowAddCity] = useState(false);

  const selectedCity = data.cities.find(c => c.id === selectedCityId) || data.cities[0];
  const aktobe = data.cities.find(c => c.id === 'city-aktobe');
  const aktau = data.cities.find(c => c.id === 'city-aktau');

  const calcScore = (c?: CityLaunchRecord) => {
    if (!c) return 0;
    const s = c.scores;
    return s.businessAccess + s.strongPartner + s.agreedDemos + s.localImplementer + s.launchCost + s.founderTime;
  };

  const handleToggleCityStep = async (city: CityLaunchRecord, index: number) => {
    const next = [...city.stepsCompleted];
    next[index] = !next[index];
    await api.updateCity(city.id, { stepsCompleted: next });
    await onRefresh();
  };

  const handleAddCity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCityName.trim()) return;
    await api.createCity({ name: newCityName.trim() });
    setNewCityName('');
    setShowAddCity(false);
    await onRefresh();
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Города и страны</h2>
          <p className="text-xs text-slate-500">План расширения на 15 шагов, сравнение Актобе vs Актау и международные исследования (КР, РУз).</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'cities', label: `Города (${data.cities.length})` },
            { id: 'compare', label: 'Актобе vs Актау' },
            { id: 'countries', label: `Страны (${data.countries.length})` },
          ].map(t => (
            <button key={t.id} type="button" onClick={() => setSubTab(t.id as any)} className={`rounded-xl px-3 py-1.5 text-xs font-medium border ${subTab === t.id ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 dark:border-slate-700'}`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {subTab === 'cities' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {data.cities.map(c => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCityId(c.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium border ${selectedCityId === c.id ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 dark:border-slate-700'}`}
              >
                {c.name}
              </button>
            ))}
            <button type="button" onClick={() => setShowAddCity(v => !v)} className="inline-flex items-center gap-1 rounded-xl border border-dashed border-slate-400 px-3 py-1.5 text-xs">
              <Plus className="w-3.5 h-3.5" /> Город
            </button>
          </div>

          {showAddCity && (
            <form onSubmit={handleAddCity} className="flex gap-2">
              <input required value={newCityName} onChange={e => setNewCityName(e.target.value)} placeholder="Название нового города" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
              <button type="submit" className="rounded-xl bg-emerald-600 text-white px-4 py-2 text-xs font-semibold">Создать (15 шагов)</button>
            </form>
          )}

          {selectedCity && (() => {
            const done = selectedCity.stepsCompleted.filter(Boolean).length;
            const gateOk = selectedCity.paidSubscriptionsCount >= 5 && selectedCity.renewalsPaidCount >= 4 && selectedCity.soloLaunchesCount >= 2;
            return (
              <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                      <span>{selectedCity.region} · {selectedCity.timezone} · {selectedCity.languages}</span>
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-1">{selectedCity.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{selectedCity.notes}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{done} / 15</div>
                    {selectedCity.sourceUrl && (
                      <a href={selectedCity.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[11px] text-sky-500 hover:underline mt-1">
                        Официальный хаб <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>

                {/* Promotion Gate */}
                <div className={`rounded-2xl border p-3.5 text-xs flex flex-wrap items-center justify-between gap-2 ${gateOk ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30' : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950'}`}>
                  <div className="flex items-center gap-2">
                    <Award className={`w-4 h-4 ${gateOk ? 'text-emerald-500' : 'text-slate-400'}`} />
                    <span>Критерии руководителя города / расширения: 5 активных · 4/5 продлений · 2 запуска без основателя</span>
                  </div>
                  <span className="font-semibold">
                    {selectedCity.paidSubscriptionsCount}/5 · {selectedCity.renewalsPaidCount}/4 · {selectedCity.soloLaunchesCount}/2
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {CITY_STEPS_15.map((label, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleToggleCityStep(selectedCity, idx)}
                      className={`text-left rounded-xl border p-2.5 text-[11px] flex items-start gap-2 ${
                        selectedCity.stepsCompleted[idx]
                          ? 'border-emerald-500/40 bg-emerald-50/70 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-200'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${selectedCity.stepsCompleted[idx] ? 'text-emerald-500' : 'text-slate-300 dark:text-slate-600'}`} />
                      <span>{idx + 1}. {label}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {subTab === 'compare' && (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 overflow-x-auto">
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">Сравнительная матрица: Актобе vs Актау</h3>
          <table className="w-full text-xs text-left">
            <thead className="text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2 pr-4">Критерий (1–5)</th>
                <th className="py-2 px-4">Актобе</th>
                <th className="py-2 px-4">Актау</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {([
                ['businessAccess', 'Доступ к бизнесу'],
                ['strongPartner', 'Сильный кандидат партнёра'],
                ['agreedDemos', 'Согласованные демо'],
                ['localImplementer', 'Локальный внедренец'],
                ['launchCost', 'Низкая стоимость запуска'],
                ['founderTime', 'Минимум времени основателя'],
              ] as const).map(([key, label]) => (
                <tr key={key}>
                  <td className="py-2.5 pr-4 font-medium">{label}</td>
                  <td className="py-2.5 px-4">{aktobe?.scores[key] ?? '—'}</td>
                  <td className="py-2.5 px-4">{aktau?.scores[key] ?? '—'}</td>
                </tr>
              ))}
              <tr className="font-bold bg-slate-50 dark:bg-slate-950">
                <td className="py-3 pr-4">Итоговый балл (из 30)</td>
                <td className="py-3 px-4 text-emerald-600">{calcScore(aktobe)}</td>
                <td className="py-3 px-4 text-sky-600">{calcScore(aktau)}</td>
              </tr>
            </tbody>
          </table>
          <div className="flex flex-wrap gap-3 mt-4 text-xs">
            <a href="https://www.proff.kz/proff-kz" target="_blank" rel="noopener noreferrer" className="text-sky-500 hover:underline inline-flex items-center gap-1">PROФФ-KZ <ExternalLink className="w-3 h-3" /></a>
            <a href="https://astanahub.com/ru/l/aqtobe/astanahub/com" target="_blank" rel="noopener noreferrer" className="text-sky-500 hover:underline inline-flex items-center gap-1">Aqtobe Hub <ExternalLink className="w-3 h-3" /></a>
            <a href="https://astanahub.com/ru/l/aqtau/astanahub/com" target="_blank" rel="noopener noreferrer" className="text-sky-500 hover:underline inline-flex items-center gap-1">Aktau Hub <ExternalLink className="w-3 h-3" /></a>
          </div>
        </div>
      )}

      {subTab === 'countries' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {data.countries.map(ct => (
            <div key={ct.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-emerald-500" />
                  <span className="text-sm font-bold text-slate-900 dark:text-white">{ct.name} ({ct.priorityCity})</span>
                </div>
                <span className="font-semibold text-slate-500">{ct.status}</span>
              </div>
              <div className="text-slate-600 dark:text-slate-300">Языки: {ct.languages} · Валюта: {ct.currency} · Мессенджеры: {ct.messengers}</div>
              <div className="text-amber-600 dark:text-amber-400">Данные / ПДн: {ct.dataResidencyNote}</div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span>Интервью: <strong>{ct.interviewsDone} / {ct.interviewsGoal}</strong></span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await api.updateCountry(ct.id, { interviewsDone: ct.interviewsDone + 1 });
                      await onRefresh();
                    }}
                    className="rounded-lg bg-emerald-600 text-white px-2.5 py-1 text-[11px]"
                  >
                    +1 интервью
                  </button>
                  <a href={ct.officialSourceUrl} target="_blank" rel="noopener noreferrer" className="text-sky-500 hover:underline inline-flex items-center gap-1">
                    {ct.officialSourceLabel} <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
