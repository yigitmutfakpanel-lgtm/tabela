export type DebtType =
  | 'ihtiyac'
  | 'konut'
  | 'tasit'
  | 'kmh'
  | 'kart'
  | 'yapilandirma'
  | 'taksitli'
  | 'sahsi'
  | 'tek';

export interface Debt {
  id: string;
  name: string;
  institution: string;
  type: DebtType;
  /** Aylık taksit (₺) */
  installment?: number;
  /** Kalan taksit sayısı */
  remaining?: number;
  /** Bankanın verdiği erken kapama tutarı (₺) */
  payoff?: number;
  /** Ödeme günü (1–31) */
  paymentDay: number;
  notes?: string;
  /** Konut kredisi: sabit / değişken faiz */
  rateKind?: 'sabit' | 'degisken';
  /** KMH / kredi kartı güncel bakiye */
  balance?: number;
  /** KMH: bu ay işletilen faiz (vergiler dahil). Boşsa ayarlardan hesaplanır. */
  monthlyInterest?: number;
  /** Kredi kartı asgari ödeme */
  minPayment?: number;
  /** Yapılandırma: kalan taksit toplamı */
  remainingTotal?: number;
  /** Tek ödeme: tutar */
  amount?: number;
  /** Tek ödeme: tarih (YYYY-AA-GG) */
  dueDate?: string;
}

export interface Settings {
  /** Aylık net mevduat getirisi (ondalık, 0.024 = %2,40) */
  altReturn: number;
  /** KMH yasal azami aylık faiz */
  kmhRate: number;
  /** KKDF + BSMV toplamı */
  tax: number;
  /** Kredi kartı aylık faiz */
  cardRate: number;
  /** Yıllık enflasyon */
  inflation: number;
  /** KMH analiz süresi (ay) */
  horizon: number;
}

export const DEFAULT_SETTINGS: Settings = {
  altReturn: 0.024,
  kmhRate: 0.0425,
  tax: 0.3,
  cardRate: 0.0375,
  inflation: 0.2977,
  horizon: 12,
};

export const TYPE_LABELS: Record<DebtType, string> = {
  ihtiyac: 'İhtiyaç kredisi',
  konut: 'Konut kredisi',
  tasit: 'Taşıt kredisi',
  kmh: 'Kredili mevduat (KMH)',
  kart: 'Kredi kartı',
  yapilandirma: 'Yapılandırma',
  taksitli: 'Taksitli alışveriş',
  sahsi: 'Şahsi borç (faizsiz)',
  tek: 'Tek ödeme',
};

export const TYPE_ORDER: DebtType[] = [
  'ihtiyac',
  'konut',
  'tasit',
  'kmh',
  'kart',
  'yapilandirma',
  'taksitli',
  'sahsi',
  'tek',
];
