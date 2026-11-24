import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { DECISION_LABELS, type Decision } from '../lib/finance';
import { numInput, parseNum } from '../lib/format';

// ───────────────────────── İkonlar ─────────────────────────

const paths: Record<string, ReactNode> = {
  panel: <path d="M4 13h6V4H4v9Zm0 7h6v-5H4v5Zm10 0h6v-9h-6v9Zm0-16v5h6V4h-6Z" />,
  list: <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />,
  calendar: <path d="M7 3v3m10-3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm3 8h2m4 0h2m-8 4h2m4 0h2" />,
  wallet: <path d="M4 7a2 2 0 0 1 2-2h11v4M4 7v11a2 2 0 0 0 2 2h14v-5M4 7a2 2 0 0 0 2 2h14v4m0 2h-4a1 1 0 0 1 0-2h4" />,
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
    </>
  ),
  alert: <path d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />,
  bolt: <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  equal: <path d="M5 9h14M5 15h14" />,
  check: <path d="m5 12 5 5L20 7" />,
  one: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M10.5 9 12.5 7.5V16.5" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  trash: <path d="M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
  download: <path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14" />,
  upload: <path d="M12 16V5m0 0-4 4m4-4 4 4M5 20h14" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  chevron: <path d="m9 6 6 6-6 6" />,
  down: <path d="M12 5v14m0 0-5-5m5 5 5-5" />,
  calc: <path d="M7 3h10a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm1 3h8v4H8V6Zm0 7h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01M16 17h.01" />,
  phone: <path d="M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm3 15h2" />,
};

