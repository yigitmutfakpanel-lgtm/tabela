import { useMemo, useState } from 'react';
import { Card, Icon, Info, Toggle } from '../components/ui';
import { buildSchedule, type Analysis } from '../lib/finance';
import { monthYear, tl } from '../lib/format';
import { HELP } from '../lib/glossary';
import type { Settings } from '../lib/types';
import { SERIES } from './Panel';

export function Plan({ list, settings, today }: { list: Analysis[]; settings: Settings; today: Date }) {
  const rows = useMemo(() => buildSchedule(list, settings, today), [list, settings, today]);
  // Uzun planlarda (ör. 7 yıllık ev kredisi) varsayılan olarak yalnız değişen aylar
  const [onlyChanges, setOnlyChanges] = useState(() => rows.length > 24);
  const hasKonut = rows.some((r) => r.konut > 0);
  const hasKmh = rows.some((r) => r.kmh > 0);
  const shown = onlyChanges ? rows.filter((r, i) => i === 0 || r.drop > 0 || r.ends.length > 0 || Math.abs(r.total - rows[i - 1].total) > 0.5) : rows;
  const grand = rows.reduce((s, r) => s + r.total, 0);

  return (
    <div className="space-y-4">
      <h1 className="text-[26px] font-bold text-ink">Ödeme planı</h1>
      {rows.length === 0 ? (
        <Card className="p-6 text-center text-[16px] text-ink-2">Plan için önce borç ekleyin.</Card>
      ) : (
        <>
          <Card className="p-4">
            <p className="text-[16px] leading-snug text-ink-2">
              Her ay ödenecek toplam tutar. Bir borç bittiğinde ödeme düşer; o aylar{' '}
              <span className="inline-flex items-center gap-1 rounded-md bg-[#e9f7e9] px-1.5 font-semibold text-[#0a8a0a]">
                <Icon name="down" className="h-4 w-4" /> yeşil
              </span>{' '}
              işaretlidir.
              {hasKmh && ` KMH faizi, kapatılmazsa ${settings.horizon} ay sürecek varsayımıyla eklenir.`}
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <Toggle checked={onlyChanges} onChange={setOnlyChanges} label="Yalnız değişen ayları göster" />
              <p className="text-[15px] text-ink-3">
                {rows.length} ay · toplam <strong className="tabular-nums text-ink">{tl(grand)}</strong>
              </p>
            </div>
          </Card>

          {/* Telefon: satır kartları */}
          <ol className="space-y-2 md:hidden">
            {shown.map((r) => (
              <li key={r.index} className={`rounded-card border p-3 ${r.drop > 0 ? 'border-[#0ca30c55] bg-[#f1faf1]' : 'border-line bg-white'}`}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[16px] font-semibold text-ink">{monthYear(r.date)}</span>
                  <span className="text-[19px] font-bold tabular-nums text-ink">{tl(r.total)}</span>
                </div>
                <div className="mt-1 flex flex-wrap gap-x-3 text-[14px] text-ink-3">
                  {hasKonut && <Part color={SERIES.konut} label="Konut" v={r.konut} />}
                  <Part color={SERIES.diger} label="Diğer" v={r.diger} />
                  {hasKmh && <Part color={SERIES.kmh} label="KMH faizi" v={r.kmh} />}
                </div>
                {r.drop > 0 && <Drop v={r.drop} />}
                {r.ends.length > 0 && <Ends names={r.ends} />}
              </li>
            ))}
          </ol>

          {/* Geniş ekran: tablo */}
          <Card className="hidden overflow-hidden md:block">
            <div className="max-h-[70vh] overflow-auto">
              <table className="w-full text-[15px]">
                <thead className="sticky top-0 bg-white text-left text-[14px] text-ink-3 shadow-[0_1px_0_#e4e6ea]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Ay</th>
                    {hasKonut && <th className="px-4 py-3 text-right font-semibold">Konut</th>}
                    <th className="px-4 py-3 text-right font-semibold">Diğer taksitler</th>
                    {hasKmh && (
                      <th className="px-4 py-3 text-right font-semibold">
                        KMH faizi <Info text={HELP.kmh} label="KMH" />
                      </th>
                    )}
                    <th className="px-4 py-3 text-right font-semibold">Toplam</th>
                    <th className="px-4 py-3 font-semibold">Değişiklik</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {shown.map((r) => (
                    <tr key={r.index} className={`border-t border-line ${r.drop > 0 ? 'bg-[#f1faf1]' : ''}`}>
                      <td className="whitespace-nowrap px-4 py-2.5 font-medium text-ink">{monthYear(r.date)}</td>
                      {hasKonut && <td className="px-4 py-2.5 text-right text-ink-2">{tl(r.konut)}</td>}
                      <td className="px-4 py-2.5 text-right text-ink-2">{tl(r.diger)}</td>
                      {hasKmh && <td className="px-4 py-2.5 text-right text-ink-2">{tl(r.kmh)}</td>}
                      <td className="px-4 py-2.5 text-right font-bold text-ink">{tl(r.total)}</td>
                      <td className="px-4 py-2.5">
                        {r.drop > 0 && <Drop v={r.drop} inline />}
                        {r.ends.length > 0 && <Ends names={r.ends} />}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

function Part({ color, label, v }: { color: string; label: string; v: number }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: color }} aria-hidden="true" />
      {label} <span className="tabular-nums text-ink-2">{tl(v)}</span>
    </span>
  );
}

function Drop({ v, inline }: { v: number; inline?: boolean }) {
  return (
    <span className={`${inline ? 'mr-2' : 'mt-1.5'} inline-flex items-center gap-1 rounded-md bg-[#e9f7e9] px-1.5 py-0.5 text-[14px] font-semibold text-[#0a8a0a]`}>
      <Icon name="down" className="h-4 w-4" />
      {tl(v)} azalıyor
    </span>
  );
}

function Ends({ names }: { names: string[] }) {
  return (
    <div className="mt-1 flex items-start gap-1 text-[14px] text-ink-2">
      <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-[#0a8a0a]" />
      <span>Son taksit: {names.join(', ')}</span>
    </div>
  );
}
