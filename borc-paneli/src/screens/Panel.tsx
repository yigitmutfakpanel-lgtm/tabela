import { useMemo } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Alert, Button, Card, CardTitle, DecisionPill, Icon, Info, Toggle } from '../components/ui';
import { buildSchedule, summarize, type Analysis } from '../lib/finance';
import { date, monthShort, monthYear, pct, tl, tlShort } from '../lib/format';
import { HELP } from '../lib/glossary';
import type { Settings } from '../lib/types';

export const SERIES = { konut: '#2a78d6', diger: '#eb6834', kmh: '#1baf7a' } as const;
const GRID = '#eceef1';
const AXIS = '#6b7280';

function Kpi({ label, value, sub, info, accent }: { label: string; value: React.ReactNode; sub?: React.ReactNode; info?: string; accent?: boolean }) {
  return (
    <Card className={`p-4 ${accent ? 'col-span-2 lg:col-span-1' : ''}`}>
      <div className="flex items-center text-[14px] font-medium text-ink-3">
        {label}
        {info && <Info text={info} label={label} />}
      </div>
      <div className="mt-1 text-[24px] font-bold leading-tight tabular-nums text-ink sm:text-[26px]">{value}</div>
      {sub && <div className="mt-1 text-[14px] leading-snug text-ink-2">{sub}</div>}
    </Card>
  );
}

function LegendItem({ color, label, value }: { color: string; label: string; value?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[14px] text-ink-2">
      <span className="h-3 w-3 rounded-[3px]" style={{ background: color }} aria-hidden="true" />
      {label}
      {value && <strong className="font-semibold tabular-nums text-ink">{value}</strong>}
    </span>
  );
}

interface TipProps {
  active?: boolean;
  payload?: { payload: Record<string, unknown> }[];
}

function BurdenTip({ active, payload, showKonut }: TipProps & { showKonut: boolean }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload as { date: Date; konut: number; diger: number; kmh: number; ends: string[] };
  const total = (showKonut ? p.konut : 0) + p.diger + p.kmh;
  return (
    <div className="rounded-card border border-line bg-white p-3 text-[14px] shadow-lg">
      <div className="mb-1 font-semibold text-ink">{monthYear(p.date)}</div>
      {showKonut && <TipRow color={SERIES.konut} label="Konut" v={p.konut} />}
      <TipRow color={SERIES.diger} label="Diğer taksitler" v={p.diger} />
      <TipRow color={SERIES.kmh} label="KMH faizi" v={p.kmh} />
      <div className="mt-1 flex justify-between gap-6 border-t border-line pt-1 font-semibold text-ink">
        <span>Toplam</span>
        <span className="tabular-nums">{tl(total)}</span>
      </div>
      {p.ends.length > 0 && <div className="mt-1 max-w-[220px] text-ink-3">Biten: {p.ends.join(', ')}</div>}
    </div>
  );
}

function TipRow({ color, label, v }: { color: string; label: string; v: number }) {
  return (
    <div className="flex items-center justify-between gap-6 text-ink-2">
      <span className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: color }} />
        {label}
      </span>
      <span className="tabular-nums text-ink">{tl(v)}</span>
    </div>
  );
}

function RateTip({ active, payload, alt }: TipProps & { alt: number }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload as { name: string; rate: number; a: Analysis };
  return (
    <div className="rounded-card border border-line bg-white p-3 text-[14px] shadow-lg">
      <div className="font-semibold text-ink">{p.name}</div>
      <div className="text-ink-2">
        Aylık efektif faiz: <strong className="tabular-nums text-ink">{pct(p.rate / 100)}</strong>
      </div>
      <div className="text-ink-3">Alternatif getiri: {pct(alt)}</div>
      <div className="mt-1">
        <DecisionPill decision={p.a.decision} size="sm" />
      </div>
    </div>
  );
}

