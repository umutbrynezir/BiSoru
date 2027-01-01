'use client';
import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowClockwise,
  ArrowLeft,
  ChartBar,
  CheckCircle,
  Clock,
  Cpu,
  Database,
  Key,
  ListBullets,
  LockSimple,
  Plus,
  Pulse,
  SlidersHorizontal,
  SpinnerGap,
  Trash,
} from '@phosphor-icons/react';
import { api, demoMode, mutate, useApi } from '@/lib/api';
import { Button, Check, cx, Dialog, Field, IconButton, LoadError, Select, Skeleton, toast, toastError } from '@/ui';

type Config = { keyId: string | null; model: string; maxTokens: number; timeout: number };
type Credential = { id: string; name: string; calls: number; last: string | null; createdAt: string | null };
type Call = {
  id: string;
  task: string;
  keyId: string | null;
  createdAt: string;
  model: string;
  success: boolean;
  elapsed: number;
  input: number | null;
  output: number | null;
  reason: string | null;
};
type Dashboard = {
  installed: boolean;
  localModels: string[];
  localRef: string | null;
  config: Config;
  keys: Credential[];
  latest: Call[];
  models: {
    model: string;
    success: boolean;
    _count: number;
    _sum: { elapsed: number; input: number | null; output: number | null };
  }[];
  tasks: { task: string; _count: number }[];
  series: { day: string; ok: number; failed: number }[];
};
type Modal = { type: 'add' } | { type: 'model'; key?: string } | { type: 'remove'; key: Credential };
const tabs = [
  ['summary', 'Genel bakış', ChartBar],
  ['keys', 'Anahtarlar', Key],
  ['history', 'İstekler', Pulse],
  ['log', 'İşlem günlüğü', ListBullets],
] as const;
const box = 'rounded-3xl border border-line bg-surface p-5 sm:p-6';
const fmt = (n: number) => n.toLocaleString('tr-TR');
const time = (ms: number) =>
  ms < 1000 ? Math.round(ms) + ' ms' : (ms / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' sn';
const stamp = (s: string) =>
  new Date(s).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Istanbul' });

export function ApiManager() {
  const [days, setDays] = useState(7);
  const [tab, setTab] = useState<string>('summary');
  const [modal, open] = useState<Modal | null>(null);
  useEffect(() => {
    if (window.location.hash === '#model') open({ type: 'model' });
  }, []);
  const {
    data,
    error,
    mutate: reload,
    isValidating,
  } = useApi<Dashboard>('/admin/ai?days=' + days, { refreshInterval: 30000, keepPreviousData: true });
  const refresh = () => {
    void reload();
    void mutate('/admin/api-keys');
    void mutate('/ai/status');
  };
  if (error) return <LoadError error={error} retry={refresh} />;
  if (!data) return <Skeleton rows={6} />;
  const { config, keys } = data;
  const active = keys.find((k) => k.id === config.keyId);
  const ready = config.keyId ? !!active : data.installed;
  return (
    <div className="grid gap-4 sm:gap-5">
      <div className="flex items-center justify-between">
        <Link href="/yonetim" className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-link">
          <ArrowLeft />
          Yönetim paneli
        </Link>
        {demoMode && (
          <Button
            small
            variant="ghost"
            onClick={() =>
              api('POST', '/auth/demo-access', { lock: true })
                .then(() => location.reload())
                .catch(toastError)
            }
          >
            <LockSimple /> Paneli kilitle
          </Button>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="max-sm:text-[1.65rem]">API yönetimi</h1>
        <div className="flex items-center gap-2">
          <IconButton className="max-sm:hidden" label="Yenile" onClick={refresh}>
            <ArrowClockwise size={20} className={isValidating ? 'animate-spin' : ''} />
          </IconButton>
          <Button className="max-sm:px-3 max-sm:text-sm" onClick={() => open({ type: 'add' })}>
            <Plus weight="bold" />
            Anahtar ekle
          </Button>
        </div>
      </div>
      <section className="night flex flex-wrap items-center justify-between gap-3 rounded-3xl p-5 !shadow-lift sm:p-8">
        <svg
          aria-hidden
          viewBox="0 0 600 180"
          preserveAspectRatio="none"
          className="pointer-events-none !absolute inset-y-0 right-0 h-full w-[60%] opacity-25 sm:opacity-50"
        >
          {Array.from({ length: 23 }, (_, i) => (
            <path
              key={i}
              d={
                'M0 ' +
                (120 + i * 4) +
                ' C180 ' +
                (190 - i * 7) +
                ' 250 ' +
                (-140 + i * 10) +
                ' 410 ' +
                (90 + i * 5) +
                ' S650 80 690 0'
              }
              fill="none"
              stroke={i % 4 === 0 ? '#79e3ff' : '#4882f7'}
              strokeOpacity={0.28 + i * 0.018}
              strokeWidth="1.1"
            />
          ))}
        </svg>
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm font-semibold text-blue-100">
            <Cpu size={21} weight="duotone" />
            {config.keyId ? 'OpenAI' : 'Yerel model'}
            <span className={cx('ml-2 size-2 rounded-full', ready ? 'bg-emerald-300' : 'bg-amber-300')} />
            {!ready ? 'Ayar gerekli' : config.keyId ? 'Seçili' : data.localRef ? 'Çalışıyor' : 'Hazır'}
          </div>
          <h2 className="my-2 text-2xl break-all tracking-tight sm:text-3xl">{config.model}</h2>
          <p className="text-sm break-words text-blue-100">
            {active ? active.name + ' · ' : ''}
            {fmt(config.maxTokens)} token sınırı · {config.timeout} sn zaman aşımı
          </p>
        </div>
        <Button variant="secondary" className="!bg-white !text-slate-900" onClick={() => open({ type: 'model' })}>
          <SlidersHorizontal size={18} />
          Modeli düzenle
        </Button>
      </section>
      <nav aria-label="API bölümleri" className="grid grid-cols-2 gap-x-3 border-b border-line sm:flex sm:flex-wrap sm:gap-x-5">
        {tabs.map(([k, label, Icon]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            aria-current={k === tab ? 'page' : undefined}
            className={cx(
              'flex min-h-11 items-center justify-center gap-2 border-b-2 text-sm font-semibold',
              k === tab ? 'border-primary text-link' : 'border-transparent text-muted hover:text-ink',
            )}
          >
            <Icon size={18} />
            {label}
            {k === 'keys' && <span className="rounded-lg bg-sunken px-2 text-xs">{keys.length}</span>}
          </button>
        ))}
      </nav>
      {tab !== 'log' && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="max-sm:text-lg">
            {tab === 'summary' ? 'İstatistikler' : tab === 'keys' ? 'OpenAI anahtarları' : 'İstek geçmişi'}
          </h2>
          <div className="flex rounded-full border border-line bg-surface p-1">
            {[7, 30].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={days === n}
                onClick={() => setDays(n)}
                className={cx(
                  'rounded-full px-2 py-1.5 text-sm font-semibold sm:px-4',
                  days === n ? 'bg-tint text-link' : 'text-muted',
                )}
              >
                {n} gün
              </button>
            ))}
          </div>
        </div>
      )}
      {tab === 'summary' && <Stats data={data} />}
      {tab === 'keys' && <Credentials data={data} open={open} />}
      {tab === 'history' && <History data={data} />}
      {tab === 'log' && <Events />}
      {modal && (
        <Manage
          modal={modal}
          data={data}
          close={() => open(null)}
          done={() => {
            if (modal.type === 'add') setTab('keys');
            open(null);
            refresh();
          }}
        />
      )}
    </div>
  );
}

