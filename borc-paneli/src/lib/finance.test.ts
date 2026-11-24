import { describe, expect, it } from 'vitest';
import {
  addMonths,
  allocateLump,
  analyzeDebt,
  buildSchedule,
  decide,
  kmhMonthlyCost,
  kmhRealSaving,
  lastPaymentDate,
  mortgageFee,
  nextPaymentDate,
  pv,
  rate,
  simulateCard,
  summarize,
  totalRemaining,
} from './finance';
import { date, parseNum, pct, tl, monthYear } from './format';
import { DEFAULT_SETTINGS as S, type Debt } from './types';

const TODAY = new Date(2026, 10, 24); // 24.11.2026

const debt = (p: Partial<Debt>): Debt => ({
  id: 'x',
  name: 'Test',
  institution: 'Banka',
  type: 'ihtiyac',
  paymentDay: 22,
  ...p,
});

describe('Zorunlu değerler', () => {
  it('RATE(60, 9815, 205000) ≈ %4,43', () => {
    expect(rate(60, 9815, 205000) * 100).toBeCloseTo(4.43, 2);
  });
  it('RATE(84, 82000, 2907000) ≈ %2,45', () => {
    expect(rate(84, 82000, 2907000) * 100).toBeCloseTo(2.45, 2);
  });
  it('PV(%2,4, 60, 9815) − 205000 ≈ 105.403', () => {
    expect(pv(0.024, 60, 9815) - 205000).toBeCloseTo(105403, -1);
  });
  it('PV(%2,4, 3, 30000) − 90000 ≈ −4.153', () => {
    expect(pv(0.024, 3, 30000) - 90000).toBeCloseTo(-4153, -1);
  });
});

describe('Temel formüller', () => {
  it('RATE: toplam ≤ erken kapama ise 0', () => {
    expect(rate(10, 1000, 10000)).toBe(0);
    expect(rate(10, 1000, 12000)).toBe(0);
  });
  it('RATE ile PV birbirinin tersi', () => {
    const r = rate(36, 5000, 140000);
    expect(pv(r, 36, 5000)).toBeCloseTo(140000, 2);
  });
  it('PV faiz 0 iken düz toplam', () => {
    expect(pv(0, 12, 100)).toBe(1200);
  });
  it('Kalan toplam: taksit × ay, girilen toplam öncelikli', () => {
    expect(totalRemaining(1000, 12)).toBe(12000);
    expect(totalRemaining(1000, 12, 11500)).toBe(11500);
  });
});

describe('Konut kredisi erken ödeme ücreti', () => {
  it('sabit, 36 aydan fazla → %2', () => expect(mortgageFee('konut', 'sabit', 37, 100000)).toBe(2000));
  it('sabit, 36 ay ve altı → %1', () => expect(mortgageFee('konut', 'sabit', 36, 100000)).toBe(1000));
  it('değişken → 0', () => expect(mortgageFee('konut', 'degisken', 84, 100000)).toBe(0));
  it('diğer krediler → 0', () => expect(mortgageFee('ihtiyac', 'sabit', 84, 100000)).toBe(0));
});

describe('Tarihler', () => {
  it('sonraki ödeme: gün geçmediyse bu ay', () => {
    expect(date(nextPaymentDate(new Date(2026, 10, 20), 22))).toBe('22.11.2026');
  });
  it('sonraki ödeme: gün geçtiyse gelecek ay', () => {
    expect(date(nextPaymentDate(TODAY, 22))).toBe('22.12.2026');
  });
  it('kısa ayda son güne yuvarlanır', () => {
    expect(date(nextPaymentDate(new Date(2027, 1, 1), 31))).toBe('28.02.2027');
    expect(date(addMonths(new Date(2027, 0, 31), 1, 31))).toBe('28.02.2027');
  });
  it('son ödeme = sonraki + (n − 1) ay', () => {
    expect(date(lastPaymentDate(new Date(2026, 11, 22), 60))).toBe('22.11.2031');
    expect(date(lastPaymentDate(new Date(2026, 11, 22), 1))).toBe('22.12.2026');
  });
});

