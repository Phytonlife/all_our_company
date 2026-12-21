import React, { useState } from 'react';
import { CheckCircle2, ShieldCheck, ShieldAlert, Plus, AlertTriangle } from 'lucide-react';
import type { AuthUser, FeatureReadinessStatus, Growth4DataBundle, OnboardingProject } from '../types/growth4';
import { api } from '../services/api';

interface OnboardingSuccessViewProps {
  user: AuthUser;
  data: Growth4DataBundle;
  onRefresh: () => Promise<void>;
}

const READINESS_LABELS: Record<FeatureReadinessStatus, string> = {
  verified: 'Подтверждено',
  limited: 'Ограничения',
  config_specific: 'По конфигурации',
  demo_only: 'Только демо',
  needs_check: 'Требует проверки',
  in_development: 'В разработке',
  planned: 'План',
};

export const OnboardingSuccessView: React.FC<OnboardingSuccessViewProps> = ({ user, data, onRefresh }) => {
  const [subTab, setSubTab] = useState<'onboarding' | 'readiness'>('onboarding');
  const [newBiz, setNewBiz] = useState('');
  const [newNiche, setNewNiche] = useState('Массаж');
  const [showCreate, setShowCreate] = useState(false);
  const [err, setErr] = useState('');

  const canManageFeatures = user.role === 'founder' || user.role === 'operations';

  const handleToggleStep = async (proj: OnboardingProject, stepId: number) => {
    const nextSteps = proj.steps.map(s => (s.id === stepId ? { ...s, done: !s.done } : s));
    await api.updateOnboarding(proj.id, { steps: nextSteps });
    await onRefresh();
  };

  const handleToggleCheck = async (proj: OnboardingProject, field: 'day1Checked' | 'day3Checked' | 'day7Checked' | 'acceptedByClient') => {
    await api.updateOnboarding(proj.id, { [field]: !proj[field] });
    await onRefresh();
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    try {
      await api.createOnboarding({ businessName: newBiz, niche: newNiche });
      setNewBiz('');
      setShowCreate(false);
      await onRefresh();
    } catch (e: any) {
      setErr(e?.message || 'Ошибка создания внедрения.');
    }
  };

  const handleFeatureChange = async (id: string, allowedToSell: boolean, status?: FeatureReadinessStatus) => {
    setErr('');
    try {
      await api.updateFeature(id, { allowedToSell, ...(status ? { status } : {}) });
      await onRefresh();
    } catch (e: any) {
      setErr(e?.message || 'Нет прав для изменения статуса функции.');
    }
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Внедрение и готовность 6AI</h2>
          <p className="text-xs text-slate-500">
            Чек-лист запуска на 20 шагов, контроль пилота Day 1/3/7 и матрица функций, разрешённых к продаже.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSubTab('onboarding')}
            className={`rounded-xl px-3 py-1.5 text-xs font-medium border ${subTab === 'onboarding' ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 dark:border-slate-700'}`}
          >
            Запуски ({data.onboardingProjects.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('readiness')}
            className={`rounded-xl px-3 py-1.5 text-xs font-medium border ${subTab === 'readiness' ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 dark:border-slate-700'}`}
          >
            Готовность функций ({data.productFeatures.length})
          </button>
        </div>
      </div>

      {err && <div className="rounded-xl border border-rose-500/40 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-200">{err}</div>}

      {subTab === 'onboarding' ? (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowCreate(v => !v)}
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 text-white px-3.5 py-2 text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Новый запуск
            </button>
          </div>

          {showCreate && (
            <form onSubmit={handleCreateProject} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap gap-3">
              <input required value={newBiz} onChange={e => setNewBiz(e.target.value)} placeholder="Название бизнеса" className="flex-1 min-w-[200px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
              <input value={newNiche} onChange={e => setNewNiche(e.target.value)} placeholder="Ниша" className="w-40 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
              <button type="submit" className="rounded-xl bg-emerald-600 text-white px-4 py-2 text-xs font-semibold">Создать</button>
            </form>
          )}

          {data.onboardingProjects.map(proj => {
            const doneCount = proj.steps.filter(s => s.done).length;
            const pct = Math.round((doneCount / Math.max(1, proj.steps.length)) * 100);
            return (
              <div key={proj.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <span className="font-mono">{proj.businessCode}</span>
                      <span>· {proj.niche}</span>
                      {proj.isDemo && <span className="text-amber-500 font-semibold">Учебный пример</span>}
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">{proj.businessName}</h3>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{pct}%</div>
                    <div className="text-[11px] text-slate-500">{doneCount} из {proj.steps.length} шагов</div>
                  </div>
                </div>

                {proj.healthStatus === 'no_result_48h' && (
                  <div className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 p-2.5 text-xs text-amber-800 dark:text-amber-200">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-amber-500" />
                    <span>Нет зафиксированного полезного результата за 48 часов — проверьте сценарий с владельцем.</span>
                  </div>
                )}

                <div className="flex flex-wrap gap-2 text-xs">
                  {([
                    ['day1Checked', 'День 1'],
                    ['day3Checked', 'День 3'],
                    ['day7Checked', 'День 7'],
                    ['acceptedByClient', 'Приёмка клиентом'],
                  ] as const).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleToggleCheck(proj, key)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-medium ${
                        proj[key]
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {proj.steps.map(step => (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => handleToggleStep(proj, step.id)}
                      className={`text-left rounded-xl border p-2.5 text-[11px] flex items-start gap-2 transition ${
                        step.done
                          ? 'border-emerald-500/40 bg-emerald-50/70 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-200'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-400'
                      }`}
                    >
                      <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${step.done ? 'text-emerald-500' : 'text-slate-300 dark:text-slate-600'}`} />
                      <span>{step.id}. {step.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="rounded-2xl border border-amber-400/50 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-xs text-amber-900 dark:text-amber-200">
            Торговым представителям и партнёрам разрешено продавать только функции с отметкой «Можно продавать».
          </div>
          {data.productFeatures.map(feat => (
            <div key={feat.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="text-slate-400">{feat.group}</span>
                  <span className="font-semibold text-slate-600 dark:text-slate-300">· {READINESS_LABELS[feat.status]}</span>
                </div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">{feat.name}</div>
                <p className="text-xs text-slate-500">{feat.description}</p>
                {feat.limitationNote && <p className="text-[11px] text-amber-600 dark:text-amber-400">{feat.limitationNote}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {canManageFeatures && (
                  <select
                    value={feat.status}
                    onChange={e => handleFeatureChange(feat.id, feat.allowedToSell, e.target.value as FeatureReadinessStatus)}
                    className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                  >
                    {Object.entries(READINESS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                )}
                <button
                  type="button"
                  disabled={!canManageFeatures}
                  onClick={() => handleFeatureChange(feat.id, !feat.allowedToSell)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                    feat.allowedToSell
                      ? 'bg-emerald-600 text-white'
                      : 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800'
                  } disabled:opacity-70`}
                >
                  {feat.allowedToSell ? <ShieldCheck className="w-3.5 h-3.5" /> : <ShieldAlert className="w-3.5 h-3.5" />}
                  <span>{feat.allowedToSell ? 'Можно продавать' : 'Запрещено обещать'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
