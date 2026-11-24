/**
 * Borç Paneli — bütün hesaplar bu dosyadadır. Hepsi saf fonksiyondur
 * (yan etkisi yok, aynı girdiye hep aynı sonucu verir) ve finance.test.ts ile sınanır.
 * Oranlar ondalık tutulur: 0.024 = %2,40 (aylık).
 */
import type { Debt, DebtType, Settings } from './types';

// ───────────────────────── Temel formüller ─────────────────────────

/** Bugünkü değer: n ay boyunca her ay `pmt` ödemenin, aylık `r` getiriyle bugünkü karşılığı. */
export function pv(r: number, n: number, pmt: number): number {
  if (n <= 0) return 0;
  if (Math.abs(r) < 1e-12) return pmt * n;
  return (pmt * (1 - Math.pow(1 + r, -n))) / r;
}

/**
 * Örtük aylık faiz: pmt × (1 − (1+r)^−n) / r = pv eşitliğini sağlayan r.
 * İkiye bölme (bisection) ile çözülür. Toplam ≤ erken kapama ise 0 döner.
 */
export function rate(n: number, pmt: number, presentValue: number): number {
  if (n <= 0 || pmt <= 0 || presentValue <= 0) return 0;
  if (pmt * n <= presentValue) return 0;
  let lo = 1e-10;
  let hi = 1;
  // pv(r) r arttıkça azalır. Üst sınır yetmezse genişlet.
  while (pv(hi, n, pmt) > presentValue && hi < 1e6) hi *= 2;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (pv(mid, n, pmt) > presentValue) lo = mid;
    else hi = mid;
    if (hi - lo < 1e-12) break;
  }
  return (lo + hi) / 2;
}

// ───────────────────────── Tarih yardımcıları ─────────────────────────

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Ayın `day`. günü; ay daha kısaysa son günü (31 → 30 Nisan). */
export function clampDay(year: number, month: number, day: number): Date {
  const last = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(Math.max(1, day), last));
}

/** Bugünden itibaren (bugün dahil) ilk ödeme günü. */
export function nextPaymentDate(today: Date, day: number): Date {
  const t = startOfDay(today);
  const c = clampDay(t.getFullYear(), t.getMonth(), day);
  if (c.getTime() >= t.getTime()) return c;
  return clampDay(t.getFullYear(), t.getMonth() + 1, day);
}

/** Tarihe k ay ekler, ödeme gününü korur. */
export function addMonths(d: Date, k: number, day = d.getDate()): Date {
  return clampDay(d.getFullYear(), d.getMonth() + k, day);
}

/** Son ödeme tarihi = sonraki ödeme + (n − 1) ay. */
export function lastPaymentDate(next: Date, n: number, day = next.getDate()): Date {
  return addMonths(next, Math.max(0, n - 1), day);
}

/** İki tarih arasındaki takvim ayı farkı. */
export function monthDiff(from: Date, to: Date): number {
  return (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
}

export function daysBetween(from: Date, to: Date): number {
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / 86400000);
}

export function parseISODate(s: string | undefined): Date | null {
  if (!s) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  return new Date(+m[1], +m[2] - 1, +m[3]);
}

// ───────────────────────── Türe özel kurallar ─────────────────────────

export const INSTALLMENT_TYPES: DebtType[] = ['ihtiyac', 'konut', 'tasit', 'yapilandirma', 'taksitli'];

export function isInstallmentLoan(t: DebtType): boolean {
  return INSTALLMENT_TYPES.includes(t);
}

/** Kalan toplam: taksit × kalan ay; "kalan taksit toplamı" girildiyse o kullanılır. */
export function totalRemaining(installment: number, n: number, remainingTotal?: number): number {
  if (remainingTotal && remainingTotal > 0) return remainingTotal;
  return installment * n;
}

