'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { create } from 'zustand';
import { ArrowBendDownLeft, Target, Trophy, Medal, BookBookmark, ChatsCircle, FilePlus, GearSix, MagnifyingGlass, Moon, UploadSimple, UserCircle, type Icon } from '@phosphor-icons/react';
import { FORUM_CATEGORIES } from '@bisoru/core';
import { useApi, useMe } from '@/lib/api';
import type { Home, Resource, ThreadRow } from '@/lib/types';
import { cx } from '@/ui';
import { Cover, kindLine } from './resource-bits';
import { NAV } from './sidebar';

const useCommand = create<{ open: boolean }>(() => ({ open: false }));
export const openCommand = () => useCommand.setState({ open: true });
/** Telefonda tarayıcı çubuğu, seçilen temanın zeminiyle aynı renkte olur. */
export const paintBar = () => {
  const color = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => { m.content = color; });
};
export const flipTheme = () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  paintBar();
  try { localStorage.setItem('bisoru:tema', next); } catch { /* özel pencere */ }
};

interface Row { id: string; group: string; label: string; detail?: string; words?: string; icon: ReactNode; run: () => void }
/** "ISTATISTIK", "istatistik" ve "İstatistik" aynı sonucu bulur. */
const fold = (s: string) => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('ı', 'i');
const glyph = (I: Icon) => <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-sunken text-muted group-aria-selected:bg-primary group-aria-selected:text-white"><I size={19} /></span>;

/** Klavyeyle her yere: sayfa, işlem, kaynak ve forum konusu tek kutudan bulunur. */
export function CommandMenu() {
  const open = useCommand((s) => s.open);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); useCommand.setState((s) => ({ open: !s.open })); } };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  return open ? <Palette /> : null;
}

