import { getBackendUrl } from './api';
import { getImageUrl } from './image';
import { stripTitleBrandSuffix } from './seo';

export const CALCULATOR_TYPE_OPTIONS = [
  { value: 'ppf', label: 'PPF Calculator (Public Provident Fund)' },
  { value: 'emi', label: 'EMI Calculator (General Loan)' },
  { value: 'epf', label: 'EPF Calculator (Employees Provident Fund)' },
  { value: 'home_loan', label: 'Home Loan EMI Calculator' },
  { value: 'car_loan', label: 'Car Loan EMI Calculator' },
  { value: 'education_loan', label: 'Education Loan EMI Calculator' },
  { value: 'rd', label: 'RD Calculator (Recurring Deposit)' },
  { value: 'fd', label: 'FD Calculator (Fixed Deposit)' },
  { value: 'sip', label: 'SIP Calculator (Mutual Fund)' },
  { value: 'lumpsum', label: 'Lumpsum Investment Calculator' },
  { value: 'simple_interest', label: 'Simple Interest Calculator' },
  { value: 'compound_interest', label: 'Compound Interest Calculator' },
  { value: 'gst', label: 'GST Calculator' },
  { value: 'nps', label: 'NPS Calculator (National Pension System)' },
  { value: 'age', label: 'Age Calculator' },
  { value: 'percentage', label: 'Percentage Calculator' },
];