/** Konut kredisi erken ödeme ücreti: sabit faizde 36 aydan fazla kaldıysa %2, değilse %1; değişkende 0. */
export function mortgageFee(type: DebtType, rateKind: Debt['rateKind'], n: number, payoff: number): number {
  if (type !== 'konut') return 0;
  if (rateKind === 'degisken') return 0;
  return payoff * (n > 36 ? 0.02 : 0.01);
}

/** KMH aylık maliyeti: girilen faiz, yoksa bakiye × KMH faizi × (1 + vergi). */
export function kmhMonthlyCost(balance: number, entered: number | undefined, s: Settings): number {
  if (entered !== undefined && entered !== null && entered > 0) return entered;
  return balance * s.kmhRate * (1 + s.tax);
}

/** KMH'yi bugün kapatmanın gerçek kazancı. */
export function kmhRealSaving(balance: number, cost: number, alt: number, horizon: number): number {
  return pv(alt, horizon, cost) + balance / Math.pow(1 + alt, horizon) - balance;
}

export interface CardSim {
  months: number;
  totalPaid: number;
  payments: number[];
  /** Ödemelerin alternatif getiriyle bugünkü değeri */
  pvPaid: number;
  neverEnds: boolean;
}

/**
 * Kredi kartı: her ay asgari ödeme yapılır, kalan bakiyeye kart faizi × (1 + vergi) işler.
 * Asgari ödeme faizi karşılamıyorsa borç bitmez (neverEnds).
 */
export function simulateCard(balance: number, minPayment: number, monthlyRate: number, alt = 0, cap = 600): CardSim {
  const payments: number[] = [];
  let b = balance;
  let total = 0;
  let pvPaid = 0;
  if (balance <= 0) return { months: 0, totalPaid: 0, payments, pvPaid: 0, neverEnds: false };
  // Ödemeden sonra kalan bakiye faizle büyüyorsa (M·(1+r) ≤ B·r) borç hiç küçülmez
  if (minPayment <= 0 || minPayment * (1 + monthlyRate) <= balance * monthlyRate) {
    return { months: Infinity, totalPaid: Infinity, payments, pvPaid: Infinity, neverEnds: true };
  }
  while (b > 0.005 && payments.length < cap) {
    const pay = Math.min(minPayment, b);
    b -= pay;
    b *= 1 + monthlyRate;
    payments.push(pay);
    total += pay;
    pvPaid += pay / Math.pow(1 + alt, payments.length);
  }
  const neverEnds = b > 0.005;
  return { months: neverEnds ? Infinity : payments.length, totalPaid: total, payments, pvPaid, neverEnds };
}

// ───────────────────────── Karar etiketi ─────────────────────────

export type Decision = 'hemen' | 'nakit' | 'basabas' | 'takvim' | 'tek';

export const DECISION_LABELS: Record<Decision, string> = {
  hemen: 'Hemen kapat',
  nakit: 'Nakit olunca kapat',
  basabas: 'Başabaş',
  takvim: 'Takvimde öde',
  tek: 'Tek ödeme',
};

/** ±0,5 puan bandı */
export const BAND = 0.005;

export function decide(type: DebtType, monthlyRate: number, alt: number): Decision {
  if (type === 'kmh' || type === 'kart') return 'hemen';
  if (type === 'tek') return 'tek';
  if (type === 'sahsi' || monthlyRate <= 1e-9) return 'takvim';
  if (monthlyRate > alt + BAND) return 'nakit';
  if (monthlyRate >= alt - BAND) return 'basabas';
  return 'takvim';
}

// ───────────────────────── Borç analizi ─────────────────────────

