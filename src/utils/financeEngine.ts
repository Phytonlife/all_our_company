import type { CommissionPlanConfig, CommissionEntry, SubscriptionPayment } from '../types/growth4';

/**
 * Exact integer-tenge financial & commission calculator for 6AI.
 * Rounds each role payout DOWN (Math.floor) to whole tenge per subscription per period.
 * Guarantees commission base is never negative.
 */

export interface CommissionBreakdownResult {
  grossAmountKZT: number;
  pilotOffsetKZT: number;
  refundedAmountKZT: number;
  paymentFeeKZT: number;
  commissionBaseKZT: number;
  salesRepKZT: number;
  cityPartnerKZT: number;
  countryPartnerKZT: number;
  referralPartnerKZT: number;
  implementerSetupKZT: number;
  totalNetworkKZT: number;
  directCostKZT: number;
  companyRemainingKZT: number;
  isLossMaking: boolean;
  breakEvenPriceKZT: number;
  maxAllowedDiscountKZT: number;
}

export function floorKzt(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.floor(value);
}

/**
 * Computes exact fee, base, network payouts, and remaining margin in integer KZT.
 */
export function calculateUnitEconomics(params: {
  grossAmountKZT: number;
  refundedAmountKZT?: number;
  pilotOffsetKZT?: number;
  paymentFeePercent: number;
  overridePaymentFeeKZT?: number; // e.g. retained bank fee on partial refund
  scheme: 'sales_only' | 'sales_city' | 'sales_city_country' | 'referral';
  plan: CommissionPlanConfig;
  setupFeeKZT?: number;
}): CommissionBreakdownResult {
  const gross = Math.max(0, Math.round(params.grossAmountKZT));
  const pilotOffset = Math.max(0, Math.round(params.pilotOffsetKZT || 0));
  const effectiveGross = gross; // pilot offset is already included in total month price if applied
  const refunded = Math.max(0, Math.round(params.refundedAmountKZT || 0));
  const fee =
    typeof params.overridePaymentFeeKZT === 'number'
      ? Math.max(0, Math.round(params.overridePaymentFeeKZT))
      : floorKzt((effectiveGross * params.paymentFeePercent) / 100);

  const base = Math.max(0, effectiveGross - refunded - fee);

  let salesRepKZT = 0;
  let cityPartnerKZT = 0;
  let countryPartnerKZT = 0;
  let referralPartnerKZT = 0;

  if (params.scheme === 'referral') {
    referralPartnerKZT = floorKzt((base * params.plan.referralPercent) / 100);
  } else if (params.scheme === 'sales_only') {
    salesRepKZT = floorKzt((base * params.plan.salesRepPercent) / 100);
  } else if (params.scheme === 'sales_city') {
    salesRepKZT = floorKzt((base * params.plan.salesRepPercent) / 100);
    cityPartnerKZT = floorKzt((base * params.plan.cityPartnerSoloPercent) / 100);
  } else if (params.scheme === 'sales_city_country') {
    salesRepKZT = floorKzt((base * params.plan.salesRepPercent) / 100);
    cityPartnerKZT = floorKzt((base * params.plan.cityPartnerWithCountryPercent) / 100);
    countryPartnerKZT = floorKzt((base * params.plan.countryPartnerPercent) / 100);
  }

  const totalNetworkKZT = salesRepKZT + cityPartnerKZT + countryPartnerKZT + referralPartnerKZT;
  const setupFeeKZT = Math.max(0, Math.round(params.setupFeeKZT || 0));
  const implementerSetupKZT = setupFeeKZT > 0
    ? floorKzt((setupFeeKZT * params.plan.implementerSetupPercent) / 100)
    : 0;

  const directCostKZT = Math.max(0, Math.round(params.plan.directCostPerClientKZT));
  const companyRemainingKZT = base - totalNetworkKZT - directCostKZT;

  const networkRate =
    params.scheme === 'referral'
      ? params.plan.referralPercent
      : params.scheme === 'sales_only'
      ? params.plan.salesRepPercent
      : params.scheme === 'sales_city'
      ? params.plan.salesRepPercent + params.plan.cityPartnerSoloPercent
      : params.plan.salesRepPercent + params.plan.cityPartnerWithCountryPercent + params.plan.countryPartnerPercent;

  const feeFactor = 1 - params.paymentFeePercent / 100;
  const netShareFactor = Math.max(0.01, feeFactor * (1 - networkRate / 100));
  const breakEvenPriceKZT = Math.ceil(directCostKZT / netShareFactor);
  const maxAllowedDiscountKZT = Math.max(0, effectiveGross - breakEvenPriceKZT);

  return {
    grossAmountKZT: effectiveGross,
    pilotOffsetKZT: pilotOffset,
    refundedAmountKZT: refunded,
    paymentFeeKZT: fee,
    commissionBaseKZT: base,
    salesRepKZT,
    cityPartnerKZT,
    countryPartnerKZT,
    referralPartnerKZT,
    implementerSetupKZT,
    totalNetworkKZT,
    directCostKZT,
    companyRemainingKZT,
    isLossMaking: companyRemainingKZT < 0,
    breakEvenPriceKZT,
    maxAllowedDiscountKZT,
  };
}

