import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, ExternalLink, Send, Sparkles } from 'lucide-react';
import { DEMO_SCENARIOS } from '../data/growth4Seed';
import { api } from '../services/api';

interface PublicDemoPageProps {
  niche: string;
  refCode: string;
  onBack: () => void;
}

export const PublicDemoPage: React.FC<PublicDemoPageProps> = ({ niche, refCode, onBack }) => {
  const scenario = DEMO_SCENARIOS.find(s => s.id === niche) || DEMO_SCENARIOS[0];
  const [businessName, setBusinessName] = useState('');
  const [contact, setContact] = useState('');
  const [consent, setConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [doneMsg, setDoneMsg] = useState('');
  const [errMsg, setErrMsg] = useState('');

  useEffect(() => {
    if (refCode) {
      void api.publicTrackRef({ refCode, niche: scenario.id, campaign: 'qr-demo' }).catch(() => {});
    }
  }, [refCode, scenario.id]);

  const handleLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg('');
    setSending(true);
    try {
      const res = await api.publicDemoLead({
        businessName,
        contact,
        niche: scenario.niche,
        refCode: refCode || undefined,
        consentGiven: consent,
      });
      setDoneMsg(res.message);
      setBusinessName('');
      setContact('');
      setConsent(false);
    } catch (err: any) {
      setErrMsg(err?.message || 'Ошибка отправки заявки.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F9F6] dark:bg-[#091416] text-[#122F33] dark:text-[#EDF6F3] p-4 sm:p-6">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DBE6E1] dark:border-[#28484D] px-3 py-1.5 text-xs text-[#3B5553] dark:text-[#CBD9D5] hover:bg-slate-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Назад</span>
          </button>
          {refCode && (
            <span className="rounded-lg bg-emerald-950/60 border border-emerald-700/40 px-2.5 py-1 text-[11px] font-mono text-emerald-300">
              ref: {refCode}
            </span>
          )}
        </div>

        <div className="rounded-3xl border border-[#DBE6E1] dark:border-[#203A3E] bg-white/90 dark:bg-[#112124]/90 p-6 space-y-5">
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold">
            <Sparkles className="w-4 h-4" />
            <span>Учебная демонстрация 6AI</span>
          </div>
          <h1 className="text-2xl font-bold text-[#122F33] dark:text-white">{scenario.niche}</h1>
          <p className="text-sm text-[#3B5553] dark:text-[#CBD9D5] leading-relaxed">{scenario.problem}</p>

          <div className="rounded-2xl bg-[#F6F9F6] dark:bg-[#091416] border border-[#DBE6E1] dark:border-[#203A3E] p-4 space-y-2.5">
            <div className="text-xs font-semibold text-emerald-300">Сценарий работы за 60 секунд</div>
            <ol className="space-y-1.5 text-xs text-[#3B5553] dark:text-[#CBD9D5] list-decimal list-inside">
              {scenario.demo60s.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>

          <div className="rounded-2xl bg-[#F6F9F6] dark:bg-[#091416] border border-[#DBE6E1] dark:border-[#203A3E] p-4 space-y-2">
            <div className="text-xs font-semibold text-sky-300">Польза для бизнеса</div>
            <ul className="space-y-1 text-xs text-[#3B5553] dark:text-[#CBD9D5]">
              {scenario.benefits.map((b, i) => (
                <li key={i}>• {b}</li>
              ))}
            </ul>
          </div>

          <a
            href="https://bot.it-level.kz/s/6ai"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-[#DBE6E1] dark:border-[#28484D] bg-[#F0F5F1] dark:bg-[#162B2E] hover:bg-slate-700 px-4 py-2.5 text-xs font-medium text-[#122F33] dark:text-white"
          >
            <span>Открыть пример интернет-витрины 6AI</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          <div className="border-t border-[#DBE6E1] dark:border-[#203A3E] pt-5 space-y-3">
            <h2 className="text-base font-bold text-[#122F33] dark:text-white">Запросить пилот или консультацию</h2>
            {doneMsg && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-700/50 bg-[#DBF5E9] dark:bg-[#123B32]/60 p-3 text-xs text-emerald-200">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{doneMsg}</span>
              </div>
            )}
            {errMsg && (
              <div className="rounded-xl border border-rose-700/50 bg-[#FDECEC] dark:bg-[#3A191D]/60 p-3 text-xs text-rose-200">{errMsg}</div>
            )}
            <form onSubmit={handleLead} className="space-y-3">
              <input
                required
                value={businessName}
                onChange={e => setBusinessName(e.target.value)}
                placeholder="Название вашего бизнеса"
                className="w-full rounded-xl border border-[#DBE6E1] dark:border-[#28484D] bg-[#F6F9F6] dark:bg-[#091416] px-3.5 py-2.5 text-sm text-[#122F33] dark:text-white"
              />
              <input
                required
                value={contact}
                onChange={e => setContact(e.target.value)}
                placeholder="Телефон или WhatsApp для связи"
                className="w-full rounded-xl border border-[#DBE6E1] dark:border-[#28484D] bg-[#F6F9F6] dark:bg-[#091416] px-3.5 py-2.5 text-sm text-[#122F33] dark:text-white"
              />
              <label className="flex items-start gap-2 text-xs text-[#3B5553] dark:text-[#CBD9D5] cursor-pointer">
                <input type="checkbox" required checked={consent} onChange={e => setConsent(e.target.checked)} className="mt-0.5 accent-emerald-500" />
                <span>Согласен(на) на обратный контакт по демонстрации 6AI (без спама).</span>
              </label>
              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-5 py-2.5 text-sm font-semibold text-white"
              >
                <Send className="w-4 h-4" />
                <span>{sending ? 'Отправка...' : 'Оставить заявку'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