export function Icon({ name, className = 'h-5 w-5', strokeWidth = 2 }: { name: keyof typeof paths | string; className?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

// ───────────────────────── ⓘ Açıklama ─────────────────────────

/** Terimin yanına küçük ⓘ düğmesi; dokununca altında sade açıklama açılır. */
export function Info({ text, label = 'Açıklama' }: { text: string; label?: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span className="relative inline-flex align-middle">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        aria-label={`${label}: açıklamayı ${open ? 'kapat' : 'göster'}`}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        className={`-my-2 ml-0.5 inline-flex h-8 w-8 items-center justify-center rounded-full text-[15px] font-semibold leading-none ${open ? 'text-s1' : 'text-ink-3'} hover:text-s1`}
      >
        ⓘ
      </button>
      {open && (
        <span
          id={id}
          role="note"
          onClick={(e) => {
            e.stopPropagation();
            setOpen(false);
          }}
          className="absolute left-1/2 top-7 z-40 w-[min(18rem,80vw)] -translate-x-1/2 rounded-card border border-line bg-white p-3 text-left text-[15px] font-normal normal-case leading-snug tracking-normal text-ink shadow-lg"
        >
          {text}
        </span>
      )}
    </span>
  );
}

// ───────────────────────── Kart ─────────────────────────

export function Card({ children, className = '', as: As = 'section' }: { children: ReactNode; className?: string; as?: 'section' | 'div' | 'article' }) {
  return <As className={`rounded-card border border-line bg-white ${className}`}>{children}</As>;
}

export function CardTitle({ children, info, right }: { children: ReactNode; info?: string; right?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-2 px-4 pt-4">
      <h2 className="text-[17px] font-semibold text-ink">
        {children}
        {info && <Info text={info} label={typeof children === 'string' ? children : 'Açıklama'} />}
      </h2>
      {right}
    </div>
  );
}

// ───────────────────────── Durum etiketi ─────────────────────────

export const DECISION_STYLE: Record<Decision, { color: string; bg: string; icon: string }> = {
  hemen: { color: '#d03b3b', bg: '#fdeeee', icon: 'bolt' },
  nakit: { color: '#b57d00', bg: '#fff6dd', icon: 'clock' },
  basabas: { color: '#5b6270', bg: '#f0f1f4', icon: 'equal' },
  takvim: { color: '#0a8a0a', bg: '#e9f7e9', icon: 'check' },
  tek: { color: '#2a78d6', bg: '#eaf2fc', icon: 'one' },
};

export const DECISION_HELP: Record<Decision, string> = {
  hemen: 'Faizi çok yüksek ve her ay işliyor. Elinize para geçer geçmez ilk bunu kapatın.',
  nakit: 'Faizi mevduat getirisinden yüksek. Elinizde boş para olduğunda erken kapatmak kârlı.',
  basabas: 'Faizi mevduat getirisine çok yakın. Kapatmak da takvimde ödemek de aşağı yukarı aynı.',
  takvim: 'Faizsiz ya da faizi düşük. Erken kapatmak para kaybettirir; takvime göre ödeyin.',
  tek: 'Tek seferde ödenecek borç. Tarihinde ödeyin.',
};

export function DecisionPill({ decision, size = 'md' }: { decision: Decision; size?: 'sm' | 'md' }) {
  const s = DECISION_STYLE[decision];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border font-semibold ${size === 'sm' ? 'px-2 py-0.5 text-[13px]' : 'px-2.5 py-1 text-[14px]'}`}
      style={{ color: s.color, background: s.bg, borderColor: s.color + '55' }}
    >
      <Icon name={s.icon} className="h-4 w-4" strokeWidth={2.4} />
      {DECISION_LABELS[decision]}
    </span>
  );
}

/** Uyarı satırı: ikon + metin (renk tek başına anlam taşımaz). */
export function Alert({ tone, children, icon }: { tone: 'bad' | 'warn' | 'good' | 'info'; children: ReactNode; icon?: string }) {
  const map = {
    bad: { c: '#d03b3b', bg: '#fdeeee', i: 'alert', t: 'Dikkat' },
    warn: { c: '#9a6a00', bg: '#fff6dd', i: 'alert', t: 'Uyarı' },
    good: { c: '#0a8a0a', bg: '#e9f7e9', i: 'check', t: 'İyi haber' },
    info: { c: '#2a78d6', bg: '#eaf2fc', i: 'clock', t: 'Bilgi' },
  }[tone];
  return (
    <div className="flex gap-3 rounded-card border p-3 text-[15px] leading-snug text-ink" style={{ background: map.bg, borderColor: map.c + '40' }}>
      <span className="mt-0.5 shrink-0" style={{ color: map.c }}>
        <Icon name={icon ?? map.i} className="h-5 w-5" />
      </span>
      <div>
        <span className="sr-only">{map.t}: </span>
        {children}
      </div>
    </div>
  );
}

// ───────────────────────── Form alanları ─────────────────────────

interface FieldShellProps {
  label: string;
  info?: string;
  help?: ReactNode;
  error?: string;
  optional?: boolean;
  children: (id: string, describedBy: string | undefined) => ReactNode;
}

export function Field({ label, info, help, error, optional, children }: FieldShellProps) {
  const id = useId();
  const helpId = help || error ? id + '-h' : undefined;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="flex items-center text-[15px] font-semibold text-ink">
        {label}
        {optional && <span className="ml-1.5 font-normal text-ink-3">(isteğe bağlı)</span>}
        {info && <Info text={info} label={label} />}
      </label>
      {children(id, helpId)}
      {(help || error) && (
        <div id={helpId} className="space-y-1">
          {error && (
            <p className="flex items-center gap-1.5 text-[14px] font-medium text-bad">
              <Icon name="alert" className="h-4 w-4 shrink-0" />
              {error}
            </p>
          )}
          {help && <p className="text-[14px] leading-snug text-ink-3">{help}</p>}
        </div>
      )}
    </div>
  );
}

const inputCls =
  'h-14 w-full rounded-card border border-line bg-white px-4 text-[18px] text-ink tabular-nums outline-none transition focus:border-s1 focus:ring-2 focus:ring-s1/25 aria-[invalid=true]:border-bad';

/** Sayı girişi: Türkçe biçim (1.234.567,89). Odaktan çıkınca biçimlenir. */
export function NumberInput({
  id,
  value,
  onChange,
  suffix = '₺',
  describedBy,
  invalid,
  placeholder,
  decimals = 2,
}: {
  id?: string;
  value: number | undefined;
  onChange: (v: number | undefined) => void;
  suffix?: string;
  describedBy?: string;
  invalid?: boolean;
  placeholder?: string;
  decimals?: number;
}) {
  const [text, setText] = useState(numInput(value, decimals));
  const focused = useRef(false);
  useEffect(() => {
    if (!focused.current) setText(numInput(value, decimals));
  }, [value, decimals]);
  return (
    <div className="relative">
      <input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        className={`${inputCls} pr-12 ${invalid ? 'border-bad' : ''}`}
        value={text}
        placeholder={placeholder}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        onFocus={() => (focused.current = true)}
        onChange={(e) => {
          setText(e.target.value);
          onChange(parseNum(e.target.value));
        }}
        onBlur={() => {
          focused.current = false;
          setText(numInput(parseNum(text), decimals));
        }}
      />
      {suffix && <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[17px] text-ink-3">{suffix}</span>}
    </div>
  );
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${inputCls} ${props.className ?? ''}`} />;
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className="min-h-[88px] w-full rounded-card border border-line bg-white px-4 py-3 text-[17px] text-ink outline-none focus:border-s1 focus:ring-2 focus:ring-s1/25"
    />
  );
}

