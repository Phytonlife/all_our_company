import React, { useState } from 'react';
import { Calculator, AlertTriangle, CheckCircle2, ShieldAlert, Plus, RotateCcw, AlertCircle } from 'lucide-react';
import type { AuthUser, CommissionPlanConfig, Growth4DataBundle, SubscriptionPayment } from '../types/growth4';
import { calculateUnitEconomics } from '../utils/financeEngine';
import { api } from '../services/api';

interface CommissionsViewProps {
  user: AuthUser;
  data: Growth4DataBundle;
  onRefresh: () => Promise<void>;
}

export const CommissionsView: React.FC<CommissionsViewProps> = ({ user, data, onRefresh }) => {
  const [subTab, setSubTab] = useState<'ledger' | 'calculator' | 'plan' | 'disputes'>('ledger');
  const [includeDemo, setIncludeDemo] = useState(true);
  const [planDraft, setPlanDraft] = useState<CommissionPlanConfig>(data.commissionPlan);

  // Calculator state
  const [calcGross, setCalcGross] = useState(45000);
  const [calcRefund, setCalcRefund] = useState(0);
  const [calcSetup, setCalcSetup] = useState(0);
  const [calcScheme, setCalcScheme] = useState<SubscriptionPayment['scheme']>('sales_city_country');

  // New Payment state
  const [showPayForm, setShowPayForm] = useState(false);
  const [payBiz, setPayBiz] = useState('');
  const [payExtId, setPayExtId] = useState('');
  const [payGross, setPayGross] = useState(45000);
  const [payPilotOffset, setPayPilotOffset] = useState(0);
  const [paySetup, setPaySetup] = useState(0);
  const [payScheme, setPayScheme] = useState<SubscriptionPayment['scheme']>('sales_city');
  const [payRepName, setPayRepName] = useState('');
  const [payCityName, setPayCityName] = useState('');
  const [payRefName, setPayRefName] = useState('');
  const [payImplName, setPayImplName] = useState('');
  const [payMonth, setPayMonth] = useState(1);

  // Dispute form
  const [disputeBiz, setDisputeBiz] = useState('');
  const [disputeReason, setDisputeReason] = useState('');

  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const isFounder = user.role === 'founder';
  const canConfirmPayments = user.role === 'founder' || user.role === 'operations' || user.role === 'finance';
  const canApprovePayouts = user.role === 'founder' || user.role === 'finance';

  const calcResult = calculateUnitEconomics({
    grossAmountKZT: calcGross,
    refundedAmountKZT: calcRefund,
    paymentFeePercent: data.commissionPlan.paymentFeePercent,
    scheme: calcScheme,
    plan: data.commissionPlan,
    setupFeeKZT: calcSetup,
  });

  const visiblePayments = data.payments.filter(p => includeDemo || !p.isDemo);
  const visibleEntries = data.commissionEntries.filter(c => includeDemo || !c.isDemo);

  const realOwed = data.commissionEntries
    .filter(c => !c.isDemo && c.status !== 'paid')
    .reduce((s, c) => s + c.amountKZT, 0);
  const realPaid = data.commissionEntries
    .filter(c => !c.isDemo && c.status === 'paid')
    .reduce((s, c) => s + c.amountKZT, 0);

  const handleSavePlan = async (approved?: boolean) => {
    setErr('');
    setMsg('');
    try {
      await api.updateCommissionPlan({
        ...planDraft,
        ...(typeof approved === 'boolean' ? { approvedByFounder: approved } : {}),
      });
      setMsg(approved ? 'План комиссий утверждён основателем!' : 'Параметры плана комиссий сохранены.');
      await onRefresh();
    } catch (e: any) {
      setErr(e?.message || 'Ошибка сохранения плана.');
    }
  };

  const handleCreatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await api.createPayment({
        businessName: payBiz,
        externalPaymentId: payExtId || undefined,
        grossAmountKZT: payGross,
        pilotOffsetKZT: payPilotOffset,
        setupFeeKZT: paySetup,
        scheme: payScheme,
        billingMonth: payMonth,
        salesRepName: payRepName || undefined,
        cityPartnerName: payCityName || undefined,
        referralPartnerName: payRefName || undefined,
        implementerName: payImplName || undefined,
        isDemo: false,
      });
      setPayBiz('');
      setPayExtId('');
      setShowPayForm(false);
      setMsg('Подтверждённая оплата записана, комиссии рассчитаны в целых тенге.');
      await onRefresh();
    } catch (e: any) {
      setErr(e?.message || 'Не удалось провести оплату.');
    }
  };

  const handleRefund = async (p: SubscriptionPayment) => {
    const raw = window.prompt(`Сумма возврата для «${p.businessName}» (макс ${p.grossAmountKZT - p.refundedAmountKZT} ₸):`, '15000');
    if (!raw) return;
    const amt = Math.round(Number(raw) || 0);
    if (amt <= 0) return;
    setErr('');
    setMsg('');
    try {
      await api.refundPayment(p.id, { refundAmountKZT: amt, reason: 'Ручная корректировка возврата' });
      setMsg(`Возврат ${amt.toLocaleString('ru-RU')} ₸ проведён. Созданы корректирующие записи без удаления истории.`);
      await onRefresh();
    } catch (e: any) {
      setErr(e?.message || 'Ошибка проведения возврата.');
    }
  };

  const handleEntryStatus = async (id: string, status: 'approved' | 'paid' | 'disputed') => {
    setErr('');
    setMsg('');
    try {
      await api.updateCommission(id, { status });
      setMsg(`Статус записи обновлён: ${status}.`);
      await onRefresh();
    } catch (e: any) {
      setErr(e?.message || 'Операция отклонена.');
    }
  };

  const handleCreateDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await api.createDispute({ businessName: disputeBiz, reason: disputeReason });
      setDisputeBiz('');
      setDisputeReason('');
      setMsg('Спор зарегистрирован и передан на рассмотрение.');
      await onRefresh();
    } catch (e: any) {
      setErr(e?.message || 'Не удалось создать спор.');
    }
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Комиссии, расчёты и юнит-экономика</h2>
          <p className="text-xs text-slate-500">
            Точный расчёт в целых тенге (округление вниз). Реально к выплате: {realOwed.toLocaleString('ru-RU')} ₸ · Выплачено: {realPaid.toLocaleString('ru-RU')} ₸
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'ledger', label: 'Реестр и оплаты' },
            { id: 'calculator', label: 'Калькулятор маржи' },
            { id: 'plan', label: 'Настройка ставок' },
            { id: 'disputes', label: `Споры (${data.disputes.length})` },
          ].map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as any)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium border ${subTab === t.id ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 dark:border-slate-700'}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {!data.commissionPlan.approvedByFounder && (
        <div className="flex items-start gap-2 rounded-2xl border border-amber-400/50 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-xs text-amber-900 dark:text-amber-200">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
          <span>План вознаграждений находится в статусе «Предложение». До утверждения основателем реальные выплаты заблокированы.</span>
        </div>
      )}

      {msg && <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/30 p-3 text-xs text-emerald-700 dark:text-emerald-200"><CheckCircle2 className="w-4 h-4" />{msg}</div>}
      {err && <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-200"><AlertCircle className="w-4 h-4" />{err}</div>}

      {/* LEDGER & PAYMENTS */}
      {subTab === 'ledger' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input type="checkbox" checked={includeDemo} onChange={e => setIncludeDemo(e.target.checked)} className="accent-emerald-500" />
              <span>Показывать учебный пример расчёта (песочница)</span>
            </label>
            {canConfirmPayments && (
              <button
                type="button"
                onClick={() => setShowPayForm(v => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 text-white px-3.5 py-2 text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> Подтвердить оплату
              </button>
            )}
          </div>

          {showPayForm && (
            <form onSubmit={handleCreatePayment} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input required value={payBiz} onChange={e => setPayBiz(e.target.value)} placeholder="Название бизнеса *" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
              <input value={payExtId} onChange={e => setPayExtId(e.target.value)} placeholder="ID платежа (защита от дубля)" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
              <select value={payScheme} onChange={e => setPayScheme(e.target.value as any)} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm">
                <option value="sales_only">Только торговый</option>
                <option value="sales_city">Торговый + Город</option>
                <option value="sales_city_country">Торговый + Город + Страна</option>
                <option value="referral">Реферальная ссылка</option>
              </select>
              <input type="number" min={1} value={payGross} onChange={e => setPayGross(Number(e.target.value) || 0)} placeholder="Оплата (₸)" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
              <input type="number" min={0} value={payPilotOffset} onChange={e => setPayPilotOffset(Number(e.target.value) || 0)} placeholder="Зачёт пилота (₸)" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
              <input type="number" min={0} value={paySetup} onChange={e => setPaySetup(Number(e.target.value) || 0)} placeholder="Настройка (₸)" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
              <input value={payRepName} onChange={e => setPayRepName(e.target.value)} placeholder="Торговый представитель" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
              <input value={payCityName} onChange={e => setPayCityName(e.target.value)} placeholder="Руководитель города" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
              <input value={payRefName} onChange={e => setPayRefName(e.target.value)} placeholder="Реферальный партнёр" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
              <input value={payImplName} onChange={e => setPayImplName(e.target.value)} placeholder="Внедренец" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
              <input type="number" min={1} max={36} value={payMonth} onChange={e => setPayMonth(Number(e.target.value) || 1)} placeholder="Месяц подписки" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
              <button type="submit" className="rounded-xl bg-emerald-600 text-white px-4 py-2 text-xs font-semibold">Провести оплату и начислить</button>
            </form>
          )}

          {/* Payments Table */}
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Подтверждённые оплаты ({visiblePayments.length})</h3>
            {visiblePayments.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-xs text-slate-500">
                Реальных подтверждённых оплат пока нет.
              </div>
            ) : (
              visiblePayments.map(p => (
                <div key={p.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                      <span className="font-mono">{p.businessCode}</span>
                      <span>· {p.paidAt}</span>
                      <span>· Месяц {p.billingMonth}</span>
                      {p.isDemo && <span className="font-semibold text-amber-500">Учебный пример</span>}
                    </div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">{p.businessName}</div>
                    <div className="text-xs text-slate-500">
                      Оплата: {p.grossAmountKZT.toLocaleString('ru-RU')} ₸ · Комиссия: {p.paymentFeeKZT.toLocaleString('ru-RU')} ₸ · Возврат: {p.refundedAmountKZT.toLocaleString('ru-RU')} ₸ · База: <strong>{p.commissionBaseKZT.toLocaleString('ru-RU')} ₸</strong>
                    </div>
                  </div>
                  {canApprovePayouts && p.refundedAmountKZT < p.grossAmountKZT && (
                    <button
                      type="button"
                      onClick={() => handleRefund(p)}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-400/50 text-rose-600 dark:text-rose-400 px-3 py-1.5 text-xs font-medium"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Возврат
                    </button>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Commission Ledger Entries */}
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Реестр начислений ({visibleEntries.length})</h3>
            <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500">
                  <tr>
                    <th className="p-3">Бизнес / Период</th>
                    <th className="p-3">Получатель</th>
                    <th className="p-3">База / Ставка</th>
                    <th className="p-3">Сумма</th>
                    <th className="p-3">Статус</th>
                    <th className="p-3">Действие</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {visibleEntries.map(c => (
                    <tr key={c.id}>
                      <td className="p-3">
                        <div className="font-semibold text-slate-900 dark:text-white">{c.businessName}</div>
                        <div className="text-[11px] text-slate-500">{c.billingPeriodLabel} {c.isDemo ? '· Учебный' : ''}</div>
                      </td>
                      <td className="p-3">{c.recipientName}<div className="text-[11px] text-slate-400">{c.recipientRole}</div></td>
                      <td className="p-3">{c.baseKZT.toLocaleString('ru-RU')} ₸ · {c.ratePercent}%</td>
                      <td className={`p-3 font-bold ${c.amountKZT < 0 ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        {c.amountKZT.toLocaleString('ru-RU')} ₸
                      </td>
                      <td className="p-3">{c.status}</td>
                      <td className="p-3">
                        {canApprovePayouts && !c.isAdjustment && c.status !== 'paid' && (
                          <div className="flex gap-1.5">
                            {c.status !== 'approved' && (
                              <button type="button" onClick={() => handleEntryStatus(c.id, 'approved')} className="rounded-lg bg-sky-600 text-white px-2.5 py-1 text-[11px]">Утвердить</button>
                            )}
                            {c.status === 'approved' && (
                              <button type="button" onClick={() => handleEntryStatus(c.id, 'paid')} className="rounded-lg bg-emerald-600 text-white px-2.5 py-1 text-[11px]">Выплачено</button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* UNIT ECONOMICS CALCULATOR */}
      {subTab === 'calculator' && (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-emerald-500" />
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Независимый калькулятор юнит-экономики</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs text-slate-500 mb-1">Тариф (₸)</label>
              <input type="number" value={calcGross} onChange={e => setCalcGross(Number(e.target.value) || 0)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Возврат (₸)</label>
              <input type="number" value={calcRefund} onChange={e => setCalcRefund(Number(e.target.value) || 0)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Разовая настройка (₸)</label>
              <input type="number" value={calcSetup} onChange={e => setCalcSetup(Number(e.target.value) || 0)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Схема</label>
              <select value={calcScheme} onChange={e => setCalcScheme(e.target.value as any)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm">
                <option value="sales_city_country">Торговый + Город + Страна (25%)</option>
                <option value="sales_city">Торговый + Город (25%)</option>
                <option value="sales_only">Только торговый (20%)</option>
                <option value="referral">Реферал (15%)</option>
              </select>
            </div>
          </div>

          {calcResult.isLossMaking && (
            <div className="flex items-start gap-2 rounded-2xl border border-rose-500/60 bg-rose-50 dark:bg-rose-950/40 p-4 text-xs text-rose-800 dark:text-rose-200">
              <AlertTriangle className="w-5 h-5 shrink-0 text-rose-500" />
              <div>
                <strong>Убыточный тариф!</strong> После вычета эквайринга, комиссий сети и прямых затрат ({calcResult.directCostKZT.toLocaleString('ru-RU')} ₸) остаток составляет{' '}
                <strong>{calcResult.companyRemainingKZT.toLocaleString('ru-RU')} ₸</strong>. Минимальная безубыточная цена: {calcResult.breakEvenPriceKZT.toLocaleString('ru-RU')} ₸.
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 p-3.5 border border-slate-200 dark:border-slate-800">
              <div className="text-slate-500">Комиссия платежа ({data.commissionPlan.paymentFeePercent}%)</div>
              <div className="text-base font-bold mt-1">{calcResult.paymentFeeKZT.toLocaleString('ru-RU')} ₸</div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 p-3.5 border border-slate-200 dark:border-slate-800">
              <div className="text-slate-500">База комиссий</div>
              <div className="text-base font-bold mt-1">{calcResult.commissionBaseKZT.toLocaleString('ru-RU')} ₸</div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 p-3.5 border border-slate-200 dark:border-slate-800">
              <div className="text-slate-500">Выплаты сети итого</div>
              <div className="text-base font-bold text-sky-600 dark:text-sky-400 mt-1">{calcResult.totalNetworkKZT.toLocaleString('ru-RU')} ₸</div>
            </div>
            <div className={`rounded-xl p-3.5 border ${calcResult.isLossMaking ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/30' : 'border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/20'}`}>
              <div className="text-slate-500">Остаток компании до налогов</div>
              <div className={`text-base font-bold mt-1 ${calcResult.isLossMaking ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                {calcResult.companyRemainingKZT.toLocaleString('ru-RU')} ₸
              </div>
            </div>
          </div>

          <div className="text-xs text-slate-500 flex flex-wrap gap-4">
            <span>Торговый: <strong>{calcResult.salesRepKZT.toLocaleString('ru-RU')} ₸</strong></span>
            <span>Город: <strong>{calcResult.cityPartnerKZT.toLocaleString('ru-RU')} ₸</strong></span>
            <span>Страна: <strong>{calcResult.countryPartnerKZT.toLocaleString('ru-RU')} ₸</strong></span>
            <span>Реферал: <strong>{calcResult.referralPartnerKZT.toLocaleString('ru-RU')} ₸</strong></span>
            <span>Внедренец (настройка): <strong>{calcResult.implementerSetupKZT.toLocaleString('ru-RU')} ₸</strong></span>
            <span>Макс. скидка до нуля: <strong>{calcResult.maxAllowedDiscountKZT.toLocaleString('ru-RU')} ₸</strong></span>
          </div>
        </div>
      )}

      {/* EDITABLE PLAN */}
      {subTab === 'plan' && (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Настройки партнёрского плана ({data.commissionPlan.version})
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {([
              ['paymentFeePercent', 'Комиссия платежа %'],
              ['salesRepPercent', 'Торговый %'],
              ['salesRepMonths', 'Торговый (мес)'],
              ['cityPartnerSoloPercent', 'Город (без страны) %'],
              ['cityPartnerWithCountryPercent', 'Город (со страной) %'],
              ['countryPartnerPercent', 'Страна %'],
              ['referralPercent', 'Реферал %'],
              ['implementerSetupPercent', 'Внедренец (настройка) %'],
              ['protectionDays', 'Защита сделки (дней)'],
              ['holdDays', 'Холд выплаты (дней)'],
              ['directCostPerClientKZT', 'Прямые затраты / клиент (₸)'],
              ['maxNetworkPercent', 'Предел сети %'],
            ] as const).map(([key, label]) => (
              <div key={key}>
                <label className="block text-slate-500 mb-1">{label}</label>
                <input
                  type="number"
                  disabled={!isFounder}
                  value={planDraft[key]}
                  onChange={e => setPlanDraft(prev => ({ ...prev, [key]: Number(e.target.value) || 0 }))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm disabled:opacity-60"
                />
              </div>
            ))}
          </div>
          {isFounder ? (
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => handleSavePlan(false)} className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold">
                Сохранить черновик
              </button>
              <button type="button" onClick={() => handleSavePlan(true)} className="rounded-xl bg-emerald-600 text-white px-4 py-2 text-xs font-semibold">
                Утвердить план для реальных выплат
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-500">Изменять и утверждать ставки может только основатель.</p>
          )}
        </div>
      )}

      {/* DISPUTES */}
      {subTab === 'disputes' && (
        <div className="space-y-4">
          <form onSubmit={handleCreateDispute} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap gap-3">
            <input required value={disputeBiz} onChange={e => setDisputeBiz(e.target.value)} placeholder="Бизнес / сделка" className="w-56 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
            <input required value={disputeReason} onChange={e => setDisputeReason(e.target.value)} placeholder="Причина спора по комиссии или закреплению" className="flex-1 min-w-[200px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm" />
            <button type="submit" className="rounded-xl bg-amber-500 text-slate-950 px-4 py-2 text-xs font-semibold">Открыть спор</button>
          </form>

          {data.disputes.map(d => (
            <div key={d.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-xs flex flex-wrap justify-between gap-2">
              <div>
                <div className="font-bold text-slate-900 dark:text-white">{d.businessName} · {d.status}</div>
                <p className="text-slate-600 dark:text-slate-300 mt-1">{d.reason}</p>
                <div className="text-slate-400 mt-1">Автор: {d.createdBy}</div>
              </div>
              {canApprovePayouts && d.status === 'open' && (
                <button
                  type="button"
                  onClick={async () => {
                    await api.resolveDispute(d.id, { status: 'resolved', resolution: 'Рассмотрено и закрыто руководителем.' });
                    await onRefresh();
                  }}
                  className="rounded-xl bg-emerald-600 text-white px-3 py-1.5 text-xs font-semibold self-start"
                >
                  Закрыть спор
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
