import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Calculator,
  Handshake,
  HelpCircle,
  Globe,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { api } from '../services/api';
import type { CommissionPlanConfig, PartnerFormat } from '../types/growth4';
import { DEFAULT_COMMISSION_PLAN } from '../data/growth4Seed';
import { calculateUnitEconomics } from '../utils/financeEngine';

interface PublicPartnersPageProps {
  onBackToLogin: () => void;
}

const FORMATS: Array<{ id: PartnerFormat; titleRu: string; titleKz: string; descRu: string; descKz: string }> = [
  { id: 'referral', titleRu: 'Реферальный партнёр', titleKz: 'Рефералдық серіктес', descRu: 'Рекомендуйте 6AI знакомым владельцам бизнеса по персональной ссылке.', descKz: 'Жеке сілтеме арқылы таныс кәсіпкерлерге 6AI ұсыныңыз.' },
  { id: 'sales_rep', titleRu: 'Торговый представитель', titleKz: 'Сауда өкілі', descRu: 'Личные встречи, 60-секундное демо на телефоне, ведение точки до пилота.', descKz: 'Кездесулер, телефонда 60 секундтық демо, пилотқа дейін сүйемелдеу.' },
  { id: 'implementer', titleRu: 'Партнёр по внедрению', titleKz: 'Енгізу серіктесі', descRu: 'Настройка услуг, прайса, графика и обучение администратора бизнеса.', descKz: 'Қызметтерді, прайсты, кестені баптау және әкімшіні оқыту.' },
  { id: 'city_partner', titleRu: 'Руководитель города', titleKz: 'Қала басшысы', descRu: 'Развитие сети представителей, районов и запусков в одном городе.', descKz: 'Бір қаладағы өкілдер желісін және іске қосуды дамыту.' },
  { id: 'country_partner', titleRu: 'Руководитель страны', titleKz: 'Ел басшысы', descRu: 'Стратегический партнёр по исследованию и открытию нового рынка.', descKz: 'Жаңа нарықты зерттеу және ашу жөніндегі стратегиялық серіктес.' },
];

