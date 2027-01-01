'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowFatUp, ArrowLeft, ArrowRight, BookOpenText, ChatCircleDots, CheckCircle, ClockCounterClockwise,
  Fire, Image as ImageIcon, Lightbulb, MagnifyingGlass, Plus, SlidersHorizontal, SquaresFour, X,
} from '@phosphor-icons/react';
import { FORUM_CATEGORIES } from '@bisoru/core';
import { useApi, useMe } from '@/lib/api';
import { ago, num } from '@/lib/format';
import type { ThreadRow } from '@/lib/types';
import { Button, Check, cx, Dialog, Field, LinkButton, LoadError, Select, Skeleton } from '@/ui';
import { AuthorName, CategoryName, Follow, isCategory } from './forum-shared';
import styles from './forum.module.css';

const statuses = { unanswered: 'Yanıtsız', solved: 'Çözüldü', unsolved: 'Çözüm bekliyor' };
const scopes = { following: 'Takip ettiklerim', mine: 'Konularım' };
const sorts = { active: 'Son hareket', new: 'En yeni', top: 'En çok oy alan' };
type Filters = { category?: string; sort?: string; status?: string; scope?: string; q?: string; page?: string; image?: string };
type Results = { items: ThreadRow[]; total: number; counts: Record<string, number> };
function normalize(params: URLSearchParams): Filters {
  const f: Filters = {};
  const category = params.get('category'), sort = params.get('sort'), q = params.get('q')?.trim();
  const status = params.get('status') || (sort === 'unsolved' ? sort : '');
  const scope = params.get('scope') || (sort === 'following' ? sort : '');
  const page = Number(params.get('page'));
  if (category && isCategory(category)) f.category = category;
  if (sort === 'top' || sort === 'new') f.sort = sort;
  if (Object.hasOwn(statuses, status)) f.status = status;
  if (Object.hasOwn(scopes, scope)) f.scope = scope;
  if (params.get('image') === '1') f.image = '1';
  if (q) f.q = q.slice(0, 100);
  if (page > 1 && Number.isInteger(page) && page <= 1000000) f.page = String(page);
  return f;
}
function href(f: Filters) {
  const query = new URLSearchParams(Object.entries(f).filter(([, v]) => !!v)).toString();
  return '/forum' + (query ? '?' + query : '');
}

function Guide() {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-sm font-semibold text-white transition-colors hover:bg-white/12 sm:px-4" onClick={() => setOpen(true)}>
      <BookOpenText size={20} weight="duotone" />Forum rehberi
    </button>
    {open && <Dialog title="Forum rehberi" onClose={() => setOpen(false)}>
      <ol className="grid gap-5 text-sm leading-relaxed text-muted">
        {[
          ['Önce bir arama yap', 'Sorunun anahtar kelimelerini ara. Çözüldü sekmesinde en iyi yanıtı seçilmiş konuları bulabilirsin.'],
          ['Nerede takıldığını göster', 'Dersi ve konuyu başlığa yaz. Denediğin yolu anlat. Formülü $x^2$ gibi yazabilir veya paylaşma hakkın olan bir görsel ekleyebilirsin.'],
          ['Birlikte çöz', 'Sadece sonucu yazmak yerine işlem adımlarını açıkla. Bir arkadaşına @kullanici_adi yazarak seslenebilirsin.'],
          ['Yanıtları değerlendir', 'Yararlı yanıtlara oy ver. Konuyu sen açtıysan sorunu çözen yanıtı en iyi cevap seç. Zil simgesiyle yeni yanıtları takip et.'],
          ['Mahremiyete dikkat et', 'İletişim bilgilerini ve izinsiz kitap sayfalarını paylaşma. Uygunsuz içerikleri şikâyet ederek moderatörlere bildir.'],
        ].map(([title, text], i) => <li key={title} className="flex gap-3">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-tint font-bold text-link">{i + 1}</span>
          <div><h3 className="mb-1.5 text-base font-semibold text-ink">{title}</h3>{text}</div>
        </li>)}
      </ol>
    </Dialog>}
  </>;
}