export interface Analysis {
  debt: Debt;
  /** Şu anki aylık çıkış: taksit / KMH faizi / kart asgari ödemesi (tek ödemede 0) */
  monthly: number;
  /** Kalan ödeme sayısı (KMH'de ve bitmeyen kartta null) */
  n: number | null;
  totalRemaining: number;
  /** Bankanın erken kapama tutarı ya da bakiye */
  payoff: number;
  fee: number;
  /** Bugün kapatmanın maliyeti = erken kapama + ücret */
  payoffCost: number;
  nominalSaving: number;
  realSaving: number;
  /** Aylık efektif faiz (ondalık) */
  monthlyRate: number;
  nextDate: Date;
  /** Son ödeme tarihi; KMH ve bitmeyen kartta null ("Kapatana kadar") */
  lastDate: Date | null;
  decision: Decision;
  warnings: string[];
  /** Takvim: nextDate ayından başlayarak her ayın ödemesi (KMH hariç) */
  payments: number[];
  /** nextDate'in bugünün ayına göre ay farkı */
  startMonth: number;
  /** KMH aylık faizi */
  kmhCost: number;
  openEnded: boolean;
  /** Faizsiz mi (şahsi borç, tek ödeme ya da indirimsiz taksit) */
  interestFree: boolean;
}

const RATE_WARN = 0.06;

