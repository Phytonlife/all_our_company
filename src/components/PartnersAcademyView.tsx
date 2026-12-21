import React, { useState } from 'react';
import { GraduationCap, CheckCircle2, Copy, UserPlus, Award, BookOpen, ExternalLink } from 'lucide-react';
import type { AuthUser, Growth4DataBundle } from '../types/growth4';
import { ACADEMY_TRACKS, PARTNER_CATEGORIES_28, PARTNER_OUTREACH_TEMPLATES } from '../data/growth4Seed';
import { api } from '../services/api';

interface PartnersAcademyViewProps {
  user: AuthUser;
  data: Growth4DataBundle;
  onRefresh: () => Promise<void>;
  onOpenPublicPartners: () => void;
}

export const PartnersAcademyView: React.FC<PartnersAcademyViewProps> = ({ user, data, onRefresh, onOpenPublicPartners }) => {
  const [subTab, setSubTab] = useState<'applications' | 'academy' | 'categories'>('applications');
  const [track, setTrack] = useState<'sales_rep' | 'implementer' | 'city_partner'>('sales_rep');
  const [rubric, setRubric] = useState({ audienceUnderstanding: 0, demoAccuracy: 0, objectionHandling: 0, nextStepClosing: 0 });
  const [soloDemos, setSoloDemos] = useState(0);
  const [generatedCode, setGeneratedCode] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const myProgress = data.academyProgress[user.id] || {
    userId: user.id,
    completedLessonIds: [],
    quizScores: {},
    rubricScores: { audienceUnderstanding: 0, demoAccuracy: 0, objectionHandling: 0, nextStepClosing: 0 },
    soloDemosDone: 0,
    approvedForWork: false,
    updatedAt: '',
  };

  const lessons = ACADEMY_TRACKS[track];
  const rubricTotal = rubric.audienceUnderstanding + rubric.demoAccuracy + rubric.objectionHandling + rubric.nextStepClosing;
  const isLeader = user.role === 'founder' || user.role === 'operations';

  const handleToggleLesson = async (lessonId: string) => {
    setErr('');
    const exists = myProgress.completedLessonIds.includes(lessonId);
    const next = exists
      ? myProgress.completedLessonIds.filter(id => id !== lessonId)
      : [...myProgress.completedLessonIds, lessonId];
    await api.updateAcademyProgress({ completedLessonIds: next });
    await onRefresh();
  };

  const handleEvaluate = async (approve: boolean) => {
    setErr('');
    setMsg('');
    try {
      await api.updateAcademyProgress({
        userId: user.id,
        rubricScores: rubric,
        soloDemosDone: soloDemos,
        approvedForWork: approve,
      });
      setMsg(approve ? 'Допуск подтверждён!' : 'Оценка сохранена.');
      await onRefresh();
    } catch (e: any) {
      setErr(e?.message || 'Ошибка допуска.');
    }
  };

  const handleApproveApp = async (id: string) => {
    setErr('');
    setMsg('');
    try {
      const res = await api.updatePartnerApplication(id, { status: 'approved', generateInvite: true });
      if (res.invite) {
        setGeneratedCode(res.invite.code);
        setMsg(`Заявка одобрена! Создан код приглашения: ${res.invite.code}`);
      } else {
        setMsg('Статус заявки обновлён.');
      }
      await onRefresh();
    } catch (e: any) {
      setErr(e?.message || 'Не удалось одобрить заявку.');
    }
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Партнёры и Академия 6AI</h2>
          <p className="text-xs text-slate-500">28 категорий поиска, анкеты с публичной страницы, обучение за 60 минут и допуск ≥6/8 + 2 демо.</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={onOpenPublicPartners} className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/50 text-emerald-600 dark:text-emerald-400 px-3 py-1.5 text-xs font-semibold">
            <ExternalLink className="w-3.5 h-3.5" /> /partners
          </button>
          {[
            { id: 'applications', label: `Заявки (${data.partnerApplications.length})` },
            { id: 'academy', label: 'Академия' },
            { id: 'categories', label: '28 категорий и тексты' },
          ].map(t => (
            <button key={t.id} type="button" onClick={() => setSubTab(t.id as any)} className={`rounded-xl px-3 py-1.5 text-xs font-medium border ${subTab === t.id ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 dark:border-slate-700'}`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {msg && <div className="rounded-xl border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/30 p-3 text-xs text-emerald-700 dark:text-emerald-200">{msg}</div>}
      {err && <div className="rounded-xl border border-rose-500/40 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-200">{err}</div>}

      {generatedCode && (
        <div className="flex items-center justify-between rounded-2xl border border-emerald-500 bg-emerald-950/30 p-4 text-sm text-emerald-200">
          <span>Одноразовый код регистрации партнёра: <strong className="font-mono text-white">{generatedCode}</strong></span>
          <button type="button" onClick={() => navigator.clipboard?.writeText(generatedCode)} className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs text-white"><Copy className="w-3.5 h-3.5" /> Копировать</button>
        </div>
      )}

      {subTab === 'applications' && (
        <div className="space-y-3">
          {data.partnerApplications.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500 space-y-2">
              <p>Пока нет заявок с публичной страницы /partners.</p>
              <button type="button" onClick={onOpenPublicPartners} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 text-white px-4 py-2 text-xs font-semibold">
                Открыть публичную анкету
              </button>
            </div>
          ) : (
            data.partnerApplications.map(app => (
              <div key={app.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">{app.format}</span>
                    <span>· {app.city}, {app.country}</span>
                    <span>· {app.languages}</span>
                    <span>· {app.status}</span>
                  </div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">{app.fullName}</div>
                  <div className="text-xs text-slate-600 dark:text-slate-300">Контакт: {app.contactMethod} · Опыт: {app.salesExperience || 'не указан'}</div>
                </div>
                {isLeader && app.status !== 'approved' && (
                  <button
                    type="button"
                    onClick={() => handleApproveApp(app.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 text-white px-3 py-1.5 text-xs font-semibold"
                  >
                    <UserPlus className="w-3.5 h-3.5" /> Одобрить + выдать код
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'academy' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'sales_rep', label: 'Торговый (15 уроков)' },
              { id: 'implementer', label: 'Внедренец (4 урока)' },
              { id: 'city_partner', label: 'Город (3 урока)' },
            ].map(t => (
              <button key={t.id} type="button" onClick={() => setTrack(t.id as any)} className={`rounded-xl px-3 py-1.5 text-xs font-medium border ${track === t.id ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 dark:border-slate-700'}`}>
                {t.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {lessons.map(l => {
              const done = myProgress.completedLessonIds.includes(l.id);
              return (
                <div key={l.id} className={`rounded-2xl border p-4 space-y-2 ${done ? 'border-emerald-500/50 bg-emerald-50/40 dark:bg-emerald-950/20' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <BookOpen className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span>{l.title}</span>
                    </div>
                    <span className="text-[11px] text-slate-500 shrink-0">{l.duration}</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{l.content}</p>
                  <div className="text-[11px] text-sky-600 dark:text-sky-400">Практика: {l.task}</div>
                  <button
                    type="button"
                    onClick={() => handleToggleLesson(l.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${done ? 'bg-emerald-600 text-white' : 'border border-slate-300 dark:border-slate-700'}`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{done ? 'Пройдено' : 'Отметить пройденным'}</span>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Rubric 0-2 x 4 */}
          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-emerald-500" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Рубрика допуска к работе (минимум 6 из 8 + 2 демо)</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
              {([
                ['audienceUnderstanding', 'Понимание аудитории (0–2)'],
                ['demoAccuracy', 'Точность демо (0–2)'],
                ['objectionHandling', 'Возражения (0–2)'],
                ['nextStepClosing', 'Закрытие на шаг (0–2)'],
              ] as const).map(([key, label]) => (
                <div key={key}>
                  <label className="block text-slate-500 mb-1">{label}</label>
                  <select value={rubric[key]} onChange={e => setRubric(prev => ({ ...prev, [key]: Number(e.target.value) }))} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2">
                    <option value={0}>0 — не пройдено</option>
                    <option value={1}>1 — частично</option>
                    <option value={2}>2 — уверенно</option>
                  </select>
                </div>
              ))}
              <div>
                <label className="block text-slate-500 mb-1">Самостоятельных демо</label>
                <input type="number" min={0} max={20} value={soloDemos} onChange={e => setSoloDemos(Number(e.target.value) || 0)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2" />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="font-bold">Итого баллов: {rubricTotal} / 8 · Демо: {soloDemos} / 2</span>
              {isLeader && (
                <button type="button" onClick={() => handleEvaluate(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 text-white px-4 py-2 font-semibold">
                  <Award className="w-4 h-4" /> Подтвердить допуск
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {subTab === 'categories' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">28 категорий поиска партнёров</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
              {PARTNER_CATEGORIES_28.map((cat, idx) => (
                <div key={cat} className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3 py-2">
                  <span className="text-slate-400 font-mono mr-1.5">{idx + 1}.</span>{cat}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {PARTNER_OUTREACH_TEMPLATES.map(tpl => (
              <div key={tpl.role} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">{tpl.role}</span>
                  <button type="button" onClick={() => navigator.clipboard?.writeText(tpl.text).then(() => setMsg('Текст скопирован!'))} className="text-slate-400 hover:text-emerald-500">
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{tpl.text}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