describe('KMH', () => {
  it('faiz girilmediyse bakiye × oran × (1 + vergi)', () => {
    expect(kmhMonthlyCost(100000, undefined, S)).toBeCloseTo(5525, 6);
  });
  it('girilen faiz kullanılır', () => {
    expect(kmhMonthlyCost(100000, 4000, S)).toBe(4000);
  });
  it('analiz: kapatana kadar, efektif oran, gerçek kazanç', () => {
    const a = analyzeDebt(debt({ type: 'kmh', balance: 100000 }), S, TODAY);
    expect(a.lastDate).toBeNull();
    expect(a.openEnded).toBe(true);
    expect(a.monthlyRate).toBeCloseTo(0.05525, 8);
    expect(a.realSaving).toBeCloseTo(kmhRealSaving(100000, 5525, 0.024, 12), 6);
    expect(a.realSaving).toBeGreaterThan(0);
    expect(a.decision).toBe('hemen');
  });
  it('yasal tavanın üstündeki faiz uyarı verir', () => {
    const a = analyzeDebt(debt({ type: 'kmh', balance: 100000, monthlyInterest: 7000 }), S, TODAY);
    expect(a.warnings).toContain('Yasal tavanın üstünde, ekstreyi kontrol edin');
  });
});

describe('Kredi kartı', () => {
  it('asgari ödemeyle biter, toplam ödeme > bakiye', () => {
    const sim = simulateCard(10000, 2000, 0.0375 * 1.3);
    expect(sim.neverEnds).toBe(false);
    expect(sim.months).toBeGreaterThan(5);
    expect(sim.totalPaid).toBeGreaterThan(10000);
    expect(sim.payments.reduce((a, b) => a + b, 0)).toBeCloseTo(sim.totalPaid, 6);
  });
  it('faiz 0 iken bakiye / asgari', () => {
    const sim = simulateCard(10000, 2500, 0);
    expect(sim.months).toBe(4);
    expect(sim.totalPaid).toBe(10000);
  });
  it('asgari faizi karşılamıyorsa bitmez', () => {
    expect(simulateCard(100000, 1000, 0.05).neverEnds).toBe(true);
  });
});

describe('Karar etiketi', () => {
  it('KMH ve kart: Hemen kapat', () => {
    expect(decide('kmh', 0, 0.024)).toBe('hemen');
    expect(decide('kart', 0, 0.024)).toBe('hemen');
  });
  it('faiz > alternatif + 0,5 puan: Nakit olunca kapat', () => expect(decide('ihtiyac', 0.0443, 0.024)).toBe('nakit'));
  it('±0,5 puan: Başabaş', () => {
    expect(decide('konut', 0.0245, 0.024)).toBe('basabas');
    expect(decide('konut', 0.0195, 0.024)).toBe('basabas');
  });
  it('faizsiz: Takvimde öde', () => expect(decide('sahsi', 0, 0.024)).toBe('takvim'));
  it('tek ödeme', () => expect(decide('tek', 0, 0.024)).toBe('tek'));
});

describe('Borç analizi', () => {
  it('ihtiyaç kredisi örneği', () => {
    const a = analyzeDebt(debt({ installment: 9815, remaining: 60, payoff: 205000 }), S, TODAY);
    expect(a.totalRemaining).toBe(588900);
    expect(a.nominalSaving).toBe(383900);
    expect(a.realSaving).toBeCloseTo(105403, -1);
    expect(a.monthlyRate * 100).toBeCloseTo(4.43, 2);
    expect(a.decision).toBe('nakit');
    expect(date(a.lastDate)).toBe('22.11.2031');
    expect(a.warnings).toHaveLength(0);
  });
  it('şahsi borç: gerçek kazanç negatif', () => {
    const a = analyzeDebt(debt({ type: 'sahsi', installment: 30000, remaining: 3 }), S, TODAY);
    expect(a.realSaving).toBeCloseTo(-4153, -1);
    expect(a.decision).toBe('takvim');
  });
  it('konut: sabit faizde ücret eklenir', () => {
    const a = analyzeDebt(
      debt({ type: 'konut', rateKind: 'sabit', installment: 82000, remaining: 84, payoff: 2907000 }),
      S,
      TODAY,
    );
    expect(a.fee).toBeCloseTo(58140, 6);
    expect(a.payoffCost).toBeCloseTo(2965140, 6);
  });
  it('yapılandırma: kalan taksit toplamı kullanılır', () => {
    const a = analyzeDebt(debt({ type: 'yapilandirma', installment: 5000, remainingTotal: 48000, payoff: 40000 }), S, TODAY);
    expect(a.n).toBe(10);
    expect(a.totalRemaining).toBe(48000);
    expect(a.payments.reduce((x, y) => x + y, 0)).toBeCloseTo(48000, 6);
  });
  it('aylık faiz %6 üstü: veri uyarısı', () => {
    const a = analyzeDebt(debt({ installment: 10000, remaining: 60, payoff: 100000 }), S, TODAY);
    expect(a.warnings).toContain('Kalan taksit sayısı veya erken kapama tutarı hatalı olabilir');
  });
  it('erken kapama > kalan toplam: veri uyarısı', () => {
    const a = analyzeDebt(debt({ installment: 1000, remaining: 10, payoff: 12000 }), S, TODAY);
    expect(a.warnings.some((w) => w.startsWith('Erken kapama tutarı kalan toplamdan büyük'))).toBe(true);
  });
});