export function analyzeDebt(d: Debt, s: Settings, today: Date): Analysis {
  const alt = s.altReturn;
  const t = startOfDay(today);
  const warnings: string[] = [];
  let nextDate = nextPaymentDate(t, d.paymentDay || 22);

  // Tek ödeme
  if (d.type === 'tek') {
    const amount = d.amount ?? d.payoff ?? 0;
    const due = parseISODate(d.dueDate) ?? nextDate;
    const m = Math.max(0, monthDiff(t, due));
    return {
      debt: d,
      monthly: 0,
      n: 1,
      totalRemaining: amount,
      payoff: amount,
      fee: 0,
      payoffCost: amount,
      nominalSaving: 0,
      realSaving: amount / Math.pow(1 + alt, m) - amount,
      monthlyRate: 0,
      nextDate: due,
      lastDate: due,
      decision: 'tek',
      warnings: due.getTime() < t.getTime() ? ['Ödeme tarihi geçmiş görünüyor'] : [],
      payments: [amount],
      startMonth: monthDiff(t, due),
      kmhCost: 0,
      openEnded: false,
      interestFree: true,
    };
  }

  // Kredili mevduat
  if (d.type === 'kmh') {
    const balance = d.balance ?? 0;
    const cost = kmhMonthlyCost(balance, d.monthlyInterest, s);
    const cap = balance * s.kmhRate * (1 + s.tax);
    if (d.monthlyInterest && d.monthlyInterest > cap + 0.5) {
      warnings.push('Yasal tavanın üstünde, ekstreyi kontrol edin');
    }
    const r = balance > 0 ? cost / balance : 0;
    return {
      debt: d,
      monthly: cost,
      n: null,
      totalRemaining: balance + cost * s.horizon,
      payoff: balance,
      fee: 0,
      payoffCost: balance,
      nominalSaving: cost * s.horizon,
      realSaving: kmhRealSaving(balance, cost, alt, s.horizon),
      monthlyRate: r,
      nextDate,
      lastDate: null,
      decision: 'hemen',
      warnings,
      payments: [],
      startMonth: monthDiff(t, nextDate),
      kmhCost: cost,
      openEnded: true,
      interestFree: false,
    };
  }

  // Kredi kartı
  if (d.type === 'kart') {
    const balance = d.balance ?? 0;
    const minPay = d.minPayment ?? 0;
    const r = s.cardRate * (1 + s.tax);
    const sim = simulateCard(balance, minPay, r, alt);
    let payments = sim.payments;
    let total = sim.totalPaid;
    let pvPaid = sim.pvPaid;
    if (sim.neverEnds) {
      warnings.push('Asgari ödeme faizi karşılamıyor, borç hiç bitmez. Daha fazla ödeyin.');
      payments = Array(s.horizon).fill(minPay);
      total = minPay * s.horizon + balance;
      pvPaid = pv(alt, s.horizon, minPay) + balance / Math.pow(1 + alt, s.horizon);
    }
    return {
      debt: d,
      monthly: Math.min(minPay, balance),
      n: sim.neverEnds ? null : sim.months,
      totalRemaining: total,
      payoff: balance,
      fee: 0,
      payoffCost: balance,
      nominalSaving: total - balance,
      realSaving: pvPaid - balance,
      monthlyRate: r,
      nextDate,
      lastDate: sim.neverEnds ? null : lastPaymentDate(nextDate, sim.months, d.paymentDay),
      decision: 'hemen',
      warnings,
      payments,
      startMonth: monthDiff(t, nextDate),
      kmhCost: 0,
      openEnded: sim.neverEnds,
      interestFree: false,
    };
  }

  // Taksitli borçlar (krediler, yapılandırma, taksitli alışveriş, şahsi borç)
  const inst = d.installment ?? 0;
  let n = d.remaining ?? 0;
  const rt = d.type === 'yapilandirma' ? d.remainingTotal : undefined;
  if (rt && rt > 0 && !(n > 0) && inst > 0) n = Math.ceil(rt / inst - 1e-9);
  const total = totalRemaining(inst, n, rt);
  // Faiz hesabında ortalama taksit (kalan toplam / n)
  const avgInst = n > 0 ? total / n : 0;
  const lastInst = rt && rt > 0 && n > 0 ? total - inst * (n - 1) : inst;

  let payoff: number;
  if (d.type === 'sahsi') {
    payoff = total;
  } else if (d.payoff && d.payoff > 0) {
    payoff = d.payoff;
  } else {
    payoff = total;
    if (d.type !== 'taksitli' && total > 0) {
      warnings.push('Erken kapama tutarı girilmedi, faiz hesaplanamadı');
    }
  }
  const fee = mortgageFee(d.type, d.rateKind, n, payoff);
  const payoffCost = payoff + fee;
  const r = d.type === 'sahsi' ? 0 : rate(n, avgInst, payoffCost);

  if (d.payoff && d.payoff > total + 0.5) {
    warnings.push('Erken kapama tutarı kalan toplamdan büyük, tutarları kontrol edin');
  }
  if (isInstallmentLoan(d.type) && r > RATE_WARN) {
    warnings.push('Kalan taksit sayısı veya erken kapama tutarı hatalı olabilir');
  }

  const payments: number[] = [];
  for (let i = 0; i < n; i++) payments.push(i === n - 1 ? lastInst : inst);

  return {
    debt: d,
    monthly: n > 0 ? inst : 0,
    n,
    totalRemaining: total,
    payoff,
    fee,
    payoffCost,
    nominalSaving: total - payoffCost,
    realSaving: pv(alt, n, avgInst) - payoffCost,
    monthlyRate: r,
    nextDate,
    lastDate: n > 0 ? lastPaymentDate(nextDate, n, d.paymentDay) : null,
    decision: decide(d.type, r, alt),
    warnings,
    payments,
    startMonth: monthDiff(t, nextDate),
    kmhCost: 0,
    openEnded: false,
    interestFree: d.type === 'sahsi' || r <= 1e-9,
  };
}

export function analyzeAll(debts: Debt[], s: Settings, today: Date): Analysis[] {
  return debts.map((d) => analyzeDebt(d, s, today));
}

// ───────────────────────── Özetler ─────────────────────────

export interface Summary {
  payoffAll: number;
  totalRemaining: number;
  realSaving: number;
  /** Kapatmaya değer (gerçek kazancı pozitif) borçların toplam gerçek kazancı */
  realSavingPositive: number;
  monthly: number;
  nextPayment: { date: Date; amount: number; days: number; names: string[] } | null;
  debtFreeDate: Date | null;
  hasOpenEnded: boolean;
  /** Kalan toplamın enflasyondan arındırılmış bugünkü değeri */
  inflationAdjusted: number;
}

export function monthlyInflation(annual: number): number {
  return Math.pow(1 + annual, 1 / 12) - 1;
}