function ThreadCard({ t }: { t: ThreadRow }) {
  return <li className={cx(styles.panel, styles.topic, 'group relative p-4 sm:px-6 sm:py-5')}>
    <div className="flex flex-wrap items-center gap-2 pr-8">
      <Link href={href({ category: t.category })} className="relative z-10 rounded-lg hover:brightness-90"><CategoryName category={t.category} tag /></Link>
      {t.solved && <span className="inline-flex items-center gap-1 text-xs font-semibold text-ok-ink"><CheckCircle size={16} weight="fill" />Çözüldü</span>}
      {t.hasImage && <ImageIcon size={18} className="text-muted" aria-label="Görsel var" />}
    </div>
    <h2 className="mt-3 text-[1.09rem] leading-snug font-[650] text-pretty [overflow-wrap:anywhere] sm:text-[1.23rem]">
      <Link href={`/forum/${t.id}`} className="transition-colors after:absolute after:inset-0 after:rounded-[1.35rem] group-hover:text-link">{t.title}</Link>
    </h2>
    <p className="mt-1 line-clamp-2 text-[0.94rem] leading-relaxed text-muted [overflow-wrap:anywhere]">{t.excerpt}</p>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[0.82rem] text-muted">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <AuthorName author={t.author} official={t.official} />
        <span aria-hidden>·</span>
        <time dateTime={t.lastActivityAt} title="Son hareket">{ago(t.lastActivityAt)}</time>
      </div>
      <span className="flex items-center gap-4 font-medium tabular-nums">
        <span className="inline-flex items-center gap-1.5"><ArrowFatUp size={17} />{t.score} oy</span>
        <span className="inline-flex items-center gap-1.5"><ChatCircleDots size={18} />{t.replies} yanıt</span>
      </span>
    </div>
    <div className="absolute top-2.5 right-2.5 sm:top-3.5 sm:right-4"><Follow id={t.id} following={t.following} compact /></div>
  </li>;
}

function FilterDialog({ filters, close, submit }: { filters: Filters; close: () => void; submit: (f: Filters) => void }) {
  const { me } = useMe();
  return <Dialog title="Konuları filtrele" onClose={close}>
    <form className="grid gap-4" onSubmit={(event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      submit({ ...filters, ...Object.fromEntries(['sort', 'category', 'status', 'scope', 'image'].map(k => [k, String(form.get(k) || '')])) });
    }}>
      <Field label="Kategori">{p => <Select {...p} name="category" empty="Tüm kategoriler" options={FORUM_CATEGORIES} defaultValue={filters.category} />}</Field>
      <Field label="Sıralama">{p => <Select {...p} name="sort" options={sorts} defaultValue={filters.sort} />}</Field>
      <Field label="Durum">{p => <Select {...p} name="status" empty="Tüm durumlar" options={statuses} defaultValue={filters.status} />}</Field>
      {me && <Field label="Konu listesi">{p => <Select {...p} name="scope" empty="Herkes" options={scopes} defaultValue={filters.scope} />}</Field>}
      <Check name="image" value="1" defaultChecked={!!filters.image}>Sadece görselli konular</Check>
      <div className="flex justify-between gap-3">
        <Button variant="ghost" onClick={() => submit({ q: filters.q })}>Sıfırla</Button>
        <Button type="submit">Uygula</Button>
      </div>
    </form>
  </Dialog>;
}