function Palette() {
  const router = useRouter(), { me } = useMe(), id = useId();
  const box = useRef<HTMLDialogElement>(null), list = useRef<HTMLUListElement>(null);
  const [q, setQ] = useState(''), [settled, setSettled] = useState(''), [at, setAt] = useState(0);
  const close = () => useCommand.setState({ open: false });
  useEffect(() => { const d = box.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  useEffect(() => { const t = setTimeout(() => setSettled(q.trim()), 180); return () => clearTimeout(t); }, [q]);
  const search = settled.length > 1 ? encodeURIComponent(settled) : null;
  const home = useApi<Home>(me ? '/home' : null);
  const books = useApi<{ items: Resource[] }>(search && `/resources?q=${search}`, { keepPreviousData: true });
  const mine = useApi<{ items: Resource[] }>(search && me ? `/resources?scope=mine&q=${search}` : null, { keepPreviousData: true });
  const talks = useApi<{ items: ThreadRow[] }>(search && `/forum/threads?q=${search}`, { keepPreviousData: true });

  const rows = useMemo((): Row[] => {
    const go = (href: string) => () => router.push(href);
    const due = home.data?.dueMistakes ?? 0;
    const acts: Row[] = [
      ...(due ? [{ id: 'tekrar', group: 'İşlemler', label: `${due} yanlışını tekrar et`, words: 'yanlış defteri tekrar', icon: glyph(BookBookmark), run: go('/yanlislar?basla=1') }] : []),
      { id: 'yukle', group: 'İşlemler', label: 'PDF yükle', words: 'dosya ekle kitap', icon: glyph(UploadSimple), run: go('/coz') },
      { id: 'uret', group: 'İşlemler', label: 'Yapay zekâ ile test oluştur', words: 'soru atölyesi ai üret', icon: glyph(FilePlus), run: go('/soru-atolyesi') },
      { id: 'konu', group: 'İşlemler', label: 'Foruma soru sor', words: 'konu aç', icon: glyph(ChatsCircle), run: go('/forum/yeni') },
      { id: 'tema', group: 'İşlemler', label: 'Açık ve koyu tema arasında geç', words: 'karanlık gece gündüz', icon: glyph(Moon), run: flipTheme },
    ];
    const pages: Row[] = [
      ...NAV.map(([href, label, I]) => ({ id: href, group: 'Sayfalar', label, icon: glyph(I), run: go(href) })),
      ...(me ? [
        { id: 'defter', group: 'Sayfalar', label: 'Yanlış defterim', icon: glyph(BookBookmark), run: go('/yanlislar') },
        { id:'gorevler', group:'Sayfalar',label:'Görevler',words:'günlük haftalık görev xp hedef',icon:glyph(Target),run:go('/gorevler') },
        { id: 'liderlik', group:'Sayfalar', label:'Liderlik tablosu', words:'sıralama puan seviye xp',icon:glyph(Trophy),run:go('/liderlik') },
        { id: 'rozetler', group: 'Sayfalar', label: 'Rozetler', words:'başarım başarı koleksiyon hedef xp seviye', icon:glyph(Medal), run:go('/rozetler') },
        { id: 'profil', group: 'Sayfalar', label: 'Profilim', words: 'rozet', icon: glyph(UserCircle), run: go(`/u/${me.username}`) },
        { id: 'ayar', group: 'Sayfalar', label: 'Ayarlar', words: 'hedef üniversite gizlilik', icon: glyph(GearSix), run: go('/ayarlar') },
      ] : []),
    ];
    const book = (group: string, solve: boolean) => (r: Resource): Row => ({ id: `${group}${r.id}`, group, label: r.title, detail: kindLine(r), icon: <Cover r={r} tiny />, run: go(solve ? `/coz/${r.id}` : `/kaynak/${r.id}`) });
    const needle = fold(q.trim());
    if (!needle) return [...(home.data?.continuing ?? []).slice(0, 3).map(book('Kaldığın yerden devam et', true)), ...acts, ...pages];
    const hit = (r: Row) => needle.split(/\s+/).every((w) => fold(`${r.label} ${r.words ?? ''}`).includes(w));
    const own = mine.data?.items ?? [], seen = new Set(own.map((r) => r.id));
    return [
      ...[...acts, ...pages].filter(hit).slice(0, 5).map((r) => ({ ...r, group: 'Git ve yap' })),
      ...(search ? [
        ...own.slice(0, 3).map(book('Kütüphanen', false)),
        ...(books.data?.items ?? []).filter((r) => !seen.has(r.id)).slice(0, 5).map(book('Kaynaklar', false)),
        ...(talks.data?.items ?? []).slice(0, 4).map((t): Row => ({ id: t.id, group: 'Forum', label: t.title, detail: `${FORUM_CATEGORIES[t.category as 'fen'] ?? 'Forum'}, ${t.replies} yanıt`, icon: glyph(ChatsCircle), run: go(`/forum/${t.id}`) })),
      ] : []),
      { id: 'kutuphane', group: 'Aramayı sürdür', label: `Kütüphanede ara: ${q.trim()}`, icon: glyph(MagnifyingGlass), run: go(`/kutuphane?q=${encodeURIComponent(q.trim())}`) },
      { id: 'forumda', group: 'Aramayı sürdür', label: `Forumda ara: ${q.trim()}`, icon: glyph(ChatsCircle), run: go(`/forum?q=${encodeURIComponent(q.trim())}`) },
    ];
  }, [q, search, home.data, books.data, mine.data, talks.data, me, router]);

  const index = Math.min(at, rows.length - 1);
  useEffect(() => { list.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' }); }, [index, rows]);
  const choose = (r: Row) => { close(); r.run(); };
  const busy = search && (books.isLoading || talks.isLoading);
  return (
    <dialog ref={box} aria-label="Hızlı arama" onCancel={(e) => { e.preventDefault(); close(); }} onPointerDown={(e) => { if (e.target === e.currentTarget) close(); }}
      className="komut mx-auto mt-[max(0.75rem,10dvh)] max-h-[min(36rem,80dvh)] w-[calc(100vw-1.5rem)] max-w-2xl overflow-hidden rounded-[1.5rem] bg-surface text-ink shadow-[0_0_0_1px_var(--hair),0_40px_100px_-30px_rgb(8_20_60/0.6)] open:flex open:flex-col">
      <label className="flex shrink-0 items-center gap-3 border-b border-line px-5">
        <MagnifyingGlass size={21} className={cx('shrink-0', busy ? 'animate-pulse text-link' : 'text-muted')} />
        <input autoFocus role="combobox" aria-expanded aria-controls={`${id}-l`} aria-activedescendant={rows[index] && `${id}-${index}`} aria-label="Ara veya bir işlem yaz" autoComplete="off" spellCheck={false}
          value={q} onChange={(e) => { setQ(e.target.value); setAt(0); }} placeholder="Ara veya bir işlem yaz"
          onKeyDown={(e) => {
            const n = rows.length;
            if (e.key === 'ArrowDown') { e.preventDefault(); setAt((index + 1) % n); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setAt((index - 1 + n) % n); }
            else if (e.key === 'Enter' && !e.nativeEvent.isComposing && rows[index]) { e.preventDefault(); choose(rows[index]); }
          }} className="min-h-16 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-muted/80" />
        <button type="button" onClick={close} className="rounded-lg px-2 py-1 text-xs font-semibold text-muted ring-1 ring-line hover:text-ink">Esc</button>
      </label>
      <ul ref={list} id={`${id}-l`} role="listbox" aria-label="Sonuçlar" className="min-h-0 flex-1 overflow-y-auto p-2">
        {rows.map((r, i) => (
          <li key={r.id} role="presentation">
            {r.group !== rows[i - 1]?.group && <p role="presentation" className="px-3 pt-3 pb-1.5 text-sm text-muted">{r.group}</p>}
            <div id={`${id}-${i}`} role="option" aria-selected={i === index} onPointerMove={() => { if (i !== index) setAt(i); }} onClick={() => choose(r)} className="group flex min-h-13 cursor-pointer items-center gap-3 rounded-2xl px-3 py-1.5 aria-selected:bg-tint">
              {r.icon}<span className="min-w-0 flex-1"><span className="block truncate font-medium">{r.label}</span>{r.detail && <span className="block truncate text-sm text-muted">{r.detail}</span>}</span>
              <ArrowBendDownLeft size={17} className="shrink-0 text-link opacity-0 group-aria-selected:opacity-100 max-lg:hidden" />
            </div>
          </li>))}
      </ul>
    </dialog>
  );
}

/** Üst çubuktaki arama kutusu. Telefonda yalnızca simge görünür. */
export function CommandButton() {
  return <>
    <button type="button" onClick={openCommand} className="hidden min-h-10 w-full max-w-sm items-center gap-3 rounded-full bg-surface/80 px-4 text-left text-sm text-muted ring-1 ring-ink/8 transition-shadow hover:ring-ink/25 lg:flex"><MagnifyingGlass size={18} /><span className="flex-1">Ara veya bir işlem yaz</span><kbd className="rounded-md bg-sunken px-1.5 py-0.5 font-sans text-xs font-semibold">Ctrl K</kbd></button>
    <button type="button" aria-label="Ara" title="Ara" onClick={openCommand} className="ml-auto inline-flex size-10 items-center justify-center rounded-full hover:bg-sunken lg:hidden"><MagnifyingGlass size={20} /></button>
  </>;
}