export function summarize(list: Analysis[], s: Settings, today: Date): Summary {
  const t = startOfDay(today);
  let payoffAll = 0;
  let totalRem = 0;
  let real = 0;
  let realPos = 0;
  let monthly = 0;
  let debtFree: Date | null = null;
  let hasOpen = false;
  let infl = 0;
  const mi = monthlyInflation(s.inflation);
  for (const a of list) {
    payoffAll += a.payoffCost;
    totalRem += a.totalRemaining;
    real += a.realSaving;
    if (a.realSaving > 0) realPos += a.realSaving;
    if (a.debt.type !== 'tek') monthly += a.monthly;
    if (a.openEnded) hasOpen = true;
    if (a.lastDate && (!debtFree || a.lastDate > debtFree)) debtFree = a.lastDate;
    if (a.debt.type === 'kmh') {
      infl += a.payoff;
    } else {
      a.payments.forEach((p, i) => {
        infl += p / Math.pow(1 + mi, Math.max(0, a.startMonth) + i + 1);
      });
    }
  }
  // Sonraki ödeme
  let nextPayment: Summary['nextPayment'] = null;
  const upcoming = list
    .filter((a) => a.nextDate.getTime() >= t.getTime() && (a.monthly > 0 || a.debt.type === 'tek'))
    .sort((x, y) => x.nextDate.getTime() - y.nextDate.getTime());
  if (upcoming.length) {
    const d0 = upcoming[0].nextDate;
    const same = upcoming.filter((a) => a.nextDate.getTime() === d0.getTime());
    nextPayment = {
      date: d0,
      amount: same.reduce((sum, a) => sum + (a.debt.type === 'tek' ? a.payoffCost : a.monthly), 0),
      days: daysBetween(t, d0),
      names: same.map((a) => a.debt.name),
    };
  }
  return {
    payoffAll,
    totalRemaining: totalRem,
    realSaving: real,
    realSavingPositive: realPos,
    monthly,
    nextPayment,
    debtFreeDate: debtFree,
    hasOpenEnded: hasOpen,
    inflationAdjusted: infl,
  };
}

// ───────────────────────── Aylık ödeme planı ─────────────────────────

export interface ScheduleRow {
  /** Planın ilk ayından itibaren sıra (0 = ilk ödeme ayı) */
  index: number;
  date: Date;
  konut: number;
  diger: number;
  kmh: number;
  total: number;
  /** Bu ay son taksiti ödenen borçlar */
  ends: string[];
  /** Önceki aya göre azalma (yoksa 0) */
  drop: number;
}

export function buildSchedule(list: Analysis[], s: Settings, today: Date, maxMonths = 480): ScheduleRow[] {
  const t = startOfDay(today);
  const active = list.filter((a) => (a.debt.type === 'kmh' ? a.kmhCost > 0 : a.payments.length > 0));
  if (!active.length) return [];
  // Plan, ilk ödemenin olduğu aydan başlar (geçmiş aylar gösterilmez)
  const base = Math.max(0, Math.min(...active.map((a) => a.startMonth)));
  let end = 0;
  for (const a of active) {
    if (a.debt.type === 'kmh') end = Math.max(end, Math.max(a.startMonth, base) + s.horizon);
    else end = Math.max(end, a.startMonth + a.payments.length);
  }
  const months = Math.min(Math.max(end - base, 0), maxMonths);
  const rows: ScheduleRow[] = [];
  for (let k = 0; k < months; k++) {
    rows.push({
      index: k,
      date: new Date(t.getFullYear(), t.getMonth() + base + k, 1),
      konut: 0,
      diger: 0,
      kmh: 0,
      total: 0,
      ends: [],
      drop: 0,
    });
  }
  for (const a of active) {
    if (a.debt.type === 'kmh') {
      for (let k = Math.max(0, a.startMonth - base); k < months; k++) rows[k].kmh += a.kmhCost;
      continue;
    }
    a.payments.forEach((p, i) => {
      const k = a.startMonth - base + i;
      if (k < 0 || k >= months) return;
      if (a.debt.type === 'konut') rows[k].konut += p;
      else rows[k].diger += p;
      if (i === a.payments.length - 1 && !a.openEnded) rows[k].ends.push(a.debt.name);
    });
  }
  rows.forEach((r, i) => {
    r.total = r.konut + r.diger + r.kmh;
    if (i > 0) {
      const prev = rows[i - 1].total;
      r.drop = prev - r.total > 0.5 ? prev - r.total : 0;
    }
  });
  return rows;
}