export const PublicPartnersPage: React.FC<PublicPartnersPageProps> = ({ onBackToLogin }) => {
  const [lang, setLang] = useState<'RU' | 'KZ'>('RU');
  const [plan, setPlan] = useState<CommissionPlanConfig>(DEFAULT_COMMISSION_PLAN);

  // Interactive calculator
  const [calcTariff, setCalcTariff] = useState(45000);
  const [calcClients, setCalcClients] = useState(5);
  const [calcRole, setCalcRole] = useState<'sales_rep' | 'city_partner' | 'referral' | 'implementer'>('sales_rep');

  // Application form
  const [fullName, setFullName] = useState('');
  const [city, setCity] = useState('Атырау');
  const [country, setCountry] = useState('Казахстан');
  const [format, setFormat] = useState<PartnerFormat>('sales_rep');
  const [languages, setLanguages] = useState('RU / KZ');
  const [salesExperience, setSalesExperience] = useState('');
  const [niches, setNiches] = useState('');
  const [hasTeam, setHasTeam] = useState(false);
  const [canMeetOffline, setCanMeetOffline] = useState(true);
  const [weeklyHours, setWeeklyHours] = useState('10–15 часов');
  const [approxContacts, setApproxContacts] = useState('');
  const [contactMethod, setContactMethod] = useState('');
  const [consentGiven, setConsentGiven] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string>('');
  const [submitError, setSubmitError] = useState<string>('');

  useEffect(() => {
    api.publicCommissionPreview()
      .then(res => {
        if (res?.plan) setPlan(prev => ({ ...prev, ...res.plan }));
      })
      .catch(() => {
        // Keep transparent default proposal rates
      });
  }, []);

  const unit = calculateUnitEconomics({
    grossAmountKZT: calcTariff,
    paymentFeePercent: plan.paymentFeePercent,
    scheme: calcRole === 'referral' ? 'referral' : calcRole === 'city_partner' ? 'sales_city' : 'sales_only',
    plan,
    setupFeeKZT: calcRole === 'implementer' ? 15000 : 0,
  });

  const perClientMonthly =
    calcRole === 'sales_rep'
      ? unit.salesRepKZT
      : calcRole === 'city_partner'
      ? unit.cityPartnerKZT
      : calcRole === 'referral'
      ? unit.referralPartnerKZT
      : unit.implementerSetupKZT;

  const estimatedTotal = perClientMonthly * calcClients;

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitSuccess('');
    setSubmitting(true);
    try {
      const res = await api.publicPartnerApply({
        fullName,
        city,
        country,
        format,
        languages,
        salesExperience,
        niches,
        hasTeam,
        canMeetOffline,
        weeklyHours,
        approxContacts,
        contactMethod,
        consentGiven,
      });
      setSubmitSuccess(res.message);
      setFullName('');
      setContactMethod('');
      setSalesExperience('');
      setNiches('');
      setConsentGiven(false);
    } catch (err: any) {
      setSubmitError(err?.message || 'Не удалось отправить заявку.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F9F6] dark:bg-[#091416] text-[#122F33] dark:text-[#EDF6F3]">
      <header className="sticky top-0 z-20 border-b border-[#DBE6E1] dark:border-[#203A3E] bg-[#F6F9F6]/90 dark:bg-[#091416]/90 backdrop-blur">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToLogin}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DBE6E1] dark:border-[#28484D] px-3 py-1.5 text-xs text-[#3B5553] dark:text-[#CBD9D5] hover:bg-slate-900"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{lang === 'RU' ? 'В систему' : 'Жүйеге'}</span>
            </button>
            <div>
              <div className="text-sm font-bold text-[#122F33] dark:text-white">6AI Partners</div>
              <div className="text-[11px] text-[#506864] dark:text-[#9CB7B1]">6-ai-chat-bot.vercel.app</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setLang(l => (l === 'RU' ? 'KZ' : 'RU'))}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-[#112124] border border-[#DBE6E1] dark:border-[#28484D] px-3 py-1.5 text-xs font-medium text-emerald-300"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{lang === 'RU' ? 'ҚАЗ' : 'РУС'}</span>
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-10">
        {/* Hero */}
        <section className="rounded-3xl border border-[#DBE6E1] dark:border-[#203A3E] bg-gradient-to-br from-[#EFF8F5] dark:from-[#112124] via-white dark:via-[#112124] to-emerald-950/40 p-6 sm:p-10 space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 text-xs text-emerald-300">
            <Handshake className="w-3.5 h-3.5" />
            <span>{lang === 'RU' ? 'Партнёрская программа без взносов и обязательных закупок' : 'Кіру жарнасынсыз серіктестік бағдарлама'}</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#122F33] dark:text-white">
            {lang === 'RU'
              ? 'Помогайте бизнесу вашего города подключать AI-администратора 6AI'
              : 'Өз қалаңыздағы бизнеске 6AI AI-әкімшісін қосуға көмектесіңіз'}
          </h1>
          <p className="text-sm sm:text-base text-[#3B5553] dark:text-[#CBD9D5] max-w-2xl leading-relaxed">
            {lang === 'RU'
              ? '6AI — казахстанская платформа автоматизации заявок в WhatsApp, записи клиентов, интернет-витрины и CRM. Вы получаете обучение, демо-сценарии, персональный QR-код и прозрачный расчёт вознаграждений с подтверждённых оплат.'
              : '6AI — WhatsApp өтінімдерін, клиенттерді жазуды, интернет-витринаны және CRM-ді автоматтандыратын қазақстандық платформа. Сіз оқу, демо-сценарийлер, жеке QR-код және расталған төлемдерден ашық сыйақы аласыз.'}
          </p>
          <div className="flex flex-wrap gap-3 pt-2 text-xs text-[#3B5553] dark:text-[#CBD9D5]">
            <span className="rounded-xl bg-[#F0F5F1] dark:bg-[#162B2E]/85 px-3 py-1.5">✅ {lang === 'RU' ? '0 ₸ входной взнос' : '0 ₸ кіру жарнасы'}</span>
            <span className="rounded-xl bg-[#F0F5F1] dark:bg-[#162B2E]/85 px-3 py-1.5">✅ {lang === 'RU' ? `Защита сделки ${plan.protectionDays} дней` : `Мәмілені қорғау ${plan.protectionDays} күн`}</span>
            <span className="rounded-xl bg-[#F0F5F1] dark:bg-[#162B2E]/85 px-3 py-1.5">✅ {lang === 'RU' ? 'Обучение за 60 минут' : '60 минуттық оқыту'}</span>
          </div>
        </section>

        {/* Honest Disclaimer */}
        {!plan.approvedByFounder && (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-700/40 bg-[#FFF1D5]/80 dark:bg-[#3B3014]/50 p-4 text-xs text-amber-200 leading-relaxed">
            <ShieldAlert className="w-5 h-5 shrink-0 text-amber-400" />
            <div>
              <strong>{lang === 'RU' ? 'Предварительная модель (не публичная оферта).' : 'Алдын ала модель (жария оферта емес).'}</strong>{' '}
              {lang === 'RU'
                ? 'Указанные проценты используются как ориентир для тестового расчёта. Окончательные условия закрепляются в договоре перед началом работы. Заработок не гарантирован и зависит от подтверждённых оплат клиентов.'
                : 'Көрсетілген пайыздар тестілік есеп үшін қолданылады. Түпкілікті шарттар жұмысты бастамас бұрын келісімшартта бекітіледі.'}
            </div>
          </div>
        )}

        {/* Formats */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-white">{lang === 'RU' ? '5 форматов сотрудничества' : 'Ынтымақтастықтың 5 форматы'}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FORMATS.map(f => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFormat(f.id)}
                className={`text-left rounded-2xl border p-4 transition ${
                  format === f.id
                    ? 'border-emerald-500 bg-emerald-950/20'
                    : 'border-[#DBE6E1] dark:border-[#203A3E] bg-white/90 dark:bg-[#112124]/80 hover:border-slate-700'
                }`}
              >
                <div className="text-sm font-semibold text-white">{lang === 'RU' ? f.titleRu : f.titleKz}</div>
                <p className="text-xs text-[#506864] dark:text-[#9CB7B1] mt-1.5 leading-relaxed">{lang === 'RU' ? f.descRu : f.descKz}</p>
              </button>
            ))}
          </div>
        </section>

        {/* Interactive Calculator */}
        <section className="rounded-3xl border border-[#DBE6E1] dark:border-[#203A3E] bg-white/90 dark:bg-[#112124]/85 p-5 sm:p-7 space-y-5">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-emerald-400" />
            <h2 className="text-lg font-bold text-[#122F33] dark:text-white">
              {lang === 'RU' ? 'Примерный калькулятор вознаграждения' : 'Болжамды сыйақы калькуляторы'}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-[#506864] dark:text-[#9CB7B1] mb-1.5">{lang === 'RU' ? 'Формат' : 'Формат'}</label>
              <select
                value={calcRole}
                onChange={e => setCalcRole(e.target.value as any)}
                className="w-full rounded-xl border border-[#DBE6E1] dark:border-[#28484D] bg-[#F6F9F6] dark:bg-[#091416] px-3 py-2.5 text-sm text-[#122F33] dark:text-white"
              >
                <option value="sales_rep">Торговый представитель ({plan.salesRepPercent}% / {plan.salesRepMonths} мес.)</option>
                <option value="referral">Реферальный партнёр ({plan.referralPercent}% / {plan.referralMonths} мес.)</option>
                <option value="city_partner">Руководитель города ({plan.cityPartnerSoloPercent}%)</option>
                <option value="implementer">Внедренец ({plan.implementerSetupPercent}% с настройки 15 000 ₸)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#506864] dark:text-[#9CB7B1] mb-1.5">{lang === 'RU' ? 'Тариф подписки (₸/мес)' : 'Жазылым тарифі (₸/ай)'}</label>
              <input
                type="number"
                min={0}
                step={5000}
                value={calcTariff}
                onChange={e => setCalcTariff(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-xl border border-[#DBE6E1] dark:border-[#28484D] bg-[#F6F9F6] dark:bg-[#091416] px-3 py-2.5 text-sm text-[#122F33] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#506864] dark:text-[#9CB7B1] mb-1.5">{lang === 'RU' ? 'Активных оплаченных клиентов' : 'Белсенді төленген клиенттер'}</label>
              <input
                type="number"
                min={1}
                max={200}
                value={calcClients}
                onChange={e => setCalcClients(Math.max(1, Number(e.target.value) || 1))}
                className="w-full rounded-xl border border-[#DBE6E1] dark:border-[#28484D] bg-[#F6F9F6] dark:bg-[#091416] px-3 py-2.5 text-sm text-[#122F33] dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl bg-[#F6F9F6] dark:bg-[#091416] border border-[#DBE6E1] dark:border-[#203A3E] p-4">
            <div>
              <div className="text-[11px] text-[#506864] dark:text-[#9CB7B1]">{lang === 'RU' ? 'База расчёта (после комиссии 2%)' : 'Есептік база (2% комиссиядан кейін)'}</div>
              <div className="text-lg font-bold text-[#122F33] dark:text-white mt-0.5">{unit.commissionBaseKZT.toLocaleString('ru-RU')} ₸</div>
            </div>
            <div>
              <div className="text-[11px] text-[#506864] dark:text-[#9CB7B1]">{lang === 'RU' ? 'С 1 клиента' : '1 клиенттен'}</div>
              <div className="text-lg font-bold text-emerald-400 mt-0.5">{perClientMonthly.toLocaleString('ru-RU')} ₸</div>
            </div>
            <div>
              <div className="text-[11px] text-[#506864] dark:text-[#9CB7B1]">{lang === 'RU' ? `Итого за ${calcClients} клиент(ов)` : `${calcClients} клиентке барлығы`}</div>
              <div className="text-xl font-bold text-emerald-300 mt-0.5">{estimatedTotal.toLocaleString('ru-RU')} ₸</div>
            </div>
          </div>
          <p className="text-[11px] text-slate-500">
            Расчёт является примерным (округление вниз до целых тенге). Комиссия начисляется только после подтверждённой оплаты, без учёта возвратов и банковских комиссий. Доход не гарантирован.
          </p>
        </section>

        {/* Application Form */}
        <section className="rounded-3xl border border-[#DBE6E1] dark:border-[#203A3E] bg-white/90 dark:bg-[#112124]/90 p-5 sm:p-8 space-y-5">
          <div className="flex items-center gap-2">
            <Send className="w-5 h-5 text-emerald-400" />
            <h2 className="text-xl font-bold text-white">{lang === 'RU' ? 'Оставить заявку партнёра' : 'Серіктес өтінімін қалдыру'}</h2>
          </div>

          {submitSuccess && (
            <div className="flex items-start gap-2 rounded-2xl border border-emerald-600/50 bg-[#DBF5E9] dark:bg-[#123B32]/60 p-4 text-sm text-emerald-200">
              <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" />
              <span>{submitSuccess}</span>
            </div>
          )}

          {submitError && (
            <div className="rounded-2xl border border-rose-600/50 bg-[#FDECEC] dark:bg-[#3A191D]/60 p-4 text-sm text-rose-200">{submitError}</div>
          )}

          <form onSubmit={handleApply} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#3B5553] dark:text-[#CBD9D5] mb-1">{lang === 'RU' ? 'Имя и фамилия *' : 'Аты-жөні *'}</label>
              <input required value={fullName} onChange={e => setFullName(e.target.value)} className="w-full rounded-xl border border-[#DBE6E1] dark:border-[#28484D] bg-[#F6F9F6] dark:bg-[#091416] px-3 py-2.5 text-sm text-[#122F33] dark:text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#3B5553] dark:text-[#CBD9D5] mb-1">{lang === 'RU' ? 'Город *' : 'Қала *'}</label>
              <input required value={city} onChange={e => setCity(e.target.value)} className="w-full rounded-xl border border-[#DBE6E1] dark:border-[#28484D] bg-[#F6F9F6] dark:bg-[#091416] px-3 py-2.5 text-sm text-[#122F33] dark:text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#3B5553] dark:text-[#CBD9D5] mb-1">{lang === 'RU' ? 'Страна' : 'Ел'}</label>
              <input value={country} onChange={e => setCountry(e.target.value)} className="w-full rounded-xl border border-[#DBE6E1] dark:border-[#28484D] bg-[#F6F9F6] dark:bg-[#091416] px-3 py-2.5 text-sm text-[#122F33] dark:text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#3B5553] dark:text-[#CBD9D5] mb-1">{lang === 'RU' ? 'Интересующий формат' : 'Қызықтыратын формат'}</label>
              <select value={format} onChange={e => setFormat(e.target.value as PartnerFormat)} className="w-full rounded-xl border border-[#DBE6E1] dark:border-[#28484D] bg-[#F6F9F6] dark:bg-[#091416] px-3 py-2.5 text-sm text-[#122F33] dark:text-white">
                {FORMATS.map(f => <option key={f.id} value={f.id}>{lang === 'RU' ? f.titleRu : f.titleKz}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#3B5553] dark:text-[#CBD9D5] mb-1">{lang === 'RU' ? 'Языки общения' : 'Қарым-қатынас тілдері'}</label>
              <input value={languages} onChange={e => setLanguages(e.target.value)} placeholder="RU / KZ" className="w-full rounded-xl border border-[#DBE6E1] dark:border-[#28484D] bg-[#F6F9F6] dark:bg-[#091416] px-3 py-2.5 text-sm text-[#122F33] dark:text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#3B5553] dark:text-[#CBD9D5] mb-1">{lang === 'RU' ? 'Контакт (Telegram / WhatsApp / Email) *' : 'Байланыс *'}</label>
              <input required value={contactMethod} onChange={e => setContactMethod(e.target.value)} placeholder="+7... или @username" className="w-full rounded-xl border border-[#DBE6E1] dark:border-[#28484D] bg-[#F6F9F6] dark:bg-[#091416] px-3 py-2.5 text-sm text-[#122F33] dark:text-white" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs text-[#3B5553] dark:text-[#CBD9D5] mb-1">{lang === 'RU' ? 'Опыт продаж / сферы бизнеса, с которыми работаете' : 'Сату тәжірибесі / жұмыс істейтін салалар'}</label>
              <input value={salesExperience} onChange={e => setSalesExperience(e.target.value)} placeholder="Например: салоны красоты, магазины, дистрибуция косметики" className="w-full rounded-xl border border-[#DBE6E1] dark:border-[#28484D] bg-[#F6F9F6] dark:bg-[#091416] px-3 py-2.5 text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#3B5553] dark:text-[#CBD9D5] mb-1">{lang === 'RU' ? 'Доступное время в неделю' : 'Аптасына қолжетімді уақыт'}</label>
              <input value={weeklyHours} onChange={e => setWeeklyHours(e.target.value)} className="w-full rounded-xl border border-[#DBE6E1] dark:border-[#28484D] bg-[#F6F9F6] dark:bg-[#091416] px-3 py-2.5 text-sm text-[#122F33] dark:text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#3B5553] dark:text-[#CBD9D5] mb-1">{lang === 'RU' ? 'Примерное число деловых контактов' : 'Іскерлік байланыстар саны'}</label>
              <input value={approxContacts} onChange={e => setApproxContacts(e.target.value)} placeholder="Например: 20–50 владельцев бизнеса" className="w-full rounded-xl border border-[#DBE6E1] dark:border-[#28484D] bg-[#F6F9F6] dark:bg-[#091416] px-3 py-2.5 text-sm text-white" />
            </div>
            <div className="sm:col-span-2 flex flex-wrap gap-6 pt-1 text-xs text-[#3B5553] dark:text-[#CBD9D5]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={canMeetOffline} onChange={e => setCanMeetOffline(e.target.checked)} className="accent-emerald-500" />
                <span>{lang === 'RU' ? 'Готов проводить встречи офлайн' : 'Офлайн кездесулерге дайынмын'}</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={hasTeam} onChange={e => setHasTeam(e.target.checked)} className="accent-emerald-500" />
                <span>{lang === 'RU' ? 'Есть собственная команда' : 'Өз командам бар'}</span>
              </label>
            </div>
            <div className="sm:col-span-2">
              <label className="inline-flex items-start gap-2.5 cursor-pointer text-xs text-[#3B5553] dark:text-[#CBD9D5]">
                <input type="checkbox" required checked={consentGiven} onChange={e => setConsentGiven(e.target.checked)} className="mt-0.5 accent-emerald-500" />
                <span>
                  {lang === 'RU'
                    ? 'Я согласен(на) на обработку указанных данных для рассмотрения партнёрской заявки (без спам-рассылок).'
                    : 'Өтінімді қарау үшін көрсетілген деректерді өңдеуге келісемін.'}
                </span>
              </label>
            </div>
            <div className="sm:col-span-2 pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-6 py-3 text-sm font-semibold text-white"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Отправка...' : lang === 'RU' ? 'Отправить заявку' : 'Өтінімді жіберу'}</span>
              </button>
            </div>
          </form>
        </section>

        {/* FAQ */}
        <section className="space-y-3 pb-10">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-sky-400" />
            <h2 className="text-lg font-bold text-[#122F33] dark:text-white">Частые вопросы</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {[
              { q: 'Нужно ли платить за вход или покупать лицензию?', a: 'Нет. Участие бесплатное — мы не взимаем взносы и не строим платный вход.' },
              { q: 'Когда начисляется вознаграждение?', a: 'Только после подтверждённой оплаты подписки клиентом, вычета комиссии платежа и завершения проверочного периода (холда).' },
              { q: 'Что будет при возврате оплаты клиентом?', a: 'Комиссия автоматически пересчитывается через отдельную корректирующую запись.' },
              { q: 'Можно ли обещать клиенту 1С, Kaspi API и телефонию?', a: 'Нет. В работе используются только проверенные функции, отмеченные к продаже в системе.' },
            ].map((item, idx) => (
              <div key={idx} className="rounded-2xl border border-[#DBE6E1] dark:border-[#203A3E] bg-white/90 dark:bg-[#112124]/75 p-4">
                <div className="font-semibold text-[#122F33] dark:text-white">{item.q}</div>
                <p className="text-[#506864] dark:text-[#9CB7B1] mt-1 leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};