export const CALCULATOR_PRESETS = {
  ppf: {
    amountLabel: 'Yearly investment',
    defaultAmount: 10000,
    minAmount: 500,
    maxAmount: 150000,
    stepAmount: 500,
    rateLabel: 'Rate of interest (p.a)',
    defaultRate: 7.1,
    minRate: 4,
    maxRate: 12,
    stepRate: 0.1,
    isRateEditable: true,
    tenureLabel: 'Time period (in years)',
    defaultTenure: 15,
    minTenure: 15,
    maxTenure: 50,
    stepTenure: 1,
    tenureUnit: 'years',
  },
  emi: {
    amountLabel: 'Loan amount',
    defaultAmount: 500000,
    minAmount: 10000,
    maxAmount: 10000000,
    stepAmount: 10000,
    rateLabel: 'Rate of interest (p.a)',
    defaultRate: 9.5,
    minRate: 1,
    maxRate: 30,
    stepRate: 0.1,
    isRateEditable: true,
    tenureLabel: 'Loan tenure',
    defaultTenure: 5,
    minTenure: 1,
    maxTenure: 30,
    stepTenure: 1,
    tenureUnit: 'years',
  },
  home_loan: {
    amountLabel: 'Home loan amount',
    defaultAmount: 2500000,
    minAmount: 100000,
    maxAmount: 50000000,
    stepAmount: 50000,
    rateLabel: 'Interest rate (p.a)',
    defaultRate: 8.5,
    minRate: 5,
    maxRate: 18,
    stepRate: 0.1,
    isRateEditable: true,
    tenureLabel: 'Loan tenure',
    defaultTenure: 20,
    minTenure: 1,
    maxTenure: 30,
    stepTenure: 1,
    tenureUnit: 'years',
  },
  car_loan: {
    amountLabel: 'Car loan amount',
    defaultAmount: 800000,
    minAmount: 50000,
    maxAmount: 10000000,
    stepAmount: 25000,
    rateLabel: 'Interest rate (p.a)',
    defaultRate: 9.0,
    minRate: 5,
    maxRate: 20,
    stepRate: 0.1,
    isRateEditable: true,
    tenureLabel: 'Loan tenure',
    defaultTenure: 5,
    minTenure: 1,
    maxTenure: 10,
    stepTenure: 1,
    tenureUnit: 'years',
  },
  education_loan: {
    amountLabel: 'Education loan amount',
    defaultAmount: 1000000,
    minAmount: 50000,
    maxAmount: 15000000,
    stepAmount: 25000,
    rateLabel: 'Interest rate (p.a)',
    defaultRate: 9.5,
    minRate: 4,
    maxRate: 18,
    stepRate: 0.1,
    isRateEditable: true,
    tenureLabel: 'Repayment tenure',
    defaultTenure: 7,
    minTenure: 1,
    maxTenure: 15,
    stepTenure: 1,
    tenureUnit: 'years',
  },
  epf: {
    amountLabel: 'Monthly salary (Basic + DA)',
    defaultAmount: 25000,
    minAmount: 5000,
    maxAmount: 500000,
    stepAmount: 1000,
    rateLabel: 'EPF interest rate (p.a)',
    defaultRate: 8.25,
    minRate: 5,
    maxRate: 12,
    stepRate: 0.05,
    isRateEditable: true,
    tenureLabel: 'Years to retirement',
    defaultTenure: 30,
    minTenure: 1,
    maxTenure: 45,
    stepTenure: 1,
    tenureUnit: 'years',
    extraConfig: {
      employeeContribPct: 12,
      employerContribPct: 3.67,
      annualSalaryHikePct: 5,
    },
  },
  rd: {
    amountLabel: 'Monthly investment',
    defaultAmount: 5000,
    minAmount: 500,
    maxAmount: 200000,
    stepAmount: 500,
    rateLabel: 'Rate of interest (p.a)',
    defaultRate: 6.8,
    minRate: 3,
    maxRate: 12,
    stepRate: 0.1,
    isRateEditable: true,
    tenureLabel: 'Time period',
    defaultTenure: 5,
    minTenure: 1,
    maxTenure: 10,
    stepTenure: 1,
    tenureUnit: 'years',
  },
  fd: {
    amountLabel: 'Total investment',
    defaultAmount: 100000,
    minAmount: 5000,
    maxAmount: 10000000,
    stepAmount: 5000,
    rateLabel: 'Rate of interest (p.a)',
    defaultRate: 7.0,
    minRate: 3,
    maxRate: 12,
    stepRate: 0.1,
    isRateEditable: true,
    tenureLabel: 'Time period',
    defaultTenure: 5,
    minTenure: 1,
    maxTenure: 15,
    stepTenure: 1,
    tenureUnit: 'years',
  },
  sip: {
    amountLabel: 'Monthly investment',
    defaultAmount: 10000,
    minAmount: 500,
    maxAmount: 500000,
    stepAmount: 500,
    rateLabel: 'Expected return rate (p.a)',
    defaultRate: 12,
    minRate: 1,
    maxRate: 30,
    stepRate: 0.5,
    isRateEditable: true,
    tenureLabel: 'Time period',
    defaultTenure: 10,
    minTenure: 1,
    maxTenure: 40,
    stepTenure: 1,
    tenureUnit: 'years',
  },
  lumpsum: {
    amountLabel: 'Total investment',
    defaultAmount: 100000,
    minAmount: 1000,
    maxAmount: 10000000,
    stepAmount: 5000,
    rateLabel: 'Expected return rate (p.a)',
    defaultRate: 12,
    minRate: 1,
    maxRate: 30,
    stepRate: 0.5,
    isRateEditable: true,
    tenureLabel: 'Time period',
    defaultTenure: 10,
    minTenure: 1,
    maxTenure: 40,
    stepTenure: 1,
    tenureUnit: 'years',
  },
  simple_interest: {
    amountLabel: 'Principal amount',
    defaultAmount: 100000,
    minAmount: 1000,
    maxAmount: 10000000,
    stepAmount: 1000,
    rateLabel: 'Rate of interest (p.a)',
    defaultRate: 8,
    minRate: 1,
    maxRate: 30,
    stepRate: 0.5,
    isRateEditable: true,
    tenureLabel: 'Time period',
    defaultTenure: 5,
    minTenure: 1,
    maxTenure: 30,
    stepTenure: 1,
    tenureUnit: 'years',
  },
  compound_interest: {
    amountLabel: 'Principal amount',
    defaultAmount: 100000,
    minAmount: 1000,
    maxAmount: 10000000,
    stepAmount: 1000,
    rateLabel: 'Rate of interest (p.a)',
    defaultRate: 8,
    minRate: 1,
    maxRate: 30,
    stepRate: 0.5,
    isRateEditable: true,
    tenureLabel: 'Time period',
    defaultTenure: 5,
    minTenure: 1,
    maxTenure: 30,
    stepTenure: 1,
    tenureUnit: 'years',
  },
  nps: {
    amountLabel: 'Monthly contribution',
    defaultAmount: 5000,
    minAmount: 500,
    maxAmount: 200000,
    stepAmount: 500,
    rateLabel: 'Expected return (p.a)',
    defaultRate: 10,
    minRate: 5,
    maxRate: 16,
    stepRate: 0.5,
    isRateEditable: true,
    tenureLabel: 'Years of investment',
    defaultTenure: 25,
    minTenure: 1,
    maxTenure: 42,
    stepTenure: 1,
    tenureUnit: 'years',
  },
  gst: {
    amountLabel: 'Total amount',
    defaultAmount: 10000,
    minAmount: 100,
    maxAmount: 10000000,
    stepAmount: 100,
    rateLabel: 'GST Slab (%)',
    defaultRate: 18,
    minRate: 0,
    maxRate: 28,
    stepRate: 1,
    isRateEditable: true,
    tenureLabel: 'Mode (0 = Exclusive, 1 = Inclusive)',
    defaultTenure: 0,
    minTenure: 0,
    maxTenure: 1,
    stepTenure: 1,
    tenureUnit: 'years',
  },
  percentage: {
    amountLabel: 'Total value',
    defaultAmount: 500,
    minAmount: 1,
    maxAmount: 1000000,
    stepAmount: 1,
    rateLabel: 'Percentage (%)',
    defaultRate: 25,
    minRate: 0,
    maxRate: 100,
    stepRate: 0.5,
    isRateEditable: true,
    tenureLabel: 'Precision',
    defaultTenure: 1,
    minTenure: 1,
    maxTenure: 1,
    stepTenure: 1,
    tenureUnit: 'years',
  },
  age: {
    amountLabel: 'Birth Year',
    defaultAmount: 2000,
    minAmount: 1950,
    maxAmount: 2026,
    stepAmount: 1,
    rateLabel: 'Target Year',
    defaultRate: 2026,
    minRate: 2020,
    maxRate: 2050,
    stepRate: 1,
    isRateEditable: true,
    tenureLabel: 'Month',
    defaultTenure: 1,
    minTenure: 1,
    maxTenure: 12,
    stepTenure: 1,
    tenureUnit: 'months',
  },
};

