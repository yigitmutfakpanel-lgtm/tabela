import { useState } from 'react';
import { Button, Confirm, Field, Icon, NumberInput, Sheet, TextArea, TextInput } from '../components/ui';
import { HELP } from '../lib/glossary';
import { newId } from '../lib/store';
import { TYPE_LABELS, TYPE_ORDER, type Debt, type DebtType } from '../lib/types';

const TYPE_HINT: Record<DebtType, string> = {
  ihtiyac: 'Eşit taksitli banka kredisi',
  konut: 'Ev kredisi',
  tasit: 'Araba kredisi',
  kmh: 'Ek hesap / esnek hesap',
  kart: 'Kart borcu',
  yapilandirma: 'Yeniden taksitlendirilmiş borç',
  taksitli: 'Kartla taksitli alışveriş',
  sahsi: 'Tanıdığa borç, faizsiz',
  tek: 'Tek seferde ödenecek',
};

type Errors = Partial<Record<string, string>>;

function validate(d: Debt, useTotal: boolean): Errors {
  const e: Errors = {};
  const pos = (v: number | undefined) => v !== undefined && v > 0;
  if (!d.name.trim()) e.name = 'Borca bir ad verin (örneğin "Ev kredisi").';
  if (d.type !== 'tek' && (!d.paymentDay || d.paymentDay < 1 || d.paymentDay > 31)) e.paymentDay = 'Ödeme günü 1 ile 31 arasında olmalı.';
  switch (d.type) {
    case 'kmh':
      if (!pos(d.balance)) e.balance = 'Güncel borç bakiyesini yazın.';
      break;
    case 'kart':
      if (!pos(d.balance)) e.balance = 'Kart borcunu yazın.';
      if (!pos(d.minPayment)) e.minPayment = 'Asgari ödeme tutarını yazın.';
      break;
    case 'tek':
      if (!pos(d.amount)) e.amount = 'Ödenecek tutarı yazın.';
      if (!d.dueDate) e.dueDate = 'Ödeme tarihini seçin.';
      break;
    default:
      if (!pos(d.installment)) e.installment = 'Aylık taksit tutarını yazın.';
      if (d.type === 'yapilandirma' && useTotal) {
        if (!pos(d.remainingTotal)) e.remainingTotal = 'Kalan taksit toplamını yazın.';
      } else if (!pos(d.remaining) || !Number.isInteger(d.remaining)) {
        e.remaining = 'Kalan taksit sayısını tam sayı olarak yazın (örneğin 24).';
      }
  }
  return e;
}

/** Türün gerektirmediği alanları temizler. */
function clean(d: Debt, useTotal: boolean): Debt {
  const base: Debt = {
    id: d.id,
    name: d.name.trim(),
    institution: d.institution.trim(),
    type: d.type,
    paymentDay: d.paymentDay || 22,
    notes: d.notes?.trim() || undefined,
  };
  switch (d.type) {
    case 'kmh':
      return { ...base, balance: d.balance, monthlyInterest: d.monthlyInterest || undefined };
    case 'kart':
      return { ...base, balance: d.balance, minPayment: d.minPayment };
    case 'tek': {
      const day = d.dueDate ? Number(d.dueDate.slice(8, 10)) : 22;
      return { ...base, amount: d.amount, dueDate: d.dueDate, paymentDay: day };
    }
    case 'sahsi':
      return { ...base, installment: d.installment, remaining: d.remaining };
    case 'yapilandirma':
      return useTotal
        ? { ...base, installment: d.installment, remainingTotal: d.remainingTotal, remaining: d.remaining || undefined, payoff: d.payoff || undefined }
        : { ...base, installment: d.installment, remaining: d.remaining, payoff: d.payoff || undefined };
    case 'konut':
      return { ...base, installment: d.installment, remaining: d.remaining, payoff: d.payoff || undefined, rateKind: d.rateKind ?? 'sabit' };
    default:
      return { ...base, installment: d.installment, remaining: d.remaining, payoff: d.payoff || undefined };
  }
}