export function Toggle({ checked, onChange, label, info }: { checked: boolean; onChange: (v: boolean) => void; label: string; info?: string }) {
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className="flex min-h-[44px] items-center gap-3 rounded-full py-1 pr-2 text-[16px] font-medium text-ink"
      >
        <span className={`relative h-7 w-12 shrink-0 rounded-full transition ${checked ? 'bg-s1' : 'bg-[#cfd3da]'}`}>
          <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition ${checked ? 'left-[22px]' : 'left-0.5'}`} />
        </span>
        {label}
      </button>
      {info && <Info text={info} label={label} />}
    </div>
  );
}

export function Button({
  children,
  variant = 'primary',
  className = '',
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'ghost' }) {
  const v = {
    primary: 'bg-s1 text-white hover:bg-[#2268bd] border-transparent',
    secondary: 'bg-white text-ink border-line hover:bg-page',
    danger: 'bg-white text-bad border-bad/40 hover:bg-[#fdeeee]',
    ghost: 'bg-transparent text-s1 border-transparent hover:bg-[#eaf2fc]',
  }[variant];
  return (
    <button
      type="button"
      {...rest}
      className={`inline-flex min-h-[52px] items-center justify-center gap-2 rounded-card border px-5 text-[17px] font-semibold transition disabled:opacity-50 ${v} ${className}`}
    >
      {children}
    </button>
  );
}

// ───────────────────────── Pencereler ─────────────────────────

export function Sheet({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <div className="flex max-h-[100dvh] w-full flex-col bg-page sm:max-h-[90vh] sm:max-w-xl sm:rounded-card sm:border sm:border-line">
        <div className="flex items-center justify-between border-b border-line bg-white px-4 pb-3 pt-[max(12px,env(safe-area-inset-top))] sm:rounded-t-card sm:pt-3">
          <h2 className="text-[20px] font-bold text-ink">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Kapat" className="flex h-12 w-12 items-center justify-center rounded-full text-ink-2 hover:bg-page">
            <Icon name="x" className="h-6 w-6" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4">{children}</div>
        {footer && <div className="border-t border-line bg-white px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 sm:rounded-b-card">{footer}</div>}
      </div>
    </div>
  );
}

export function Confirm({
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
  danger = true,
}: {
  title: string;
  message: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  danger?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 p-4 sm:items-center" role="alertdialog" aria-modal="true" aria-label={title}>
      <div className="w-full max-w-md rounded-card border border-line bg-white p-5 pb-[max(20px,env(safe-area-inset-bottom))]">
        <h2 className="flex items-center gap-2 text-[20px] font-bold text-ink">
          {danger && <Icon name="alert" className="h-6 w-6 text-bad" />}
          {title}
        </h2>
        <div className="mt-2 text-[16px] leading-snug text-ink-2">{message}</div>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={onCancel} autoFocus>
            Vazgeç
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} className={danger ? '!bg-bad !text-white' : ''}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function Toast({ message, onDone }: { message: string; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 3000);
    return () => clearTimeout(t);
  }, [message, onDone]);
  return (
    <div role="status" className="fixed inset-x-0 bottom-[calc(88px+env(safe-area-inset-bottom))] z-[70] flex justify-center px-4 lg:bottom-6">
      <div className="flex items-center gap-2 rounded-card bg-ink px-4 py-3 text-[16px] text-white shadow-lg">
        <Icon name="check" className="h-5 w-5 text-[#7ee07e]" />
        {message}
      </div>
    </div>
  );
}

export function Stat({ label, value, sub, info, big }: { label: string; value: ReactNode; sub?: ReactNode; info?: string; big?: boolean }) {
  return (
    <div>
      <div className="flex items-center text-[14px] font-medium text-ink-3">
        {label}
        {info && <Info text={info} label={label} />}
      </div>
      <div className={`font-bold tabular-nums text-ink ${big ? 'text-[26px] leading-tight' : 'text-[19px]'}`}>{value}</div>
      {sub && <div className="text-[14px] text-ink-3">{sub}</div>}
    </div>
  );
}