const tabs = [
  ['Güncel', ClockCounterClockwise, {}], ['Popüler', Fire, { sort: 'top' }],
  ['Yanıtsız', ChatCircleDots, { status: 'unanswered' }], ['Çözüldü', CheckCircle, { status: 'solved' }],
] as const;
export function Forum() {
  const params = useSearchParams();
  const f = normalize(params);
  const { data, error, mutate, isLoading } = useApi<Results>(`/forum/threads?${new URLSearchParams(f)}`, { keepPreviousData: true, refreshInterval: 60000 });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [search, setSearch] = useState(f.q ?? '');
  const input = useRef<HTMLInputElement>(null);
  const feed = useRef<HTMLDivElement>(null);
  useEffect(() => setSearch(f.q ?? ''), [f.q]);
  useEffect(() => {
    if (search.trim() === (f.q ?? '')) return;
    const timer = setTimeout(() => {
      const latest = normalize(new URLSearchParams(location.search));
      history.replaceState(null, '', href({ ...latest, q: search.trim(), page: '' }));
    }, 260);
    return () => clearTimeout(timer);
  }, [search, f.q]);
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') ||
        (e.target instanceof HTMLElement && e.target.closest('input,textarea,select,[contenteditable]'))) return;
      e.preventDefault();
      input.current?.focus();
    }
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  }, []);
  function change(next: Filters, page = '') {
    if (next.q === f.q && Object.keys(next).length) next = { ...next, q: search.trim() };
    history.pushState(null, '', href({ ...next, page }));
    setSearch(next.q ?? '');
    setFiltersOpen(false);
    if (page || (feed.current?.getBoundingClientRect().top ?? 0) < 75) feed.current?.scrollIntoView();
  }
  const page = Number(f.page ?? 1);
  const counts = data?.counts ?? {};
  const all = Object.values(counts).reduce((sum, c) => sum + c, 0);
  const totalPages = Math.ceil((data?.total ?? 0) / 20);
  const activeTab = f.status === 'solved' ? 3 : f.status === 'unanswered' ? 2 : f.status || f.sort === 'new' ? -1 : f.sort === 'top' ? 1 : 0;
  const chips: [keyof Filters, string][] = [];
  if (isCategory(f.category)) chips.push(['category', FORUM_CATEGORIES[f.category]]);
  if (f.scope) chips.push(['scope', scopes[f.scope as keyof typeof scopes]]);
  if (f.status === 'unsolved') chips.push(['status', statuses.unsolved]);
  if (f.sort === 'new' || (f.sort === 'top' && f.status)) chips.push(['sort', sorts[f.sort]]);
  if (f.image) chips.push(['image', 'Görselli']);
  const newLink = '/forum/yeni' + (f.category ? '?kategori=' + f.category : '');
  return <div className={styles.forum}>
    <section className={styles.hero}>
      <div className="relative">
        <h1 className="text-[2.35rem] font-[680] tracking-[-0.045em] sm:text-5xl">Forum</h1>
        <p className="mt-2 max-w-[57%] text-[0.95rem] leading-snug text-blue-50 sm:max-w-none sm:text-lg">Soru sor, çözüm paylaş, birlikte öğren.</p>
        <div className="mt-6 flex items-center gap-3 sm:gap-2">
          <Link href={newLink} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-bold text-blue-700 shadow-lg shadow-blue-950/15 transition-transform hover:-translate-y-0.5"><Plus weight="bold" size={18} />Konu aç</Link>
          <Guide />
        </div>
      </div>
    </section>
    <div ref={feed} className={styles.columns}>
      <section aria-label="Konular" className="min-w-0">
        <div className="flex gap-2.5">
          <label className={cx(styles.panel, 'flex min-h-12 min-w-0 flex-1 items-center gap-3 px-4 text-muted focus-within:ring-2 focus-within:ring-link')}>
            <MagnifyingGlass className="shrink-0" size={21} />
            <input type="search" aria-label="Forumda ara" placeholder="Forumda ara…" value={search} ref={input} maxLength={100} onChange={e => setSearch(e.target.value)} className="h-full min-w-0 flex-1 text-ink placeholder:text-muted focus-visible:outline-none" />
            {!search && <kbd className="hidden rounded-md border border-line px-2 text-sm sm:block">/</kbd>}
          </label>
          <button type="button" onClick={() => setFiltersOpen(true)} className={cx(styles.panel, 'flex shrink-0 items-center gap-2 px-4 text-sm font-semibold hover:text-link')}>
            <SlidersHorizontal size={20} />Filtrele{chips.length > 0 && <span className="size-2 rounded-full bg-primary" />}
          </button>
        </div>
        <div className={styles.tabs} role="group" aria-label="Hızlı filtreler">
          {tabs.map(([title, Glyph, values], i) => <button key={title} type="button" aria-pressed={activeTab === i}
            onClick={() => change({ ...f, sort: '', status: '', ...values })}>
            <Glyph size={19} weight={activeTab === i ? 'fill' : 'regular'} />{title}
          </button>)}
        </div>
        {(chips.length > 0 || f.q) && <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
          {chips.map(([k, label]) => <button type="button" key={k} aria-label={label + ' filtresini kaldır'} className="inline-flex min-h-8 items-center gap-2 rounded-full bg-tint px-3 font-medium text-link" onClick={() => change({ ...f, [k]: '' })}>{label}<X size={14} /></button>)}
          {data && !isLoading && <span role="status" className="ml-auto text-muted">{num(data.total)} konu</span>}
        </div>}
        {error ? <LoadError error={error} retry={() => mutate()} /> : !data ? <Skeleton /> : data.items.length ?
          <ul className="grid gap-3.5 aria-busy:opacity-60" aria-busy={isLoading}>
            {data.items.map(t => <ThreadCard key={t.id} t={t} />)}
          </ul> :
          <div className={cx(styles.panel, 'grid justify-items-center gap-3 px-5 py-12 text-center')}>
            <Lightbulb className="mb-1 text-link" weight="duotone" size={42} />
            <h2>{f.status === 'solved' ? 'Henüz çözüm seçilmemiş' : f.scope === 'following' ? 'Takip listende eşleşen konu yok' : 'Konu bulunamadı'}</h2>
            <p className="max-w-sm text-sm text-muted">{f.scope === 'following' ? 'Yeni yanıtlardan haberdar olmak için konunun yanındaki zile dokun.' : 'Başka bir arama dene veya kendi konunu aç.'}</p>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              {Object.keys(f).length > 0 && <Button small variant="secondary" onClick={() => change({})}>Tüm konular</Button>}
              <LinkButton small href={newLink}>Konu aç</LinkButton>
            </div>
          </div>}
        {totalPages > 1 && <div className="mt-6 flex items-center justify-between gap-2">
          <Button small variant="secondary" disabled={page <= 1} onClick={() => change(f, String(page - 1))}><ArrowLeft />Önceki</Button>
          <span className="text-sm tabular-nums">{page} / {totalPages}</span>
          <Button small variant="secondary" disabled={page >= totalPages} onClick={() => change(f, String(page + 1))}>Sonraki<ArrowRight /></Button>
        </div>}
      </section>
      <nav aria-label="Forum kategorileri" className={cx(styles.panel, styles.categories)}>
        <h2 className="px-3 pt-2 pb-4 text-lg font-[650]">Kategoriler</h2>
        {['', ...Object.keys(FORUM_CATEGORIES)].map(k => <button type="button" key={k} aria-pressed={(f.category ?? '') === k} onClick={() => change({ ...f, category: k })}>
          {k ? <CategoryName category={k} /> : <><span className="grid size-8 place-items-center"><SquaresFour weight="fill" size={20} /></span>Tüm konular</>}
          <span className="ml-auto text-xs tabular-nums">{data && num(k ? counts[k] ?? 0 : all)}</span>
        </button>)}
      </nav>
    </div>
    {filtersOpen && <FilterDialog filters={f} close={() => setFiltersOpen(false)} submit={change} />}
  </div>;
}