export function DebtForm({ initial, onSave, onDelete, onClose }: { initial?: Debt; onSave: (d: Debt) => void; onDelete?: (id: string) => void; onClose: () => void }) {
  const [d, setD] = useState<Debt>(initial ?? { id: newId(), name: '', institution: '', type: 'ihtiyac', paymentDay: 22, rateKind: 'sabit' });
  const [useTotal, setUseTotal] = useState(!!initial?.remainingTotal);
  const [errors, setErrors] = useState<Errors>({});
  const [tried, setTried] = useState(false);
  const [askDelete, setAskDelete] = useState(false);

  const set = <K extends keyof Debt>(k: K, v: Debt[K]) => {
    const next = { ...d, [k]: v };
    setD(next);
    if (tried) setErrors(validate(next, useTotal));
  };

  const save = () => {
    setTried(true);
    const e = validate(d, useTotal);
    setErrors(e);
    if (Object.keys(e).length) {
      const first = document.querySelector('[aria-invalid="true"]') as HTMLElement | null;
      first?.focus();
      return;
    }
    onSave(clean(d, useTotal));
  };

  const t = d.type;
  const isLoan = !['kmh', 'kart', 'tek'].includes(t);
  const hasPayoff = isLoan && t !== 'sahsi';
  const total = isLoan ? (t === 'yapilandirma' && useTotal ? d.remainingTotal : (d.installment ?? 0) * (d.remaining ?? 0)) : undefined;

  return (
    <Sheet
      title={initial ? 'Borcu düzenle' : 'Borç ekle'}
      onClose={onClose}
      footer={
        <div className="flex gap-3">
          {initial && onDelete && (
            <Button variant="danger" onClick={() => setAskDelete(true)} aria-label="Borcu sil" className="px-4">
              <Icon name="trash" />
              Sil
            </Button>
          )}
          <Button onClick={save} className="flex-1">
            <Icon name="check" />
            Kaydet
          </Button>
        </div>
      }
    >
      <div className="space-y-5 pb-4">
        <fieldset>
          <legend className="mb-2 text-[15px] font-semibold text-ink">Borç türü</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {TYPE_ORDER.map((ty) => (
              <button
                key={ty}
                type="button"
                aria-pressed={t === ty}
                onClick={() => set('type', ty)}
                className={`min-h-[64px] rounded-card border px-3 py-2 text-left transition ${t === ty ? 'border-s1 bg-[#eaf2fc] ring-1 ring-s1' : 'border-line bg-white hover:bg-page'}`}
              >
                <span className="block text-[15px] font-semibold leading-tight text-ink">{TYPE_LABELS[ty]}</span>
                <span className="block text-[13px] leading-tight text-ink-3">{TYPE_HINT[ty]}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <Field label="Borcun adı" error={errors.name}>
          {(id, h) => (
            <TextInput id={id} aria-describedby={h} aria-invalid={!!errors.name || undefined} value={d.name} placeholder="Örneğin: Ev kredisi" onChange={(e) => set('name', e.target.value)} />
          )}
        </Field>
        <Field label={t === 'sahsi' ? 'Kime borçlu' : 'Banka / kurum'} optional>
          {(id) => <TextInput id={id} value={d.institution} placeholder={t === 'sahsi' ? 'Örneğin: Ahmet amca' : 'Örneğin: Ziraat Bankası'} onChange={(e) => set('institution', e.target.value)} />}
        </Field>

        {t === 'konut' && (
          <fieldset>
            <legend className="mb-2 flex items-center text-[15px] font-semibold text-ink">Faiz türü</legend>
            <div className="grid grid-cols-2 gap-2">
              {(['sabit', 'degisken'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={(d.rateKind ?? 'sabit') === k}
                  onClick={() => set('rateKind', k)}
                  className={`min-h-[52px] rounded-card border text-[16px] font-semibold ${(d.rateKind ?? 'sabit') === k ? 'border-s1 bg-[#eaf2fc] text-s1 ring-1 ring-s1' : 'border-line bg-white text-ink'}`}
                >
                  {k === 'sabit' ? 'Sabit faiz' : 'Değişken faiz'}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[14px] text-ink-3">{HELP.erkenOdemeUcreti}</p>
          </fieldset>
        )}

        {isLoan && (
          <Field label="Aylık taksit" error={errors.installment}>
            {(id, h) => <NumberInput id={id} describedBy={h} invalid={!!errors.installment} value={d.installment} onChange={(v) => set('installment', v)} placeholder="0" />}
          </Field>
        )}

        {t === 'yapilandirma' && (
          <div className="flex flex-wrap items-center gap-1 text-[15px]">
            <label className="flex min-h-[44px] items-center gap-3 font-medium text-ink">
              <input type="checkbox" className="h-6 w-6 accent-s1" checked={useTotal} onChange={(e) => setUseTotal(e.target.checked)} />
              Taksit sayısı yerine "kalan taksit toplamı" gireceğim
            </label>
          </div>
        )}

        {isLoan && !(t === 'yapilandirma' && useTotal) && (
          <Field label="Kalan taksit sayısı" error={errors.remaining} help="Kaç taksit daha ödenecek? Bu ayınki ödenmediyse onu da sayın.">
            {(id, h) => <NumberInput id={id} describedBy={h} invalid={!!errors.remaining} value={d.remaining} onChange={(v) => set('remaining', v)} suffix="ay" decimals={0} placeholder="0" />}
          </Field>
        )}
        {t === 'yapilandirma' && useTotal && (
          <Field label="Kalan taksit toplamı" info={HELP.kalanTaksitToplami} error={errors.remainingTotal}>
            {(id, h) => <NumberInput id={id} describedBy={h} invalid={!!errors.remainingTotal} value={d.remainingTotal} onChange={(v) => set('remainingTotal', v)} />}
          </Field>
        )}

        {hasPayoff && (
          <Field
            label="Erken kapama tutarı"
            info={HELP.erkenKapama}
            optional={t === 'taksitli'}
            help={
              <>
                {HELP.erkenKapamaYer}
                {t === 'taksitli' && ' Boş bırakırsanız kalan toplam kadar sayılır (faizsiz).'}
              </>
            }
          >
            {(id, h) => <NumberInput id={id} describedBy={h} value={d.payoff} onChange={(v) => set('payoff', v)} placeholder="0" />}
          </Field>
        )}

        {(t === 'kmh' || t === 'kart') && (
          <Field label={t === 'kmh' ? 'Güncel borç bakiyesi' : 'Kart borcu (dönem borcu)'} error={errors.balance} info={t === 'kmh' ? HELP.kmh : undefined}>
            {(id, h) => <NumberInput id={id} describedBy={h} invalid={!!errors.balance} value={d.balance} onChange={(v) => set('balance', v)} placeholder="0" />}
          </Field>
        )}
        {t === 'kmh' && (
          <Field label="Bu ay işletilen faiz" optional info={HELP.kmhFaiz} help="Ekstrede 'faiz', 'KKDF', 'BSMV' satırlarının toplamı. Boşsa ayarlardaki orandan hesaplanır.">
            {(id, h) => <NumberInput id={id} describedBy={h} value={d.monthlyInterest} onChange={(v) => set('monthlyInterest', v)} placeholder="Boş bırakabilirsiniz" />}
          </Field>
        )}
        {t === 'kart' && (
          <Field label="Asgari ödeme" info={HELP.asgari} error={errors.minPayment}>
            {(id, h) => <NumberInput id={id} describedBy={h} invalid={!!errors.minPayment} value={d.minPayment} onChange={(v) => set('minPayment', v)} placeholder="0" />}
          </Field>
        )}

        {t === 'tek' && (
          <>
            <Field label="Ödenecek tutar" error={errors.amount}>
              {(id, h) => <NumberInput id={id} describedBy={h} invalid={!!errors.amount} value={d.amount} onChange={(v) => set('amount', v)} placeholder="0" />}
            </Field>
            <Field label="Ödeme tarihi" error={errors.dueDate}>
              {(id, h) => (
                <TextInput id={id} type="date" aria-describedby={h} aria-invalid={!!errors.dueDate || undefined} value={d.dueDate ?? ''} onChange={(e) => set('dueDate', e.target.value || undefined)} />
              )}
            </Field>
          </>
        )}

        {t !== 'tek' && (
          <Field label="Ödeme günü" info={HELP.odemeGunu} error={errors.paymentDay} help="Ayın kaçında ödeniyor? (1–31)">
            {(id, h) => (
              <NumberInput id={id} describedBy={h} invalid={!!errors.paymentDay} value={d.paymentDay} onChange={(v) => set('paymentDay', v === undefined ? 0 : Math.round(v))} suffix="" decimals={0} />
            )}
          </Field>
        )}

        {isLoan && total !== undefined && total > 0 && (
          <p className="rounded-card bg-white p-3 text-[15px] text-ink-2 ring-1 ring-line">
            Kalan toplam: <strong className="tabular-nums text-ink">{total.toLocaleString('tr-TR', { maximumFractionDigits: 0 })} ₺</strong>
          </p>
        )}

        <Field label="Notlar" optional>
          {(id) => <TextArea id={id} value={d.notes ?? ''} onChange={(e) => set('notes', e.target.value)} placeholder="Hatırlatmak istediğiniz bir şey" />}
        </Field>

        {tried && Object.keys(errors).length > 0 && (
          <p role="alert" className="flex items-center gap-2 text-[15px] font-semibold text-bad">
            <Icon name="alert" /> Lütfen kırmızı işaretli alanları doldurun.
          </p>
        )}
      </div>
      {askDelete && onDelete && initial && (
        <Confirm
          title="Borç silinsin mi?"
          message={
            <>
              <strong>{initial.name}</strong> listeden kalıcı olarak silinecek. Bu işlem geri alınamaz.
            </>
          }
          confirmLabel="Evet, sil"
          onCancel={() => setAskDelete(false)}
          onConfirm={() => onDelete(initial.id)}
        />
      )}
    </Sheet>
  );
}