// ───────────────────────── Elimde para var ─────────────────────────

export interface LumpItem {
  analysis: Analysis;
  paid: number;
  full: boolean;
  /** Aylık ödemedeki azalma */
  relief: number;
  realSaving: number;
  /** Kısmi kart ödemesinde kaç ay erken biter */
  monthsEarlier?: number;
}

export interface LumpResult {
  items: LumpItem[];
  leftover: number;
  currentMonthly: number;
  newMonthly: number;
  relief: number;
  realSaving: number;
  /** Paranın yetmediği için atlanan borçlar */
  skipped: Analysis[];
}

/** Elimdeki parayı borçlara dağıtırken öncelik dışı tutulanlar: konut ve faizsiz borçlar. */
export function isLowPriority(a: Analysis): boolean {
  return a.debt.type === 'konut' || a.interestFree;
}

export function allocateLump(list: Analysis[], cash: number, s: Settings): LumpResult {
  const alt = s.altReturn;
  const active = list.filter((a) => a.payoffCost > 0.5);
  const byRate = (x: Analysis, y: Analysis) => y.monthlyRate - x.monthlyRate;
  const first = active.filter((a) => !isLowPriority(a)).sort(byRate);
  const second = active.filter((a) => isLowPriority(a)).sort(byRate);
  const items: LumpItem[] = [];
  const skipped: Analysis[] = [];
  let left = Math.max(0, cash);

  const run = (group: Analysis[]) => {
    let allClosed = true;
    for (const a of group) {
      if (left <= 0.5) {
        allClosed = false;
        continue;
      }
      if (left >= a.payoffCost - 0.5) {
        left -= a.payoffCost;
        items.push({
          analysis: a,
          paid: a.payoffCost,
          full: true,
          relief: a.debt.type === 'tek' ? 0 : a.monthly,
          realSaving: a.realSaving,
        });
        continue;
      }
      allClosed = false;
      if (a.debt.type === 'kmh') {
        const x = left;
        const r = a.monthlyRate;
        items.push({
          analysis: a,
          paid: x,
          full: false,
          relief: x * r,
          realSaving: kmhRealSaving(x, x * r, alt, s.horizon),
        });
        left = 0;
      } else if (a.debt.type === 'kart' && !a.openEnded) {
        const x = left;
        const before = simulateCard(a.payoff, a.debt.minPayment ?? 0, a.monthlyRate, alt);
        const after = simulateCard(a.payoff - x, a.debt.minPayment ?? 0, a.monthlyRate, alt);
        items.push({
          analysis: a,
          paid: x,
          full: false,
          relief: 0,
          realSaving: before.pvPaid - after.pvPaid - x,
          monthsEarlier: before.months - after.months,
        });
        left = 0;
      } else {
        skipped.push(a);
      }
    }
    return allClosed;
  };

  const firstDone = run(first);
  if (firstDone) run(second);

  const currentMonthly = list.filter((a) => a.debt.type !== 'tek').reduce((sum, a) => sum + a.monthly, 0);
  const relief = items.reduce((sum, i) => sum + i.relief, 0);
  return {
    items,
    leftover: left,
    currentMonthly,
    newMonthly: currentMonthly - relief,
    relief,
    realSaving: items.reduce((sum, i) => sum + i.realSaving, 0),
    skipped,
  };
}