function Stats({ data }: { data: Dashboard }) {
  const { series, models, tasks } = data;
  const [focus, setFocus] = useState<string>();
  const selected = series.find((s) => s.day === focus) ?? series[series.length - 1];
  const total = series.reduce((n, r) => n + r.ok + r.failed, 0);
  const failed = series.reduce((n, r) => n + r.failed, 0);
  const max = Math.max(1, ...series.map((r) => r.ok + r.failed));
  const tokenSum = (side: 'input' | 'output') => models.reduce((n, r) => n + (r._sum[side] ?? 0), 0);
  const tracked = models.some((r) => r._sum.input !== null || r._sum.output !== null);
  const elapsed = models.reduce((n, r) => n + r._sum.elapsed, 0);
  const breakdown = [...new Set(models.map((m) => m.model))];
  return (
    <>
      <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {(
          [
            ['Toplam istek', fmt(total), breakdown.length + ' model', Pulse, 'text-link'],
            [
              'Başarı oranı',
              total ? '%' + (((total - failed) * 100) / total).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) : '—',
              fmt(failed) + ' hata',
              CheckCircle,
              'text-ok-ink',
            ],
            ['Ort. süre', total ? time(elapsed / total) : '—', 'Tüm istekler', Clock, 'text-violet-600 dark:text-violet-300'],
            [
              'Toplam token',
              tracked ? fmt(tokenSum('input') + tokenSum('output')) : '—',
              tracked ? fmt(tokenSum('input')) + ' giriş · ' + fmt(tokenSum('output')) + ' çıkış' : 'Veri bildirilmedi',
              Database,
              'text-amber-700 dark:text-amber-300',
            ],
          ] as const
        ).map(([title, value, detail, Icon, color]) => (
          <div key={title} className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
            <dt className="flex items-center justify-between gap-1 text-sm font-medium text-muted">
              {title}
              <Icon size={21} weight="duotone" className={color} />
            </dt>
            <dd className="figure mt-3 text-2xl break-all sm:text-3xl">{value}</dd>
            <dd className="mt-1 text-xs text-muted">{detail}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <section className={box}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2>Günlük istekler</h2>
            <span className="text-sm text-muted">En yüksek {Math.max(0, ...series.map((s) => s.ok + s.failed))}</span>
          </div>
          <div className="mt-6 flex h-40 items-end gap-0.5 border-b border-line bg-[linear-gradient(to_bottom,var(--line)_1px,transparent_1px)] bg-size-[100%_25%]">
            {series.map((s) => (
              <button
                type="button"
                key={s.day}
                aria-label={s.day + ' · ' + s.ok + ' başarılı, ' + s.failed + ' hata'}
                onMouseEnter={() => setFocus(s.day)}
                onFocus={() => setFocus(s.day)}
                onClick={() => setFocus(s.day)}
                className={cx(
                  'flex h-full min-w-0 flex-1 flex-col items-center justify-end rounded-t-lg',
                  selected === s && 'bg-tint/50',
                )}
              >
                <span className="w-4/5 max-w-8 rounded-t-md bg-bad" style={{ height: (s.failed / max) * 93 + '%' }} />
                <span
                  className={cx('w-4/5 max-w-8 bg-primary', !s.failed && 'rounded-t-md')}
                  style={{ height: (s.ok / max) * 93 + '%' }}
                />
              </button>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-xs text-muted">
            {series
              .filter((s, i) => series.length === 7 || i % 6 === 0 || i === 29)
              .map((s) => (
                <span key={s.day}>{s.day.slice(5).split('-').reverse().join('.')}</span>
              ))}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3 text-sm">
            <strong>{selected.day.split('-').reverse().join('.')}</strong>
            <span className="flex items-center gap-2">
              <i className="size-2.5 rounded-full bg-primary" />
              {selected.ok} başarılı
            </span>
            <span className="flex items-center gap-2">
              <i className="size-2.5 rounded-full bg-bad" />
              {selected.failed} hata
            </span>
          </div>
        </section>
        <section className={box}>
          <h2>Özellik kullanımı</h2>
          {!tasks.length && <p className="mt-5 text-muted">Bu dönemde istek yok.</p>}
          <ul className="mt-5 grid max-h-60 gap-4 overflow-auto">
            {tasks.map((t) => (
              <li key={t.task}>
                <div className="mb-2 flex justify-between gap-3 text-sm font-medium">
                  <span>{t.task}</span>
                  {fmt(t._count)}
                </div>
                <div className="h-2 rounded-full bg-sunken">
                  <div className="h-full rounded-full bg-primary" style={{ width: (t._count / total) * 100 + '%' }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <section className={box}>
        <h2>Model performansı</h2>
        {breakdown.map((model) => {
          const rows = models.filter((r) => r.model === model);
          const n = rows.reduce((s, r) => s + r._count, 0);
          return (
            <div key={model} className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-4 text-sm text-muted">
              <b className="mr-auto break-all text-ink">{model}</b>
              <span>{fmt(n)} istek</span>
              <span>{fmt(rows.find((r) => !r.success)?._count ?? 0)} hata</span>
              <span>Ort. {time(rows.reduce((s, r) => s + r._sum.elapsed, 0) / n)}</span>
            </div>
          );
        })}
        <p className="mt-4 text-xs text-muted">
          Yalnızca BiSoru üzerinden yapılan model istekleri sayılır. Token toplamı, kullanım bilgisi dönen yanıtları kapsar. Tarihler
          Türkiye saatine göredir.
        </p>
      </section>
    </>
  );
}

function Credentials({ data, open }: { data: Dashboard; open: (m: Modal) => void }) {
  const [testing, setTesting] = useState('');
  const [result, setResult] = useState<{ id: string; message: string; error: boolean }>();
  async function test(id: string) {
    setTesting(id);
    setResult(undefined);
    try {
      const { models } = await api<{ models: string[] }>('POST', '/admin/ai/keys/' + id + '/test');
      setResult({
        id,
        error: false,
        message: 'Bağlantı başarılı. Listede ' + models.length + ' GPT modeli bulundu. Model uyumluluğu ayrıca değişebilir.',
      });
    } catch (e) {
      setResult({ id, error: true, message: (e as Error).message });
    } finally {
      setTesting('');
    }
  }
  return (
    <section className={box}>
      {!data.keys.length && (
        <div className="grid justify-items-center gap-3 py-7 text-center">
          <Key size={40} weight="duotone" className="text-link" />
          <h2>Henüz anahtar eklenmedi</h2>
          <p className="max-w-md text-sm text-muted">
            OpenAI kullanmak için bir proje anahtarı ekle. Yerel model anahtar gerektirmez.
          </p>
          <Button variant="secondary" onClick={() => open({ type: 'add' })}>
            İlk anahtarı ekle
          </Button>
        </div>
      )}
      <ul className="divide-y divide-line">
        {data.keys.map((k) => (
          <li key={k.id} className="flex flex-wrap items-center gap-4 py-5 first:pt-0">
            <div className="min-w-0 flex-1 basis-60">
              <div className="flex flex-wrap items-center gap-2">
                <Key size={20} className="text-link" />
                <strong className="break-all">{k.name}</strong>
                {k.id === data.config.keyId && (
                  <span className="rounded-full bg-mint px-2 text-xs font-semibold text-ok-ink">Etkin</span>
                )}
              </div>
              <p className="mt-2 text-sm text-muted">{k.createdAt ? 'Eklenme · ' + stamp(k.createdAt) : 'Sunucu ortam değişkeni'}</p>
              <p className="text-sm text-muted">
                {fmt(k.calls)} istek {k.last && '· Son kullanım ' + stamp(k.last)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button small variant="secondary" disabled={!!testing} onClick={() => test(k.id)}>
                {testing === k.id && <SpinnerGap className="animate-spin" />}Bağlantıyı test et
              </Button>
              <Button small onClick={() => open({ type: 'model', key: k.id })}>
                {k.id === data.config.keyId ? 'Modeli seç' : 'Kullan'}
              </Button>
              {k.id !== 'env' && (
                <IconButton
                  label={k.name + ' anahtarını kaldır'}
                  className="text-bad-ink"
                  onClick={() => open({ type: 'remove', key: k })}
                >
                  <Trash size={20} />
                </IconButton>
              )}
            </div>
            {result?.id === k.id && (
              <p role="status" className={cx('basis-full text-sm', result.error ? 'text-bad-ink' : 'text-ok-ink')}>
                {result.message}
              </p>
            )}
          </li>
        ))}
      </ul>
      <p className="border-t border-line pt-4 text-sm text-muted">
        Test, OpenAI model listesine erişimi kontrol eder. Ortam değişkeniyle tanımlanan anahtarlar sunucudan yönetilir.
      </p>
    </section>
  );
}

function Manage({ modal, data, close, done }: { modal: Modal; data: Dashboard; close: () => void; done: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [provider, setProvider] = useState((modal.type === 'model' && modal.key) || data.config.keyId ? 'openai' : 'local');
  const [keyId, setKey] = useState((modal.type === 'model' && modal.key) || data.config.keyId || data.keys[0]?.id || '');
  const [model, setModel] = useState(data.config.keyId ? data.config.model : 'gpt-4.1-mini');
  const localModels = data.localModels ?? (data.installed ? ['Qwen3.5-4B'] : []);
  const [local, setLocal] = useState(localModels.includes(data.config.model) ? data.config.model : (localModels.at(-1) ?? ''));
  const [options, setOptions] = useState<string[]>([]);
  const [listing, setListing] = useState(false);
  async function list() {
    setListing(true);
    setError('');
    try {
      const result = await api<{ models: string[] }>('POST', '/admin/ai/keys/' + keyId + '/test');
      setOptions(result.models);
      if (!result.models.length) setError('Listede uygun GPT modeli bulunamadı.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setListing(false);
    }
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setBusy(true);
    const form = new FormData(e.currentTarget);
    try {
      if (modal.type === 'add') {
        await api('POST', '/admin/ai/keys', { name: form.get('name'), value: form.get('value') });
        toast('Anahtar kaydedildi. Model değişmedi.');
      } else if (modal.type === 'remove') {
        await api('DELETE', '/admin/ai/keys/' + modal.key.id);
        toast('Anahtar BiSoru’dan kaldırıldı');
      } else {
        await api('PUT', '/admin/ai/settings', {
          model: provider === 'local' ? local : model.trim(),
          keyId: provider === 'local' ? null : keyId,
          maxTokens: Number(form.get('maxTokens')),
          timeout: Number(form.get('timeout')),
        });
        toast('Model ayarları kaydedildi');
      }
      done();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }
  return (
    <Dialog
      title={modal.type === 'add' ? 'OpenAI anahtarı ekle' : modal.type === 'model' ? 'Modeli düzenle' : 'Anahtarı kaldır'}
      onClose={() => {
        if (!busy) close();
      }}
    >
      <form className="grid gap-4" onSubmit={submit} autoComplete="off">
        {modal.type === 'add' && (
          <>
            <Field label="Anahtar adı">
              {(p) => <input {...p} name="name" placeholder="Örn. Ders asistanı" required minLength={2} maxLength={40} />}
            </Field>
            <Field label="API anahtarı" hint="Kaydedildikten sonra anahtarın değeri tekrar gösterilmez.">
              {(p) => (
                <input
                  {...p}
                  name="value"
                  type="password"
                  autoComplete="new-password"
                  placeholder="sk-…"
                  required
                  minLength={19}
                  maxLength={513}
                  spellCheck={false}
                />
              )}
            </Field>
            <p className="rounded-2xl bg-sunken p-4 text-sm text-muted">
              Anahtar sunucuda şifreli saklanır. Kullanıma başlamak için kaydettikten sonra bir model seç.
            </p>
          </>
        )}
        {modal.type === 'remove' && (
          <>
            <p>
              <b className="break-all">{modal.key.name}</b> BiSoru’dan kaldırılacak. OpenAI hesabındaki anahtar geçerli kalır.
            </p>
            {modal.key.id === data.config.keyId && (
              <p className="rounded-2xl bg-sunken p-4 text-sm">Bu anahtar etkin. Yeni istekler yerel modele yönlendirilecek.</p>
            )}
          </>
        )}
        {modal.type === 'model' && (
          <>
            <p className="text-sm text-muted">
              Bu seçim site genelinde yeni yapay zekâ isteklerine uygulanır. Mevcut sorular değişmez.
            </p>
            <Field label="Sağlayıcı">
              {(p) => (
                <Select
                  {...p}
                  options={{ local: 'Yerel model', openai: 'OpenAI' }}
                  value={provider}
                  onChange={(e) => {
                    setProvider(e.target.value);
                    setError('');
                  }}
                />
              )}
            </Field>
            {provider === 'local' ? (
              localModels.length ? (
                <Field label="Yerel model" hint="Modeller bu bilgisayarda çalışır. Değiştirdiğinde yeni model ilk istekte yüklenir.">
                  {(p) => (
                    <Select
                      {...p}
                      options={Object.fromEntries(
                        localModels.map((name) => [name, name + (name === 'Qwen3.5-9B' ? ' · Yüksek kalite' : ' · Hızlı')]),
                      )}
                      value={local}
                      onChange={(e) => setLocal(e.target.value)}
                    />
                  )}
                </Field>
              ) : (
                <p className="text-sm text-muted">Kurulu yerel model bulunamadı.</p>
              )
            ) : !data.keys.length ? (
              <p className="text-sm text-muted">Önce Anahtarlar bölümünden bir OpenAI anahtarı ekle.</p>
            ) : (
              <>
                <Field label="API anahtarı">
                  {(p) => (
                    <Select
                      {...p}
                      disabled={listing}
                      options={Object.fromEntries(data.keys.map((k) => [k.id, k.name]))}
                      value={keyId}
                      onChange={(e) => {
                        setKey(e.target.value);
                        setOptions([]);
                        setError('');
                      }}
                    />
                  )}
                </Field>
                <Field
                  label="Model kimliği"
                  hint="Chat Completions uyumlu bir GPT modeli seç. Görseller ve testler için model desteği gerekir."
                >
                  {(p) => (
                    <input
                      {...p}
                      value={model}
                      onChange={(e) => setModel(e.target.value)}
                      required
                      pattern="gpt-[a-z0-9][a-z0-9.\-]{0,70}"
                      maxLength={75}
                      placeholder="gpt-4.1-mini"
                    />
                  )}
                </Field>
                {options.length ? (
                  <Select
                    aria-label="Hesaptaki modeller"
                    empty="Hesaptan bir model seç"
                    value={options.includes(model) ? model : ''}
                    onChange={(e) => setModel(e.target.value)}
                    options={options}
                  />
                ) : (
                  <Button small variant="secondary" busy={listing} onClick={list}>
                    {listing && <SpinnerGap className="animate-spin" />}Hesaptaki modelleri getir
                  </Button>
                )}
              </>
            )}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Yanıt sınırı" hint="256–8.192 token">
                {(p) => (
                  <input {...p} name="maxTokens" required type="number" min={256} max={8192} defaultValue={data.config.maxTokens} />
                )}
              </Field>
              <Field label="Zaman aşımı" hint="15–300 saniye">
                {(p) => <input {...p} name="timeout" required type="number" min={15} max={300} defaultValue={data.config.timeout} />}
              </Field>
            </div>
            {provider === 'openai' && !!data.keys.length && (
              <Check required>
                Öğrencilerin soru, görsel ve ilgili çalışma bilgilerinin OpenAI’a gönderileceğini ve API kullanımının ücretli
                olabileceğini anlıyorum.
              </Check>
            )}
          </>
        )}
        {error && (
          <p role="alert" className="text-sm text-bad-ink">
            {error}
          </p>
        )}
        <div className="mt-1 flex flex-wrap justify-end gap-2">
          <Button variant="ghost" disabled={busy} onClick={close}>
            Vazgeç
          </Button>
          <Button
            type="submit"
            variant={modal.type === 'remove' ? 'danger' : 'primary'}
            busy={busy}
            disabled={
              listing ||
              (modal.type === 'model' &&
                (provider === 'openai' ? !data.keys.some((k) => k.id === keyId) : !localModels.includes(local)))
            }
          >
            {modal.type === 'add' ? 'Anahtarı kaydet' : modal.type === 'model' ? 'Ayarları kaydet' : 'Anahtarı kaldır'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function History({ data }: { data: Dashboard }) {
  const [filter, setFilter] = useState('all');
  const [model, setModel] = useState('');
  const rows = data.latest.filter((c) => (filter === 'all' || c.success === (filter === 'ok')) && (!model || c.model === model));
  return (
    <section className={box}>
      <div className="flex flex-wrap gap-3">
        <Select
          className="max-w-56"
          aria-label="İstek sonucu"
          options={{ all: 'Tüm sonuçlar', ok: 'Başarılı', fail: 'Hatalı' }}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <Select
          className="max-w-64"
          aria-label="Model filtresi"
          empty="Tüm modeller"
          options={[...new Set(data.latest.map((c) => c.model))]}
          value={model}
          onChange={(e) => setModel(e.target.value)}
        />
      </div>
      <p className="my-4 text-sm text-muted">
        Seçilen dönemin son 100 isteği içinde {rows.length} sonuç. Soru ve yanıt metinleri saklanmaz.
      </p>
      <ul className="divide-y divide-line">
        {rows.map((c) => (
          <li key={c.id} className="grid gap-2 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong>
                {c.task}{' '}
                <span className={cx('ml-1 text-sm', c.success ? 'text-ok-ink' : 'text-bad-ink')}>
                  {c.success ? 'Başarılı' : 'Hata'}
                </span>
              </strong>
              <time className="text-sm text-muted">{stamp(c.createdAt)}</time>
            </div>
            <p className="text-sm break-words text-muted">
              {c.model} · {c.keyId ? (data.keys.find((k) => k.id === c.keyId)?.name ?? 'Kaldırılan anahtar') : 'Yerel'} ·{' '}
              {time(c.elapsed)} ·{' '}
              {c.input === null && c.output === null
                ? 'Token bilgisi yok'
                : (c.input ?? '—') + ' giriş / ' + (c.output ?? '—') + ' çıkış'}
            </p>
            {c.reason && <p className="text-sm text-bad-ink">{c.reason}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
const names: Record<string, string> = {
  kontrol: 'Yapılandırma kontrolü',
  olustu: 'Geçici anahtar oluşturuldu',
  kapandi: 'Kapatıldı',
  basarili: 'Başarılı',
  hata: 'Hata',
  eklendi: 'Anahtar eklendi',
  kaldirildi: 'Anahtar kaldırıldı',
  test: 'Bağlantı testi',
  ayar: 'Model ayarları değişti',
};
function Events() {
  const {
    data,
    error,
    mutate: reload,
  } = useApi<{ items: { id: string; action: string; target: string; detail: string; createdAt: string; actor: string }[] }>(
    '/admin/api-keys',
    { refreshInterval: 30000 },
  );
  if (error) return <LoadError error={error} retry={() => reload()} />;
  if (!data) return <Skeleton />;
  return (
    <section className={box}>
      <h2>Son 100 işlem</h2>
      <ul className="mt-3 divide-y divide-line">
        {data.items.map((i) => (
          <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-4 text-sm">
            <div className="min-w-0 break-words">
              <b>{names[i.action.slice(4)] ?? i.action}</b> · {i.target}
              <p className="mt-1 text-muted">
                {i.actor}
                {i.detail && ' · ' + i.detail}
              </p>
            </div>
            <time className="text-muted">{stamp(i.createdAt)}</time>
          </li>
        ))}
      </ul>
    </section>
  );
}