describe('Ödeme planı', () => {
  it('aylık toplamlar ve biten borçlar', () => {
    const list = [
      analyzeDebt(debt({ id: 'a', name: 'A', installment: 1000, remaining: 2, payoff: 1900 }), S, TODAY),
      analyzeDebt(debt({ id: 'b', name: 'B', type: 'konut', rateKind: 'degisken', installment: 5000, remaining: 4, payoff: 19000 }), S, TODAY),
      analyzeDebt(debt({ id: 'c', name: 'C', type: 'kmh', balance: 10000, monthlyInterest: 500 }), S, TODAY),
    ];
    const rows = buildSchedule(list, S, TODAY);
    expect(rows.length).toBe(12); // Aralık 2026'dan başlar, KMH 12 ay
    expect(monthYear(rows[0].date)).toBe('Aralık 2026');
    expect(rows[0].diger).toBe(1000);
    expect(rows[0].konut).toBe(5000);
    expect(rows[0].kmh).toBe(500);
    expect(rows[1].ends).toEqual(['A']);
    expect(rows[2].drop).toBe(1000);
    expect(rows[3].ends).toEqual(['B']);
    expect(monthYear(rows[3].date)).toBe('Mart 2027');
    expect(rows[4].drop).toBe(5000);
  });
});

describe('Elimde para var', () => {
  const list = [
    analyzeDebt(debt({ id: 'k', name: 'KMH', type: 'kmh', balance: 50000 }), S, TODAY),
    analyzeDebt(debt({ id: 'i', name: 'İhtiyaç', installment: 9815, remaining: 60, payoff: 205000 }), S, TODAY),
    analyzeDebt(debt({ id: 'e', name: 'Ev', type: 'konut', rateKind: 'degisken', installment: 82000, remaining: 84, payoff: 2907000 }), S, TODAY),
    analyzeDebt(debt({ id: 's', name: 'Şahsi', type: 'sahsi', installment: 30000, remaining: 3 }), S, TODAY),
  ];
  it('en yüksek faizden başlar, konut ve faizsize dokunmaz', () => {
    const r = allocateLump(list, 300000, S);
    expect(r.items.map((i) => i.analysis.debt.name)).toEqual(['KMH', 'İhtiyaç']);
    expect(r.leftover).toBeCloseTo(45000, 6);
    expect(r.relief).toBeCloseTo(50000 * 0.0425 * 1.3 + 9815, 6);
    expect(r.newMonthly).toBeCloseTo(r.currentMonthly - r.relief, 6);
  });
  it('para yetmezse KMH kısmen kapanır', () => {
    const r = allocateLump(list, 20000, S);
    expect(r.items).toHaveLength(1);
    expect(r.items[0].full).toBe(false);
    expect(r.leftover).toBe(0);
  });
  it('her şey kapanınca konut ve faizsize geçer', () => {
    const r = allocateLump(list, 5000000, S);
    expect(r.items.map((i) => i.analysis.debt.name)).toEqual(['KMH', 'İhtiyaç', 'Ev', 'Şahsi']);
  });
});

describe('Özet', () => {
  it('sonraki ödeme ve borçsuz tarih', () => {
    const list = [
      analyzeDebt(debt({ installment: 1000, remaining: 2, payoff: 1900 }), S, TODAY),
      analyzeDebt(debt({ paymentDay: 1, installment: 500, remaining: 5, payoff: 2400 }), S, TODAY),
    ];
    const s = summarize(list, S, TODAY);
    expect(date(s.nextPayment!.date)).toBe('01.12.2026');
    expect(s.nextPayment!.amount).toBe(500);
    expect(s.nextPayment!.days).toBe(7);
    expect(date(s.debtFreeDate)).toBe('01.04.2027');
  });
});

describe('Biçimler', () => {
  it('para ve yüzde', () => {
    expect(tl(1234567)).toBe('1.234.567 ₺');
    expect(tl(-4153.2)).toBe('−4.153 ₺');
    expect(pct(0.0443)).toBe('%4,43');
  });
  it('sayı okuma', () => {
    expect(parseNum('1.234.567')).toBe(1234567);
    expect(parseNum('1.234,56')).toBe(1234.56);
    expect(parseNum('4,43')).toBe(4.43);
    expect(parseNum('4.43')).toBe(4.43);
    expect(parseNum('205000 ₺')).toBe(205000);
    expect(parseNum('')).toBeUndefined();
  });
});