/**
 * Generates ledger CommissionEntry records for a payment (or refund recalculation).
 */
export function buildCommissionEntriesForPayment(
  payment: SubscriptionPayment,
  plan: CommissionPlanConfig,
  idPrefix: string
): CommissionEntry[] {
  const breakdown = calculateUnitEconomics({
    grossAmountKZT: payment.grossAmountKZT,
    refundedAmountKZT: payment.refundedAmountKZT,
    pilotOffsetKZT: payment.pilotOffsetKZT,
    paymentFeePercent: plan.paymentFeePercent,
    overridePaymentFeeKZT: payment.paymentFeeKZT,
    scheme: payment.scheme,
    plan,
    setupFeeKZT: payment.setupFeeKZT,
  });

  const entries: CommissionEntry[] = [];
  const now = new Date().toISOString();

  const pushRole = (
    role: CommissionEntry['recipientRole'],
    recipientId: string | undefined,
    recipientName: string | undefined,
    ratePercent: number,
    amountKZT: number,
    periodLabel: string
  ) => {
    if (!recipientName || amountKZT <= 0) return;
    entries.push({
      id: `${idPrefix}-${role}`,
      paymentId: payment.id,
      businessCode: payment.businessCode,
      businessName: payment.businessName,
      tariffName: payment.tariffName,
      billingPeriodLabel: periodLabel,
      recipientId: recipientId || role,
      recipientName,
      recipientRole: role,
      grossAmountKZT: payment.grossAmountKZT,
      feeKZT: breakdown.paymentFeeKZT,
      baseKZT: breakdown.commissionBaseKZT,
      ratePercent,
      amountKZT,
      status: payment.status === 'confirmed' ? 'accrued' : 'awaiting_payment',
      availableAt: payment.availableAt,
      planVersion: payment.planVersion,
      isDemo: payment.isDemo,
      createdAt: now,
    });
  };

  if (payment.scheme === 'referral') {
    if (payment.billingMonth <= plan.referralMonths) {
      pushRole(
        'referral_partner',
        payment.referralPartnerId,
        payment.referralPartnerName,
        plan.referralPercent,
        breakdown.referralPartnerKZT,
        `${payment.billingMonth} из ${plan.referralMonths}`
      );
    }
  } else {
    if (payment.billingMonth <= plan.salesRepMonths) {
      pushRole(
        'sales_rep',
        payment.salesRepId,
        payment.salesRepName,
        plan.salesRepPercent,
        breakdown.salesRepKZT,
        `${payment.billingMonth} из ${plan.salesRepMonths}`
      );
    }
    if (payment.scheme === 'sales_city') {
      pushRole(
        'city_partner',
        payment.cityPartnerId,
        payment.cityPartnerName,
        plan.cityPartnerSoloPercent,
        breakdown.cityPartnerKZT,
        `Месяц ${payment.billingMonth}`
      );
    } else if (payment.scheme === 'sales_city_country') {
      pushRole(
        'city_partner',
        payment.cityPartnerId,
        payment.cityPartnerName,
        plan.cityPartnerWithCountryPercent,
        breakdown.cityPartnerKZT,
        `Месяц ${payment.billingMonth}`
      );
      pushRole(
        'country_partner',
        payment.countryPartnerId,
        payment.countryPartnerName,
        plan.countryPartnerPercent,
        breakdown.countryPartnerKZT,
        `Месяц ${payment.billingMonth}`
      );
    }
  }

  if (payment.setupFeeKZT > 0 && breakdown.implementerSetupKZT > 0 && payment.implementerName) {
    entries.push({
      id: `${idPrefix}-implementer`,
      paymentId: payment.id,
      businessCode: payment.businessCode,
      businessName: payment.businessName,
      tariffName: `${payment.tariffName} (Настройка)`,
      billingPeriodLabel: 'Разовая настройка',
      recipientId: payment.implementerId || 'implementer',
      recipientName: payment.implementerName,
      recipientRole: 'implementer',
      grossAmountKZT: payment.setupFeeKZT,
      feeKZT: 0,
      baseKZT: payment.setupFeeKZT,
      ratePercent: plan.implementerSetupPercent,
      amountKZT: breakdown.implementerSetupKZT,
      status: 'awaiting_conditions',
      availableAt: payment.availableAt,
      planVersion: payment.planVersion,
      note: 'Доступно после подписания акта/приёмки внедрения',
      isDemo: payment.isDemo,
      createdAt: now,
    });
  }

  return entries;
}
