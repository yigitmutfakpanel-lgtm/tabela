import { useEffect, useRef, useState } from 'react';
import { Alert, Button, Card, Confirm, Field, Icon, NumberInput } from '../components/ui';
import { demoDebts } from '../lib/demo';
import { DECISION_LABELS, type Analysis } from '../lib/finance';
import { date, num, toISODate } from '../lib/format';
import { HELP } from '../lib/glossary';
import { normalizeData, useStore } from '../lib/store';
import { DEFAULT_SETTINGS, TYPE_LABELS, type Settings } from '../lib/types';

function download(name: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Excel'in Türkçe ayarına uygun CSV: noktalı virgül ayırıcı, virgül ondalık, UTF-8 BOM. */
export function toCSV(list: Analysis[]): string {
  const esc = (v: string) => (/[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const n2 = (v: number) => (isFinite(v) ? num(v, 2).replace('−', '-') : '');
  const head = ['Ad', 'Kurum', 'Tür', 'Aylık ödeme', 'Kalan taksit', 'Kalan toplam', 'Erken kapama', 'Erken ödeme ücreti', 'Nominal kazanç', 'Gerçek kazanç', 'Aylık efektif faiz (%)', 'Sonraki ödeme', 'Son ödeme', 'Karar', 'Uyarılar', 'Notlar'];
  const rows = list.map((a) => [
    a.debt.name,
    a.debt.institution,
    TYPE_LABELS[a.debt.type],
    n2(a.monthly),
    a.n === null ? 'Kapatana kadar' : String(a.n),
    n2(a.totalRemaining),
    n2(a.payoff),
    n2(a.fee),
    n2(a.nominalSaving),
    n2(a.realSaving),
    n2(a.monthlyRate * 100),
    date(a.nextDate),
    a.lastDate ? date(a.lastDate) : 'Kapatana kadar',
    DECISION_LABELS[a.decision],
    a.warnings.join(' / '),
    a.debt.notes ?? '',
  ]);
  return '﻿' + [head, ...rows].map((r) => r.map((c) => esc(String(c))).join(';')).join('\r\n');
}

interface BIPEvent extends Event {
  prompt: () => Promise<void>;
}

const PCT_FIELDS: { key: keyof Settings; label: string; info: string }[] = [
  { key: 'altReturn', label: 'Alternatif getiri (aylık net mevduat)', info: HELP.alternatifGetiri },
  { key: 'kmhRate', label: 'KMH yasal azami aylık faiz', info: HELP.kmhOran },
  { key: 'tax', label: 'KKDF + BSMV (faize eklenen vergi)', info: HELP.vergi },
  { key: 'cardRate', label: 'Kredi kartı aylık faiz', info: HELP.kartFaiz },
  { key: 'inflation', label: 'Yıllık enflasyon', info: HELP.enflasyon },
];

export function Ayarlar({ list, toast }: { list: Analysis[]; toast: (m: string) => void }) {
  const { data, setSettings, replaceAll, clearAll, saveError } = useStore();
  const s = data.settings;
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirm, setConfirm] = useState<null | 'clear' | 'demo' | { restore: ReturnType<typeof normalizeData> }>(null);
  const [importError, setImportError] = useState('');
  const [installEvt, setInstallEvt] = useState<BIPEvent | null>(null);

  useEffect(() => {
    const h = (e: Event) => {
      e.preventDefault();
      setInstallEvt(e as BIPEvent);
    };
    window.addEventListener('beforeinstallprompt', h);
    return () => window.removeEventListener('beforeinstallprompt', h);
  }, []);

  const setPct = (k: keyof Settings, v: number | undefined) => {
    if (v === undefined || v < 0) return;
    setSettings({ ...s, [k]: v / 100 });
  };

  const loadDemo = () => {
    replaceAll({ ...data, debts: demoDebts() });
    toast('Örnek veriler yüklendi');
  };

  const onFile = async (f: File | undefined) => {
    setImportError('');
    if (!f) return;
    try {
      const parsed = normalizeData(JSON.parse(await f.text()));
      setConfirm({ restore: parsed });
    } catch {
      setImportError('Bu dosya okunamadı. Borç Paneli\'nden alınmış bir yedek (.json) seçin.');
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const isDefault = (Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[]).every((k) => Math.abs(s[k] - DEFAULT_SETTINGS[k]) < 1e-12);
  const standalone = typeof window !== 'undefined' && window.matchMedia?.('(display-mode: standalone)').matches;

  return (
    <div className="space-y-4">
      <h1 className="text-[26px] font-bold text-ink">Ayarlar</h1>
      {saveError && <Alert tone="bad">Veriler bu cihaza kaydedilemiyor (gizli sekme ya da dolu depolama olabilir). Yedek almayı unutmayın.</Alert>}

      <Card className="p-4">
        <h2 className="text-[19px] font-bold text-ink">Varsayımlar</h2>
        <p className="mt-1 text-[15px] text-ink-3">Hesaplar bu oranlarla yapılır. Bilmiyorsanız olduğu gibi bırakın.</p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {PCT_FIELDS.map((f) => (
            <Field key={f.key} label={f.label} info={f.info}>
              {(id) => <NumberInput id={id} value={+(s[f.key] * 100).toFixed(4)} onChange={(v) => setPct(f.key, v)} suffix="%" />}
            </Field>
          ))}
          <Field label="KMH analiz süresi" info={HELP.ufuk}>
            {(id) => (
              <NumberInput
                id={id}
                value={s.horizon}
                decimals={0}
                suffix="ay"
                onChange={(v) => v !== undefined && v >= 1 && v <= 120 && setSettings({ ...s, horizon: Math.round(v) })}
              />
            )}
          </Field>
        </div>
        {!isDefault && (
          <Button variant="ghost" className="mt-3" onClick={() => setSettings({ ...DEFAULT_SETTINGS })}>
            Varsayılan değerlere dön
          </Button>
        )}
      </Card>

      <Card className="p-4">
        <h2 className="text-[19px] font-bold text-ink">Yedekleme</h2>
        <p className="mt-1 text-[15px] text-ink-3">
          Veriler yalnız bu cihazda durur. Telefon değişirse ya da tarayıcı verisi silinirse kaybolur; arada bir yedek alın.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Button variant="secondary" onClick={() => download(`borc-paneli-yedek-${toISODate(new Date())}.json`, JSON.stringify(data, null, 2), 'application/json')}>
            <Icon name="download" /> Yedek al (JSON)
          </Button>
          <Button variant="secondary" onClick={() => fileRef.current?.click()}>
            <Icon name="upload" /> Yedeği geri yükle
          </Button>
          <Button variant="secondary" disabled={!list.length} onClick={() => download(`borclar-${toISODate(new Date())}.csv`, toCSV(list), 'text/csv;charset=utf-8')}>
            <Icon name="download" /> Tabloyu indir (CSV)
          </Button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
        {importError && (
          <div className="mt-3">
            <Alert tone="bad">{importError}</Alert>
          </div>
        )}
      </Card>

      <Card className="p-4">
        <h2 className="text-[19px] font-bold text-ink">Deneme ve sıfırlama</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Button variant="secondary" onClick={() => (data.debts.length ? setConfirm('demo') : loadDemo())}>
            Örnek verileri yükle
          </Button>
          <Button variant="danger" disabled={!data.debts.length && isDefault} onClick={() => setConfirm('clear')}>
            <Icon name="trash" /> Tüm verileri sil
          </Button>
        </div>
      </Card>

      <Card className="p-4">
        <h2 className="flex items-center gap-2 text-[19px] font-bold text-ink">
          <Icon name="phone" /> Ana ekrana ekle
        </h2>
        {standalone ? (
          <p className="mt-2 text-[16px] text-ink-2">Uygulama ana ekrandan açıldı. İnternet olmadan da çalışır.</p>
        ) : (
          <>
            {installEvt && (
              <Button className="mt-3 w-full sm:w-auto" onClick={() => installEvt.prompt().then(() => setInstallEvt(null))}>
                <Icon name="download" /> Ana ekrana ekle
              </Button>
            )}
            <div className="mt-3 grid gap-3 text-[16px] leading-snug text-ink-2 md:grid-cols-2">
              <div>
                <p className="font-semibold text-ink">iPhone (Safari)</p>
                <ol className="mt-1 list-decimal space-y-0.5 pl-5">
                  <li>Alttaki paylaş düğmesine (kare ve yukarı ok) dokunun.</li>
                  <li>"Ana Ekrana Ekle"yi seçin.</li>
                  <li>Sağ üstte "Ekle"ye dokunun.</li>
                </ol>
              </div>
              <div>
                <p className="font-semibold text-ink">Android (Chrome)</p>
                <ol className="mt-1 list-decimal space-y-0.5 pl-5">
                  <li>Sağ üstteki üç noktaya dokunun.</li>
                  <li>"Ana ekrana ekle" ya da "Uygulamayı yükle"yi seçin.</li>
                  <li>"Yükle"ye dokunun.</li>
                </ol>
              </div>
            </div>
          </>
        )}
      </Card>

      <Card className="p-4 text-[15px] leading-snug text-ink-3">
        <p>
          <strong className="text-ink">Gizlilik:</strong> Giriş yok, sunucu yok, izleme yok. Girdiğiniz her şey yalnız bu cihazın tarayıcısında saklanır ve hiçbir yere gönderilmez.
        </p>
      </Card>

      {confirm === 'clear' && (
        <Confirm
          title="Tüm veriler silinsin mi?"
          message="Bütün borçlar ve ayarlar bu cihazdan kalıcı olarak silinecek. Bu işlem geri alınamaz. Gerekirse önce yedek alın."
          confirmLabel="Evet, hepsini sil"
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            clearAll();
            setConfirm(null);
            toast('Tüm veriler silindi');
          }}
        />
      )}
      {confirm === 'demo' && (
        <Confirm
          title="Örnek veriler yüklensin mi?"
          message={`Kayıtlı ${data.debts.length} borcunuz örnek verilerle değiştirilecek. Kendi verilerinizi korumak için önce yedek alın.`}
          confirmLabel="Değiştir"
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            loadDemo();
            setConfirm(null);
          }}
        />
      )}
      {confirm && typeof confirm === 'object' && (
        <Confirm
          title="Yedek geri yüklensin mi?"
          message={`Yedekteki ${confirm.restore.debts.length} borç ve ayarlar yüklenecek; bu cihazdaki mevcut veriler değiştirilecek.`}
          confirmLabel="Geri yükle"
          danger={false}
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            replaceAll(confirm.restore);
            setConfirm(null);
            toast('Yedek geri yüklendi');
          }}
        />
      )}
    </div>
  );
}
