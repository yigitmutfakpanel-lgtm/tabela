import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_SETTINGS, type Debt, type Settings } from './types';

const KEY = 'borc-paneli-v1';

export interface Data {
  version: 1;
  debts: Debt[];
  settings: Settings;
}

function emptyData(): Data {
  return { version: 1, debts: [], settings: { ...DEFAULT_SETTINGS } };
}

/** Yedek dosyasını ya da kayıtlı veriyi denetleyip düzeltir. Geçersizse hata fırlatır. */
export function normalizeData(raw: unknown): Data {
  if (!raw || typeof raw !== 'object') throw new Error('Dosya okunamadı');
  const r = raw as Partial<Data>;
  if (!Array.isArray(r.debts)) throw new Error('Dosyada borç listesi yok');
  const settings: Settings = { ...DEFAULT_SETTINGS };
  if (r.settings && typeof r.settings === 'object') {
    for (const k of Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[]) {
      const v = (r.settings as unknown as Record<string, unknown>)[k];
      if (typeof v === 'number' && isFinite(v)) settings[k] = v;
    }
  }
  const debts = r.debts
    .filter((d): d is Debt => !!d && typeof d === 'object' && typeof (d as Debt).type === 'string')
    .map((d) => ({ ...d, id: d.id || newId(), name: d.name || 'Adsız borç', institution: d.institution || '', paymentDay: d.paymentDay || 22 }));
  return { version: 1, debts, settings };
}

function load(): Data {
  try {
    const s = localStorage.getItem(KEY);
    if (s) return normalizeData(JSON.parse(s));
  } catch {
    /* bozuk ya da erişilemeyen kayıt: boş başla */
  }
  return emptyData();
}

export function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

interface Store {
  data: Data;
  saveError: boolean;
  upsertDebt: (d: Debt) => void;
  deleteDebt: (id: string) => void;
  setSettings: (s: Settings) => void;
  replaceAll: (d: Data) => void;
  clearAll: () => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data>(load);
  const [saveError, setSaveError] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      setSaveError(false);
    } catch {
      setSaveError(true);
    }
  }, [data]);

  const upsertDebt = useCallback((d: Debt) => {
    setData((prev) => {
      const i = prev.debts.findIndex((x) => x.id === d.id);
      const debts = [...prev.debts];
      if (i >= 0) debts[i] = d;
      else debts.push(d);
      return { ...prev, debts };
    });
  }, []);
  const deleteDebt = useCallback((id: string) => {
    setData((prev) => ({ ...prev, debts: prev.debts.filter((x) => x.id !== id) }));
  }, []);
  const setSettings = useCallback((s: Settings) => setData((prev) => ({ ...prev, settings: s })), []);
  const replaceAll = useCallback((d: Data) => setData(d), []);
  const clearAll = useCallback(() => setData(emptyData()), []);

  const value = useMemo(
    () => ({ data, saveError, upsertDebt, deleteDebt, setSettings, replaceAll, clearAll }),
    [data, saveError, upsertDebt, deleteDebt, setSettings, replaceAll, clearAll],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider eksik');
  return s;
}
