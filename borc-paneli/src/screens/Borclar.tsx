import { Button, Card, DecisionPill, DECISION_HELP, Icon, Info, Stat } from '../components/ui';
import type { Analysis, Summary } from '../lib/finance';
import { date, pct, tl } from '../lib/format';
import { HELP } from '../lib/glossary';
import { TYPE_LABELS } from '../lib/types';

function Row({ label, value, info, strong }: { label: string; value: string; info?: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <dt className="flex items-center text-[15px] text-ink-3">
        {label}
        {info && <Info text={info} label={label} />}
      </dt>
      <dd className={`whitespace-nowrap text-right tabular-nums ${strong ? 'text-[17px] font-bold text-ink' : 'text-[16px] font-medium text-ink'}`}>{value}</dd>
    </div>
  );
}

export function DebtCard({ a, onOpen }: { a: Analysis; onOpen: () => void }) {
  const d = a.debt;
  const isKmh = d.type === 'kmh';
  const isTek = d.type === 'tek';
  return (
    <Card as="article" className="overflow-visible">
      <button type="button" onClick={onOpen} className="block w-full rounded-t-card px-4 pb-2 pt-4 text-left hover:bg-page/60" aria-label={`${d.name}: düzenle`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-[18px] font-bold text-ink">{d.name}</h3>
            <p className="truncate text-[14px] text-ink-3">
              {TYPE_LABELS[d.type]}
              {d.institution ? ` · ${d.institution}` : ''}
              {d.type === 'konut' ? ` · ${d.rateKind === 'degisken' ? 'değişken' : 'sabit'} faiz` : ''}
            </p>
          </div>
          <Icon name="chevron" className="mt-1 h-5 w-5 shrink-0 text-ink-3" />
        </div>
      </button>
      <div className="px-4">
        <div className="flex flex-wrap items-center gap-1">
          <DecisionPill decision={a.decision} />
          <Info text={DECISION_HELP[a.decision]} label="Karar" />
        </div>
        <dl className="mt-2 divide-y divide-line/70">
          {isTek ? (
            <>
              <Row label="Tutar" value={tl(a.payoffCost)} strong />
              <Row label="Ödeme tarihi" value={date(a.nextDate)} />
            </>
          ) : isKmh ? (
            <>
              <Row label="Bakiye" value={tl(a.payoff)} strong />
              <Row label="Aylık faiz maliyeti" value={tl(a.kmhCost)} />
              <Row label="Aylık efektif faiz" value={pct(a.monthlyRate)} info={HELP.efektifFaiz} />
              <Row label="Bitiş" value="Kapatana kadar" />
            </>
          ) : (
            <>
              <Row label={d.type === 'kart' ? 'Asgari ödeme' : 'Aylık taksit'} value={tl(a.monthly)} strong />
              <Row
                label={d.type === 'kart' ? 'Asgariyle kaç ay' : 'Kalan taksit'}
                value={a.n === null ? 'Bitmiyor' : `${a.n} ay`}
              />
              <Row label="Kalan toplam" value={tl(a.totalRemaining)} info={HELP.kalanToplam} />
              <Row label={d.type === 'kart' ? 'Bugün kapatma (bakiye)' : 'Erken kapama'} value={tl(a.payoffCost)} info={a.fee ? HELP.erkenOdemeUcreti : HELP.erkenKapama} />
              {a.fee > 0 && <Row label="… içinde erken ödeme ücreti" value={tl(a.fee)} />}
              {d.type !== 'sahsi' && <Row label="Aylık efektif faiz" value={pct(a.monthlyRate)} info={HELP.efektifFaiz} />}
              <Row label="Son ödeme" value={a.lastDate ? date(a.lastDate) : 'Kapatana kadar'} />
            </>
          )}
          {!isTek && (
            <Row
              label="Gerçek kazanç"
              value={tl(a.realSaving)}
              info={HELP.gercekKazanc}
            />
          )}
        </dl>
        {a.realSaving < -0.5 && !isTek && (
          <p className="mt-1 flex items-start gap-1.5 text-[14px] text-ink-2">
            <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0 text-[#9a6a00]" />
            Eksi değer: erken kapatmak para kaybettirir. Takvimde ödeyin.
          </p>
        )}
      </div>
      {a.warnings.length > 0 && (
        <ul className="mx-4 mt-3 space-y-1.5 rounded-card bg-[#fff6dd] p-3">
          {a.warnings.map((w) => (
            <li key={w} className="flex items-start gap-2 text-[14px] font-medium text-ink">
              <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0 text-[#9a6a00]" />
              {w}
            </li>
          ))}
        </ul>
      )}
      {d.notes && <p className="mx-4 mt-3 border-l-2 border-line pl-3 text-[14px] text-ink-3">{d.notes}</p>}
      <div className="h-4" />
    </Card>
  );
}

export function Borclar({ list, summary, onAdd, onEdit }: { list: Analysis[]; summary: Summary; onAdd: () => void; onEdit: (id: string) => void }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[26px] font-bold text-ink">Borçlar</h1>
        <Button onClick={onAdd} className="hidden sm:inline-flex">
          <Icon name="plus" /> Borç ekle
        </Button>
      </div>
      {list.length > 0 && (
        <Card className="grid grid-cols-2 gap-4 p-4 sm:grid-cols-4">
          <Stat label="Borç sayısı" value={String(list.length)} />
          <Stat label="Aylık ödeme" value={tl(summary.monthly)} />
          <Stat label="Kalan toplam" value={tl(summary.totalRemaining)} info={HELP.kalanToplam} />
          <Stat label="Bugün kapatma" value={tl(summary.payoffAll)} info={HELP.bugunKapat} />
        </Card>
      )}
      <Button onClick={onAdd} className="w-full sm:hidden">
        <Icon name="plus" /> Borç ekle
      </Button>
      {list.length === 0 ? (
        <Card className="p-6 text-center">
          <p className="text-[18px] font-semibold text-ink">Henüz borç eklenmedi</p>
          <p className="mt-1 text-[16px] text-ink-3">"Borç ekle" düğmesine dokunun ya da Ayarlar'dan örnek verileri yükleyip uygulamayı deneyin.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((a) => (
            <DebtCard key={a.debt.id} a={a} onOpen={() => onEdit(a.debt.id)} />
          ))}
        </div>
      )}
    </div>
  );
}
