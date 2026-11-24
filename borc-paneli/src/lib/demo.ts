import type { Debt } from './types';
import { newId } from './store';

/** "Örnek verileri yükle": her ana türden bir borç. */
export function demoDebts(): Debt[] {
  return [
    {
      id: newId(),
      name: 'İhtiyaç kredisi',
      institution: 'Örnek Bank',
      type: 'ihtiyac',
      installment: 9815,
      remaining: 60,
      payoff: 205000,
      paymentDay: 22,
      notes: 'Örnek veri',
    },
    {
      id: newId(),
      name: 'Ev kredisi',
      institution: 'Örnek Katılım',
      type: 'konut',
      rateKind: 'sabit',
      installment: 82000,
      remaining: 84,
      payoff: 2907000,
      paymentDay: 5,
      notes: 'Örnek veri',
    },
    {
      id: newId(),
      name: 'Ek hesap',
      institution: 'Örnek Bank',
      type: 'kmh',
      balance: 85000,
      paymentDay: 15,
      notes: 'Örnek veri. Faiz boş bırakıldı, ayarlardaki orandan hesaplanıyor.',
    },
    {
      id: newId(),
      name: 'Kredi kartı',
      institution: 'Örnek Finans',
      type: 'kart',
      balance: 60000,
      minPayment: 12000,
      paymentDay: 28,
      notes: 'Örnek veri',
    },
  ];
}