export function Panel({
  list,
  settings,
  today,
  excludeKonut,
  setExcludeKonut,
  onGo,
}: {
  list: Analysis[];
  settings: Settings;
  today: Date;
  excludeKonut: boolean;
  setExcludeKonut: (v: boolean) => void;
  onGo: (tab: string) => void;
}) {
  const hasKonut = list.some((a) => a.debt.type === 'konut');
  const shown = useMemo(() => (excludeKonut ? list.filter((a) => a.debt.type !== 'konut') : list), [list, excludeKonut]);
  const summary = useMemo(() => summarize(shown, settings, today), [shown, settings, today]);
  const schedule = useMemo(() => buildSchedule(shown, settings, today), [shown, settings, today]);
  const showKonut = !excludeKonut && hasKonut;

  const chartData = schedule.map((r) => ({ ...r, label: monthShort(r.date), konut: showKonut ? r.konut : 0 }));

  const rateData = shown
    .filter((a) => a.debt.type !== 'tek')
    .map((a) => ({ name: a.debt.name, rate: +(a.monthlyRate * 100).toFixed(2), a }))
    .sort((x, y) => y.rate - x.rate);

  // Bugün kapatma toplamının dağılımı
  const groups = [
    { key: 'konut', label: 'Konut kredisi', color: SERIES.konut, v: 0 },
    { key: 'diger', label: 'Diğer krediler', color: SERIES.diger, v: 0 },
    { key: 'kmh', label: 'KMH ve kart', color: SERIES.kmh, v: 0 },
    { key: 'faizsiz', label: 'Faizsiz ve tek ödeme', color: '#9aa1ad', v: 0 },
  ];
  for (const a of shown) {
    const t = a.debt.type;
    const g = t === 'konut' ? 0 : t === 'kmh' || t === 'kart' ? 2 : t === 'sahsi' || t === 'tek' || a.interestFree ? 3 : 1;
    groups[g].v += a.payoffCost;
  }
  const compTotal = groups.reduce((s, g) => s + g.v, 0);

  // Uyarılar
  const alerts: { tone: 'bad' | 'warn' | 'good' | 'info'; text: React.ReactNode; key: string }[] = [];
  for (const a of shown) {
    for (const w of a.warnings) alerts.push({ tone: 'warn', key: a.debt.id + w, text: <><strong>{a.debt.name}:</strong> {w}</> });
  }
  for (const a of shown.filter((x) => x.decision === 'hemen')) {
    alerts.push({
      tone: 'bad',
      key: 'h' + a.debt.id,
      text: (
        <>
          <strong>{a.debt.name}</strong> ayda {tl(a.debt.type === 'kmh' ? a.kmhCost : a.payoff * a.monthlyRate)} faiz yazıyor (aylık {pct(a.monthlyRate)}). Para olunca ilk bunu kapatın.
        </>
      ),
    });
  }
  if (summary.nextPayment && summary.nextPayment.days <= 7) {
    alerts.push({
      tone: 'info',
      key: 'next',
      text: (
        <>
          {summary.nextPayment.days === 0 ? 'Bugün' : `${summary.nextPayment.days} gün sonra`} ({date(summary.nextPayment.date)}) {tl(summary.nextPayment.amount)} ödeme var:{' '}
          {summary.nextPayment.names.join(', ')}.
        </>
      ),
    });
  }
  for (const r of schedule.slice(0, 3)) {
    if (r.ends.length) {
      alerts.push({
        tone: 'good',
        key: 'end' + r.index,
        text: (
          <>
            {r.ends.join(', ')} {monthYear(r.date)} ayında bitiyor. Sonraki ay ödemeniz azalacak.
          </>
        ),
      });
    }
  }

  if (!list.length) {
    return (
      <div className="space-y-4">
        <h1 className="text-[26px] font-bold text-ink">Panel</h1>
        <Card className="p-6 text-center">
          <p className="text-[20px] font-semibold text-ink">Hoş geldiniz</p>
          <p className="mx-auto mt-2 max-w-md text-[16px] text-ink-2">
            Borçlarınızı ekleyin; aylık yükü, bugün kapatma tutarını ve borçsuz kalacağınız tarihi uygulama hesaplasın. Bütün bilgiler yalnız bu cihazda saklanır.
          </p>
          <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
            <Button onClick={() => onGo('borclar')}>
              <Icon name="plus" /> İlk borcu ekle
            </Button>
            <Button variant="secondary" onClick={() => onGo('ayarlar')}>
              Örnek verilerle dene
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const np = summary.nextPayment;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-[26px] font-bold text-ink">Panel</h1>
        {hasKonut && <Toggle checked={excludeKonut} onChange={setExcludeKonut} label="Ev kredisi hariç" />}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Kpi
          accent
          label="Sonraki ödeme"
          value={np ? tl(np.amount) : '—'}
          sub={
            np ? (
              <>
                <span className="font-semibold text-ink">{date(np.date)}</span> · {np.days === 0 ? 'bugün' : `${np.days} gün kaldı`}
                <br />
                <span className="text-ink-3">{np.names.join(', ')}</span>
              </>
            ) : (
              'Yaklaşan ödeme yok'
            )
          }
        />
        <Kpi label="Bugün hepsini kapatmak" value={tlShort(summary.payoffAll)} sub={tl(summary.payoffAll)} info={HELP.bugunKapat} />
        <Kpi
          label="Kalan toplam"
          value={tlShort(summary.totalRemaining)}
          sub={<>Enflasyona göre bugünkü değeri {tlShort(summary.inflationAdjusted)}<Info text={HELP.enflasyonDeger} label="Enflasyona göre değer" /></>}
          info={HELP.kalanToplam}
        />
        <Kpi label="Gerçek kazanç" value={tlShort(summary.realSavingPositive)} sub="Kârlı olanlar bugün kapatılırsa" info={HELP.gercekKazanc} />
        <Kpi
          label="Borçsuz tarih"
          value={summary.debtFreeDate ? monthYear(summary.debtFreeDate) : 'Kapatana kadar'}
          sub={
            <>
              {summary.debtFreeDate && date(summary.debtFreeDate)}
              {summary.hasOpenEnded && (
                <>
                  {summary.debtFreeDate && <br />}
                  <span className="text-ink-3">KMH kapatılana kadar sürer</span>
                </>
              )}
            </>
          }
          info={HELP.borcsuzTarih}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardTitle info={HELP.aylikYuk}>Aylık ödeme yükü</CardTitle>
          <div className="flex flex-wrap gap-x-4 gap-y-1 px-4 pt-2">
            {showKonut && <LegendItem color={SERIES.konut} label="Konut" />}
            <LegendItem color={SERIES.diger} label="Diğer taksitler" />
            <LegendItem color={SERIES.kmh} label="KMH faizi" />
          </div>
          <div className="h-[260px] px-1 pb-2 pt-3 sm:h-[300px]" role="img" aria-label="Aylara göre ödeme yükü grafiği. Ayrıntılı tablo Ödeme planı sekmesinde.">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={GRID} strokeWidth={1} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: AXIS, fontSize: 12 }} tickLine={false} axisLine={{ stroke: GRID }} minTickGap={24} />
                <YAxis tickFormatter={(v: number) => tlShort(v).replace(' ₺', '')} tick={{ fill: AXIS, fontSize: 12 }} tickLine={false} axisLine={false} width={58} />
                <Tooltip content={<BurdenTip showKonut={showKonut} />} cursor={{ stroke: '#9aa1ad', strokeWidth: 1 }} />
                {showKonut && <Area type="stepAfter" dataKey="konut" stackId="1" stroke={SERIES.konut} strokeWidth={1.5} fill={SERIES.konut} fillOpacity={0.55} isAnimationActive={false} />}
                <Area type="stepAfter" dataKey="diger" stackId="1" stroke={SERIES.diger} strokeWidth={1.5} fill={SERIES.diger} fillOpacity={0.55} isAnimationActive={false} />
                <Area type="stepAfter" dataKey="kmh" stackId="1" stroke={SERIES.kmh} strokeWidth={1.5} fill={SERIES.kmh} fillOpacity={0.55} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="px-4 pb-4 text-[14px] text-ink-3">
            Grafiğe dokunarak o ayın ayrıntısını görün. KMH faizi {settings.horizon} ay açık kalacak varsayımıyla gösterilir.
          </p>
        </Card>

        <Card className="lg:col-span-2">
          <CardTitle info={HELP.efektifFaiz}>Borçların aylık faizi</CardTitle>
          <p className="px-4 pt-1 text-[14px] text-ink-3">
            Kesikli çizgi: alternatif getiri ({pct(settings.altReturn)}). Çizginin sağındakileri kapatmak kârlı.
          </p>
          <div style={{ height: Math.max(140, rateData.length * 44 + 48) }} className="px-1 pb-3 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rateData} layout="vertical" margin={{ top: 20, right: 56, left: 4, bottom: 0 }} barCategoryGap={10}>
                <CartesianGrid stroke={GRID} horizontal={false} />
                <XAxis type="number" tickFormatter={(v: number) => pct(v / 100, 0)}
                  allowDecimals={false} tick={{ fill: AXIS, fontSize: 12 }} tickLine={false} axisLine={false} domain={[0, (max: number) => Math.ceil(Math.max(max, settings.altReturn * 100) * 1.1)]} />
                <YAxis type="category" dataKey="name" width={112} tick={{ fill: '#1a1d23', fontSize: 13 }} tickLine={false} axisLine={false} interval={0} />
                <Tooltip content={<RateTip alt={settings.altReturn} />} cursor={{ fill: '#f0f1f4' }} />
                <Bar dataKey="rate" fill={SERIES.konut} radius={[0, 4, 4, 0]} maxBarSize={22} isAnimationActive={false}>
                  <LabelList dataKey="rate" position="right" formatter={(v: number) => pct(v / 100)} style={{ fill: '#1a1d23', fontSize: 13, fontWeight: 600 }} />
                </Bar>
                <ReferenceLine
                  x={settings.altReturn * 100}
                  stroke="#1a1d23"
                  strokeDasharray="4 3"
                  strokeWidth={1}
                  label={{ value: 'Alternatif getiri', position: 'top', fill: '#4a505c', fontSize: 12 }}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="p-4 lg:col-span-3">
          <h2 className="flex items-center text-[17px] font-semibold text-ink">
            Bugün kapatma toplamı neyden oluşuyor
            <Info text={HELP.bugunKapat} />
          </h2>
          <div className="mt-1 text-[24px] font-bold tabular-nums text-ink">{tl(compTotal)}</div>
          <div className="mt-3 flex h-6 w-full gap-[2px] overflow-hidden rounded-[6px]" role="img" aria-label="Bugün kapatma toplamının dağılımı">
            {groups
              .filter((g) => g.v > 0)
              .map((g) => (
                <div key={g.key} style={{ width: `${(g.v / compTotal) * 100}%`, background: g.color }} title={`${g.label}: ${tl(g.v)}`} />
              ))}
          </div>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {groups
              .filter((g) => g.v > 0)
              .map((g) => (
                <li key={g.key} className="flex items-center justify-between gap-2 text-[15px]">
                  <span className="flex items-center gap-2 text-ink-2">
                    <span className="h-3 w-3 rounded-[3px]" style={{ background: g.color }} aria-hidden="true" />
                    {g.label}
                  </span>
                  <span className="tabular-nums text-ink">
                    <strong className="font-semibold">{tl(g.v)}</strong> <span className="text-ink-3">{pct(g.v / compTotal, 0)}</span>
                  </span>
                </li>
              ))}
          </ul>
        </Card>

        <Card className="p-4 lg:col-span-2">
          <h2 className="text-[17px] font-semibold text-ink">Uyarılar</h2>
          {alerts.length === 0 ? (
            <div className="mt-3">
              <Alert tone="good">Şu an dikkat edilmesi gereken bir şey yok.</Alert>
            </div>
          ) : (
            <div className="mt-3 space-y-2">
              {alerts.map((a) => (
                <Alert key={a.key} tone={a.tone}>
                  {a.text}
                </Alert>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
