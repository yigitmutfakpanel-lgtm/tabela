import { useMemo, useState } from 'react';
import { Alert, Card, Field, Icon, Info, NumberInput, Stat } from '../components/ui';
import { allocateLump, type Analysis } from '../lib/finance';
import { pct, tl } from '../lib/format';
import { HELP } from '../lib/glossary';
import { TYPE_LABELS, type Settings } from '../lib/types';

export function ElimdePara({ list, settings }: { list: Analysis[]; settings: Settings }) {
  const [cash, setCash] = useState<number | undefined>(undefined);
  const res = useMemo(() => (cash && cash > 0 ? allocateLump(list, cash, settings) : null), [list, cash, settings]);

  return (
    <div className="space-y-4">
      <h1 className="text-[26px] font-bold text-ink">Elimde para var</h1>
      <Card className="p-4">
        <Field
          label="Elinizdeki para"
          help="Uygulama parayı en pahalı borçtan başlayarak dağıtır. Ev kredisine ve faizsiz borçlara, diğer her şey kapanmadan dokunmaz."
        >
          {(id, h) => <NumberInput id={id} describedBy={h} value={cash} onChange={setCash} placeholder="Örneğin 250.000" />}
        </Field>
      </Card>

      {!list.length && <Card className="p-6 text-center text-[16px] text-ink-2">Önce borç ekleyin.</Card>}

      {res && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Card className="p-4">
              <Stat label="Yeni aylık ödeme" value={tl(res.newMonthly)} sub={<>Şu an {tl(res.currentMonthly)}</>} />
            </Card>
            <Card className="p-4">
              <Stat label="Aylık rahatlama" value={<span className="text-[#0a8a0a]">{res.relief > 0 ? '−' : ''}{tl(res.relief)}</span>} sub="Her ay daha az ödersiniz" />
            </Card>
            <Card className="p-4">
              <Stat label="Gerçek kazanç" value={tl(res.realSaving)} info={HELP.gercekKazanc} sub="Bugünkü parayla" />
            </Card>
            <Card className="p-4">
              <Stat label="Artan para" value={tl(res.leftover)} sub={res.leftover > 0.5 ? 'Kenarda kalır' : 'Hepsi kullanıldı'} />
            </Card>
          </div>

          <Card className="p-4">
            <h2 className="text-[17px] font-semibold text-ink">Kapanan borçlar</h2>
            {res.items.length === 0 ? (
              <p className="mt-2 text-[16px] text-ink-2">Bu para hiçbir borcu kapatmaya yetmiyor.</p>
            ) : (
              <ol className="mt-3 space-y-3">
                {res.items.map((it, i) => (
                  <li key={it.analysis.debt.id} className="flex gap-3 rounded-card border border-line p-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#eaf2fc] text-[15px] font-bold text-s1">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <span className="text-[17px] font-semibold text-ink">{it.analysis.debt.name}</span>
                        <span className="text-[17px] font-bold tabular-nums text-ink">{tl(it.paid)}</span>
                      </div>
                      <div className="text-[14px] text-ink-3">
                        {TYPE_LABELS[it.analysis.debt.type]} · aylık faiz {pct(it.analysis.monthlyRate)}
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-2 text-[14px]">
                        {it.full ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-[#e9f7e9] px-1.5 py-0.5 font-semibold text-[#0a8a0a]">
                            <Icon name="check" className="h-4 w-4" /> Tamamen kapanır
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-md bg-[#fff6dd] px-1.5 py-0.5 font-semibold text-[#9a6a00]">
                            <Icon name="clock" className="h-4 w-4" /> Kısmen ödenir, {tl(it.analysis.payoffCost - it.paid)} kalır
                          </span>
                        )}
                        {it.relief > 0.5 && <span className="text-ink-2">Ayda {tl(it.relief)} rahatlama</span>}
                        {it.monthsEarlier ? <span className="text-ink-2">{it.monthsEarlier} ay erken biter</span> : null}
                        <span className="text-ink-2">
                          Gerçek kazanç {tl(it.realSaving)}
                          <Info text={HELP.gercekKazanc} label="Gerçek kazanç" />
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
            {res.skipped.length > 0 && (
              <div className="mt-3">
                <Alert tone="info">
                  Para yetmediği için atlananlar: {res.skipped.map((a) => `${a.debt.name} (${tl(a.payoffCost)})`).join(', ')}. Taksitli kredilerde kısmi ödeme hesaplanmaz.
                </Alert>
              </div>
            )}
            {res.items.some((i) => i.realSaving < -0.5) && (
              <div className="mt-3">
                <Alert tone="warn">Eksi gerçek kazanç: o borcu erken kapatmak, parayı mevduatta tutmaktan daha az kazandırır.</Alert>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