export function formatINR(value) {
  const num = Math.round(Number(value) || 0);
  return `₹${num.toLocaleString('en-IN')}`;
}

export function formatNumberIN(value) {
  const num = Number(value) || 0;
  return num.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

export function getEffectiveCalculatorConfig(tool) {
  const preset = CALCULATOR_PRESETS[tool?.calculatorType] || CALCULATOR_PRESETS.ppf;
  const saved = tool?.calculatorConfig || {};
  return {
    ...preset,
    ...saved,
    extraConfig: {
      ...(preset.extraConfig || {}),
      ...(saved.extraConfig || {}),
    },
  };
}

/**
 * Pure financial calculation router producing Groww-aligned summary metrics,
 * 2-slice Donut data, and yearly/amortization schedule rows.
 */
export function runToolCalculation({
  calculatorType = 'ppf',
  amount = 10000,
  rate = 7.1,
  tenure = 15,
  tenureUnit = 'years',
  salaryHikePct = 5,
  gstInclusive = false,
  dobStr = '',
  refDateStr = '',
}) {
  const p = Math.max(0, Number(amount) || 0);
  const r = Math.max(0, Number(rate) || 0);
  const tRaw = Math.max(1, Number(tenure) || 1);
  const years = tenureUnit === 'months' ? tRaw / 12 : tRaw;
  const months = tenureUnit === 'months' ? Math.round(tRaw) : Math.round(tRaw * 12);

  if (calculatorType === 'ppf') {
    const annualRate = r / 100;
    let balance = 0;
    let totalInvested = 0;
    const scheduleRows = [];

    for (let yr = 1; yr <= Math.round(years); yr += 1) {
      const opening = balance;
      const deposit = p;
      const interest = (opening + deposit) * annualRate;
      const closing = opening + deposit + interest;
      totalInvested += deposit;
      balance = closing;
      scheduleRows.push([
        `Year ${yr}`,
        formatINR(opening),
        formatINR(deposit),
        formatINR(interest),
        formatINR(closing),
      ]);
    }

    const totalInterest = Math.max(0, balance - totalInvested);
    return {
      summary: [
        { label: 'Invested amount', value: formatINR(totalInvested) },
        { label: 'Total interest', value: formatINR(totalInterest) },
        { label: 'Maturity value', value: formatINR(balance), highlight: true },
      ],
      chart: {
        primaryLabel: 'Invested amount',
        primaryValue: Math.round(totalInvested),
        secondaryLabel: 'Total interest',
        secondaryValue: Math.round(totalInterest),
      },
      schedule: {
        title: 'Year-wise PPF Balance Schedule',
        columns: ['Year', 'Opening Balance', 'Annual Deposit', 'Interest Earned', 'Closing Balance'],
        rows: scheduleRows,
      },
    };
  }

  if (['emi', 'home_loan', 'car_loan', 'education_loan'].includes(calculatorType)) {
    const monthlyRate = r / 12 / 100;
    let emi = 0;
    if (monthlyRate === 0) {
      emi = p / months;
    } else {
      const factor = Math.pow(1 + monthlyRate, months);
      emi = (p * monthlyRate * factor) / (factor - 1);
    }
    const totalAmount = emi * months;
    const totalInterest = Math.max(0, totalAmount - p);

    // Build annual amortization rows
    let remaining = p;
    const scheduleRows = [];
    const totalYears = Math.ceil(months / 12);

    for (let yr = 1; yr <= totalYears; yr += 1) {
      let yrPrincipal = 0;
      let yrInterest = 0;
      const mStart = (yr - 1) * 12 + 1;
      const mEnd = Math.min(months, yr * 12);
      for (let m = mStart; m <= mEnd; m += 1) {
        const intPart = remaining * monthlyRate;
        const prinPart = Math.min(remaining, Math.max(0, emi - intPart));
        yrInterest += intPart;
        yrPrincipal += prinPart;
        remaining = Math.max(0, remaining - prinPart);
      }
      scheduleRows.push([
        `Year ${yr}`,
        formatINR(yrPrincipal),
        formatINR(yrInterest),
        formatINR(yrPrincipal + yrInterest),
        formatINR(remaining),
      ]);
    }

    return {
      summary: [
        { label: 'Monthly EMI', value: formatINR(emi), highlight: true },
        { label: 'Principal amount', value: formatINR(p) },
        { label: 'Total interest', value: formatINR(totalInterest) },
        { label: 'Total amount', value: formatINR(totalAmount) },
      ],
      chart: {
        primaryLabel: 'Principal amount',
        primaryValue: Math.round(p),
        secondaryLabel: 'Total interest',
        secondaryValue: Math.round(totalInterest),
      },
      schedule: {
        title: 'Yearly Loan Amortization Schedule',
        columns: ['Year', 'Principal Paid', 'Interest Paid', 'Total Payment', 'Remaining Balance'],
        rows: scheduleRows,
      },
    };
  }

  if (calculatorType === 'epf') {
    const hike = Math.max(0, Number(salaryHikePct) || 0) / 100;
    const monthlyRate = r / 12 / 100;
    const empPct = 0.12;
    const erPct = 0.0367;
    let salary = p;
    let balance = 0;
    let totalContributed = 0;
    const scheduleRows = [];

    for (let yr = 1; yr <= Math.round(years); yr += 1) {
      const opening = balance;
      let yrEmp = 0;
      let yrEr = 0;
      let yrInt = 0;
      for (let m = 1; m <= 12; m += 1) {
        const monthlyEmp = salary * empPct;
        const monthlyEr = salary * erPct;
        const interest = balance * monthlyRate;
        balance += monthlyEmp + monthlyEr + interest;
        yrEmp += monthlyEmp;
        yrEr += monthlyEr;
        yrInt += interest;
      }
      totalContributed += yrEmp + yrEr;
      scheduleRows.push([
        `Year ${yr}`,
        formatINR(opening),
        formatINR(yrEmp + yrEr),
        formatINR(yrInt),
        formatINR(balance),
      ]);
      salary *= 1 + hike;
    }

    const totalInterest = Math.max(0, balance - totalContributed);
    return {
      summary: [
        { label: 'Total contribution', value: formatINR(totalContributed) },
        { label: 'Total interest earned', value: formatINR(totalInterest) },
        { label: 'Total EPF corpus', value: formatINR(balance), highlight: true },
      ],
      chart: {
        primaryLabel: 'Total contribution',
        primaryValue: Math.round(totalContributed),
        secondaryLabel: 'Interest earned',
        secondaryValue: Math.round(totalInterest),
      },
      schedule: {
        title: 'Year-wise EPF Accumulation Schedule',
        columns: ['Year', 'Opening Balance', 'Annual Contrib.', 'Interest Earned', 'Closing Balance'],
        rows: scheduleRows,
      },
    };
  }

  if (calculatorType === 'rd') {
    // Standard Indian Bank Quarterly Compounding RD Formula
    const qRate = r / 400;
    let maturity = 0;
    for (let k = 1; k <= months; k += 1) {
      const remQuarters = k / 3;
      maturity += p * Math.pow(1 + qRate, remQuarters);
    }
    const invested = p * months;
    const returns = Math.max(0, maturity - invested);

    const scheduleRows = [];
    const totalYears = Math.ceil(months / 12);
    for (let yr = 1; yr <= totalYears; yr += 1) {
      const mSoFar = Math.min(months, yr * 12);
      let matYr = 0;
      for (let k = 1; k <= mSoFar; k += 1) {
        matYr += p * Math.pow(1 + qRate, k / 3);
      }
      const invYr = p * mSoFar;
      scheduleRows.push([
        `Year ${yr}`,
        formatINR(invYr),
        formatINR(Math.max(0, matYr - invYr)),
        formatINR(matYr),
      ]);
    }

    return {
      summary: [
        { label: 'Invested amount', value: formatINR(invested) },
        { label: 'Est. returns', value: formatINR(returns) },
        { label: 'Total value', value: formatINR(maturity), highlight: true },
      ],
      chart: {
        primaryLabel: 'Invested amount',
        primaryValue: Math.round(invested),
        secondaryLabel: 'Est. returns',
        secondaryValue: Math.round(returns),
      },
      schedule: {
        title: 'Recurring Deposit Growth Summary',
        columns: ['Period', 'Total Deposited', 'Interest Earned', 'Cumulative Value'],
        rows: scheduleRows,
      },
    };
  }

  if (calculatorType === 'sip' || calculatorType === 'nps') {
    const i = r / 12 / 100;
    const invested = p * months;
    const futureValue =
      i === 0 ? invested : p * ((Math.pow(1 + i, months) - 1) / i) * (1 + i);
    const returns = Math.max(0, futureValue - invested);
    return {
      summary: [
        { label: 'Invested amount', value: formatINR(invested) },
        { label: 'Est. returns', value: formatINR(returns) },
        { label: 'Total value', value: formatINR(futureValue), highlight: true },
      ],
      chart: {
        primaryLabel: 'Invested amount',
        primaryValue: Math.round(invested),
        secondaryLabel: 'Est. returns',
        secondaryValue: Math.round(returns),
      },
      schedule: null,
    };
  }

  if (calculatorType === 'fd' || calculatorType === 'lumpsum' || calculatorType === 'compound_interest') {
    const freq = calculatorType === 'fd' ? 4 : 1;
    const maturity = p * Math.pow(1 + r / (100 * freq), freq * years);
    const returns = Math.max(0, maturity - p);
    return {
      summary: [
        { label: 'Invested amount', value: formatINR(p) },
        { label: 'Est. returns', value: formatINR(returns) },
        { label: 'Total value', value: formatINR(maturity), highlight: true },
      ],
      chart: {
        primaryLabel: 'Invested amount',
        primaryValue: Math.round(p),
        secondaryLabel: 'Est. returns',
        secondaryValue: Math.round(returns),
      },
      schedule: null,
    };
  }

  if (calculatorType === 'simple_interest') {
    const interest = (p * r * years) / 100;
    const total = p + interest;
    return {
      summary: [
        { label: 'Principal amount', value: formatINR(p) },
        { label: 'Total interest', value: formatINR(interest) },
        { label: 'Total amount', value: formatINR(total), highlight: true },
      ],
      chart: {
        primaryLabel: 'Principal amount',
        primaryValue: Math.round(p),
        secondaryLabel: 'Total interest',
        secondaryValue: Math.round(interest),
      },
      schedule: null,
    };
  }

  if (calculatorType === 'gst') {
    let baseAmount = p;
    let gstAmount = (p * r) / 100;
    let totalAmount = p + gstAmount;
    if (gstInclusive) {
      baseAmount = p / (1 + r / 100);
      gstAmount = p - baseAmount;
      totalAmount = p;
    }
    return {
      summary: [
        { label: 'Base / Net amount', value: formatINR(baseAmount) },
        { label: `Total GST (${r}%)`, value: formatINR(gstAmount) },
        { label: 'Post-GST total', value: formatINR(totalAmount), highlight: true },
      ],
      chart: {
        primaryLabel: 'Base amount',
        primaryValue: Math.round(baseAmount),
        secondaryLabel: 'GST amount',
        secondaryValue: Math.round(gstAmount),
      },
      schedule: null,
    };
  }

  if (calculatorType === 'percentage') {
    const computed = (p * r) / 100;
    return {
      summary: [
        { label: 'Base Value', value: formatNumberIN(p) },
        { label: `${r}% of ${formatNumberIN(p)}`, value: formatNumberIN(computed), highlight: true },
      ],
      chart: {
        primaryLabel: 'Remaining %',
        primaryValue: Math.max(0, Math.round(100 - Math.min(100, r))),
        secondaryLabel: 'Selected %',
        secondaryValue: Math.min(100, Math.round(r)),
      },
      schedule: null,
    };
  }

  // Age fallback
  const dDob = dobStr ? new Date(dobStr) : new Date(`${Math.round(p)}-01-01`);
  const dRef = refDateStr ? new Date(refDateStr) : new Date();
  let yrs = dRef.getFullYear() - dDob.getFullYear();
  let mos = dRef.getMonth() - dDob.getMonth();
  let days = dRef.getDate() - dDob.getDate();
  if (days < 0) {
    mos -= 1;
    const prevMonthLastDay = new Date(dRef.getFullYear(), dRef.getMonth(), 0).getDate();
    days += prevMonthLastDay;
  }
  if (mos < 0) {
    yrs -= 1;
    mos += 12;
  }
  return {
    summary: [
      { label: 'Exact Age', value: `${Math.max(0, yrs)} Yrs ${Math.max(0, mos)} Mos ${Math.max(0, days)} Days`, highlight: true },
    ],
    chart: null,
    schedule: null,
  };
}

// ==========================================
// SERVER FETCH HELPERS FOR NEXT.JS PAGES
// ==========================================

export async function fetchToolsHubServer({
  page = 1,
  limit = 12,
  category = '',
  subCategory = '',
  search = '',
} = {}) {
  try {
    const backendUrl = getBackendUrl();
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (category) params.set('category', category);
    if (subCategory) params.set('subCategory', subCategory);
    if (search) params.set('search', search);

    const res = await fetch(`${backendUrl}/apis/v1/tools/hub?${params.toString()}`, {
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.success ? json.data : null;
  } catch {
    return null;
  }
}

export async function resolveToolRouteServer({
  category,
  subCategory = '',
  slug = '',
  page = 1,
  limit = 12,
}) {
  try {
    const backendUrl = getBackendUrl();
    const params = new URLSearchParams({
      category: String(category || '').toLowerCase(),
      page: String(page),
      limit: String(limit),
    });
    if (subCategory) params.set('subCategory', String(subCategory).toLowerCase());
    if (slug) params.set('slug', String(slug).toLowerCase());

    const res = await fetch(`${backendUrl}/apis/v1/tools/resolve?${params.toString()}`, {
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.success ? json.data : null;
  } catch {
    return null;
  }
}

export function buildToolSeoMetadata({ resolved, canonicalPath }) {
  if (!resolved) {
    return {
      title: 'Tool Not Found',
      description: 'The requested calculator or tool could not be found.',
    };
  }

  if (resolved.mode === 'tool' && resolved.tool) {
    const { tool } = resolved;
    const title = stripTitleBrandSuffix(
      tool.seo?.metaTitle?.trim() || `${tool.name} - Online Calculator`
    );
    const description =
      tool.seo?.metaDescription?.trim() ||
      tool.shortDescription ||
      `Use the free online ${tool.name} on Education Masters for accurate instant results and detailed breakdown schedules.`;
    const ogImageUrl = tool.featuredImage ? getImageUrl(tool.featuredImage, '') : '';

    return {
      title,
      description,
      keywords:
        tool.seo?.metaKeywords?.trim() ||
        `${tool.name}, ${tool.category?.name || 'calculator'}, online calculator`,
      robots:
        tool.seo?.allowIndexing === false
          ? { index: false, follow: false }
          : { index: true, follow: true },
      alternates: { canonical: `https://educationmasters.in${canonicalPath}` },
      openGraph: {
        title,
        description,
        url: `https://educationmasters.in${canonicalPath}`,
        siteName: 'Education Masters',
        type: 'website',
        ...(ogImageUrl
          ? {
              images: [
                {
                  url: ogImageUrl,
                  width: 1200,
                  height: 630,
                  alt: tool.name,
                },
              ],
            }
          : {}),
      },
      twitter: {
        card: ogImageUrl ? 'summary_large_image' : 'summary',
        title,
        description,
        ...(ogImageUrl ? { images: [ogImageUrl] } : {}),
      },
    };
  }

  const target = resolved.subCategory || resolved.category;
  const fallbackName = target?.name || 'Calculators';
  const title = stripTitleBrandSuffix(
    target?.seo?.metaTitle?.trim() || `${fallbackName} - Free Online Calculators & Tools`
  );
  const description =
    target?.seo?.metaDescription?.trim() ||
    target?.description ||
    `Explore accurate ${fallbackName} tools and financial calculators on Education Masters.`;

  return {
    title,
    description,
    keywords: target?.seo?.metaKeywords?.trim() || `${fallbackName}, online tools, calculators`,
    robots:
      target?.seo?.allowIndexing === false
        ? { index: false, follow: false }
        : { index: true, follow: true },
    alternates: { canonical: `https://educationmasters.in${canonicalPath}` },
    openGraph: {
      title,
      description,
      url: `https://educationmasters.in${canonicalPath}`,
      siteName: 'Education Masters',
      type: 'website',
    },
  };
}

