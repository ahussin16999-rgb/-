// ===== payment.js — Installment & Payment Logic =====

const PLANS = [
  { id: 'cash',    label: 'كاش',        months: 0,  rate: 0,     discount: 0.05  }, // 5% خصم
  { id: '6m',      label: '6 أشهر',     months: 6,  rate: 0.08,  discount: 0     },
  { id: '12m',     label: 'سنة',        months: 12, rate: 0.10,  discount: 0     },
  { id: '24m',     label: 'سنتين',      months: 24, rate: 0.13,  discount: 0     },
  { id: '36m',     label: '3 سنوات',    months: 36, rate: 0.16,  discount: 0     },
  { id: '48m',     label: '4 سنوات',    months: 48, rate: 0.19,  discount: 0     },
  { id: '60m',     label: '5 سنوات',    months: 60, rate: 0.22,  discount: 0     },
];

/**
 * Calculate installment plan
 * @param {number} price       - Car price (numeric)
 * @param {number} downPct     - Down payment percentage (0-80)
 * @param {string} planId      - Plan id from PLANS
 * @returns {object}           - Full breakdown
 */
function calcInstallment(price, downPct, planId) {
  const plan       = PLANS.find(p => p.id === planId) || PLANS[0];
  const downAmt    = price * (downPct / 100);
  const financed   = price - downAmt;

  if (plan.id === 'cash') {
    const discount = price * plan.discount;
    return {
      plan,
      price,
      downPct,
      downAmt,
      financed:      0,
      totalInterest: 0,
      totalAmount:   price - discount,
      discount,
      monthly:       0,
      months:        0,
      effectiveRate: 0,
    };
  }

  const totalInterest = financed * plan.rate;
  const totalAmount   = financed + totalInterest;
  const monthly       = totalAmount / plan.months;

  return {
    plan,
    price,
    downPct,
    downAmt,
    financed,
    totalInterest,
    totalAmount:   downAmt + totalAmount,
    discount:      0,
    monthly,
    months:        plan.months,
    effectiveRate: plan.rate * 100,
  };
}

function formatEGP(n) {
  return Number(n).toLocaleString('ar-EG', { maximumFractionDigits: 0 }) + ' ج.م';
}

function parsePriceStr(str) {
  return parseInt(String(str).replace(/[^0-9]/g, '')) || 0;
}
