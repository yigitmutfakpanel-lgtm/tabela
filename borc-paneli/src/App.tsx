import { useCallback, useEffect, useMemo, useState } from 'react';
import { Icon, Toast } from './components/ui';
import { analyzeAll, startOfDay, summarize } from './lib/finance';
import { useStore } from './lib/store';
import { Ayarlar } from './screens/Ayarlar';
import { Borclar } from './screens/Borclar';
import { DebtForm } from './screens/DebtForm';
import { ElimdePara } from './screens/ElimdePara';
import { Panel } from './screens/Panel';
import { Plan } from './screens/Plan';

const TABS = [
  { id: 'panel', label: 'Panel', icon: 'panel' },
  { id: 'borclar', label: 'Borçlar', icon: 'list' },
  { id: 'plan', label: 'Ödeme planı', short: 'Plan', icon: 'calendar' },
  { id: 'para', label: 'Elimde para var', short: 'Elimde para', icon: 'wallet' },
  { id: 'ayarlar', label: 'Ayarlar', icon: 'gear' },
] as const;
type TabId = (typeof TABS)[number]['id'];

function tabFromHash(): TabId {
  const h = location.hash.replace('#', '');
  return (TABS.find((t) => t.id === h)?.id ?? 'panel') as TabId;
}

function useToday(): Date {
  const [today, setToday] = useState(() => startOfDay(new Date()));
  useEffect(() => {
    const check = () => {
      const t = startOfDay(new Date());
      setToday((prev) => (prev.getTime() === t.getTime() ? prev : t));
    };
    document.addEventListener('visibilitychange', check);
    const iv = setInterval(check, 60_000);
    return () => {
      document.removeEventListener('visibilitychange', check);
      clearInterval(iv);
    };
  }, []);
  return today;
}

export default function App() {
  const { data, upsertDebt, deleteDebt } = useStore();
  const [tab, setTab] = useState<TabId>(tabFromHash);
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const [toastMsg, setToastMsg] = useState('');
  const [excludeKonut, setExcludeKonut] = useState(false);
  const today = useToday();

  useEffect(() => {
    const h = () => setTab(tabFromHash());
    window.addEventListener('hashchange', h);
    return () => window.removeEventListener('hashchange', h);
  }, []);

  const go = useCallback((t: string) => {
    location.hash = t;
    setTab(t as TabId);
    window.scrollTo({ top: 0 });
  }, []);

  const list = useMemo(() => analyzeAll(data.debts, data.settings, today), [data.debts, data.settings, today]);
  const summary = useMemo(() => summarize(list, data.settings, today), [list, data.settings, today]);
  const toast = useCallback((m: string) => setToastMsg(m), []);
  const clearToast = useCallback(() => setToastMsg(''), []);
  const editDebt = editing && editing !== 'new' ? data.debts.find((d) => d.id === editing) : undefined;

  return (
    <div className="min-h-[100dvh] bg-page lg:flex">
      {/* Geniş ekran: yan menü */}
      <nav aria-label="Ana menü" className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-line bg-white p-4 lg:flex">
        <div className="mb-6 flex items-center gap-2 px-2">
          <img src="icons/icon.svg" alt="" className="h-9 w-9" />
          <span className="text-[20px] font-bold text-ink">Borç Paneli</span>
        </div>
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => go(t.id)}
            aria-current={tab === t.id ? 'page' : undefined}
            className={`mb-1 flex min-h-[48px] items-center gap-3 rounded-card px-3 text-left text-[16px] font-semibold ${tab === t.id ? 'bg-[#eaf2fc] text-s1' : 'text-ink-2 hover:bg-page'}`}
          >
            <Icon name={t.icon} className="h-6 w-6" />
            {t.label}
          </button>
        ))}
        <div className="mt-auto px-2 text-[13px] leading-snug text-ink-3">Bilgi amaçlıdır, finansal danışmanlık değildir.</div>
      </nav>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 border-b border-line bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur lg:hidden">
          <div className="flex h-12 items-center gap-2 px-4">
            <img src="icons/icon.svg" alt="" className="h-7 w-7" />
            <span className="text-[18px] font-bold text-ink">Borç Paneli</span>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 pb-[calc(96px+env(safe-area-inset-bottom))] pt-4 lg:px-8 lg:pb-10 lg:pt-8">
          {tab === 'panel' && <Panel list={list} settings={data.settings} today={today} excludeKonut={excludeKonut} setExcludeKonut={setExcludeKonut} onGo={go} />}
          {tab === 'borclar' && <Borclar list={list} summary={summary} onAdd={() => setEditing('new')} onEdit={(id) => setEditing(id)} />}
          {tab === 'plan' && <Plan list={list} settings={data.settings} today={today} />}
          {tab === 'para' && <ElimdePara list={list} settings={data.settings} />}
          {tab === 'ayarlar' && <Ayarlar list={list} toast={toast} />}
          <footer className="mt-8 border-t border-line pt-4 text-center text-[14px] text-ink-3 lg:hidden">Bilgi amaçlıdır, finansal danışmanlık değildir.</footer>
          <footer className="mt-10 hidden text-center text-[13px] text-ink-3 lg:block">Bilgi amaçlıdır, finansal danışmanlık değildir.</footer>
        </main>
      </div>

      {/* Telefon: alt sekme çubuğu */}
      <nav aria-label="Ana menü" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="mx-auto grid max-w-xl grid-cols-5">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => go(t.id)}
              aria-current={tab === t.id ? 'page' : undefined}
              className={`flex min-h-[64px] flex-col items-center justify-center gap-0.5 px-1 text-[12px] font-semibold leading-tight ${tab === t.id ? 'text-s1' : 'text-ink-3'}`}
            >
              <span className={`flex h-8 w-14 items-center justify-center rounded-full ${tab === t.id ? 'bg-[#eaf2fc]' : ''}`}>
                <Icon name={t.icon} className="h-6 w-6" />
              </span>
              <span className="text-center">{'short' in t ? t.short : t.label}</span>
            </button>
          ))}
        </div>
      </nav>

      {editing && (
        <DebtForm
          key={editing}
          initial={editDebt}
          onClose={() => setEditing(null)}
          onSave={(d) => {
            upsertDebt(d);
            setEditing(null);
            toast(editDebt ? 'Değişiklikler kaydedildi' : 'Borç eklendi');
          }}
          onDelete={(id) => {
            deleteDebt(id);
            setEditing(null);
            toast('Borç silindi');
          }}
        />
      )}
      {toastMsg && <Toast message={toastMsg} onDone={clearToast} />}
    </div>
  );
}
