'use client';
import Link from 'next/link';
import { RESOURCE_KINDS } from '@bisoru/core';
import type { Continuing, Resource } from '@/lib/types';
import { cx } from '@/ui';

/** Küçük optik form deseni. Doluluk gerçek ilerlemeyi gösterir. */
export function Fill({ value, total, label, big }: { value: number; total: number; label: string; big?: boolean }) {
  const dots = Math.min(big ? 40 : 20, total), on = total ? Math.round((Math.min(value, total) / total) * dots) : 0;
  return <span role="img" aria-label={label} className={cx('flex flex-wrap', big ? 'gap-1.5' : 'gap-1')}>{Array.from({ length: dots }, (_, i) => <span key={i} className={cx('rounded-full', big ? 'size-4' : 'size-2.5', i < on ? 'boncuk' : 'yuva')} />)}</span>;
}

/** Kumaş cilt renkleri. Yazılar fildişi varak gibidir. */
const NAVY = 'bg-[#1b2745]';
export const TONE: Record<string, string> = { Matematik: 'bg-[#1f49b6]', Geometri: 'bg-[#33609f]', Fizik: NAVY, Kimya: 'bg-[#4a4470]', Biyoloji: 'bg-[#1d5143]', Türkçe: 'bg-[#80323e]', Edebiyat: 'bg-[#643055]', 'Yabancı Dil': 'bg-[#2c5a70]', Tarih: 'bg-[#7a5228]', Coğrafya: 'bg-[#4b6a3c]', Felsefe: 'bg-[#55565f]', 'Din Kültürü': 'bg-[#2b6464]', Karma: NAVY };

/** Kapaktaki her nokta bir sorudur (en çok 40). */
export function Cover({ r, small, tiny }: { r: Resource; small?: boolean; tiny?: boolean }) {
  if (tiny) return <span aria-hidden className={cx('flex h-10 w-8 shrink-0 items-center justify-center rounded-[3px_6px_6px_3px] font-display text-sm font-semibold text-[#f6efdf]', TONE[r.subject] ?? NAVY)}>{r.subject[0]}</span>;
  const dots = Math.min(small ? 12 : 40, r.questionCount);
  return (
    <span aria-hidden className={cx('flex shrink-0 flex-col justify-between overflow-hidden', TONE[r.subject] ?? NAVY, 'book text-[#f6efdf]', small ? 'h-20 w-[3.75rem] p-2 pl-3' : 'aspect-[3/4] w-full p-5 pl-7')}>
      <span className={cx('font-display leading-[1.05] font-medium', small ? 'text-[0.7rem]' : 'text-[1.35rem] tracking-[-0.03em] sm:text-[1.6rem]')}>{small ? (r.subject.length>5?r.subject.slice(0,3)+'.':r.subject) : r.subject}{!small && <span className="mt-2 block font-sans text-sm font-medium tracking-normal opacity-75">{r.exam}</span>}</span>
      <span className={cx('grid', small ? 'grid-cols-4 gap-1' : 'grid-cols-8 gap-1.5')}>{Array.from({ length: dots }, (_, i) => <span key={i} className="aspect-square rounded-full bg-current" style={{ opacity: 0.35 + ((i * 7 + r.title.length) % 5) * 0.13 }} />)}</span>
    </span>
  );
}
export function BookCard({ r }: { r: Resource }) {
  return (
    <Link href={`/kaynak/${r.id}`} className="group grid content-start gap-3 rounded-3xl">
      <span className="block transition-transform duration-300 ease-out group-hover:-translate-y-1.5"><Cover r={r} /></span>
      <span className="px-1"><span className="line-clamp-2 leading-snug font-semibold group-hover:text-link">{r.title}</span><span className="mt-0.5 block text-sm text-muted">{r.questionCount ? `${r.questionCount} soru` : `${r.pageCount} sayfa`}{r.publisher && `, ${r.publisher}`}</span>{r.visibility === 'PENDING' && <span className="block text-sm font-semibold text-link">Onay bekliyor</span>}</span>
    </Link>
  );
}
export const Shelf = ({ items }: { items: Resource[] }) => <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] sm:gap-x-5">{items.map((r) => <BookCard key={r.id} r={r} />)}</div>;
export const kindLine = (r: Resource) => [RESOURCE_KINDS[r.kind], r.exam, r.subject].join(', ');

export function ContinueCard({ r }: { r: Continuing }) {
  const solving = r.activeAnswered !== null && r.questionCount > 0;
  const value = solving ? r.activeAnswered! : r.lastPage, total = solving ? r.questionCount : r.pageCount;
  return (
    <Link href={`/coz/${r.id}`} className="group flex items-center gap-4 rounded-[1.25rem] bg-surface p-4 pr-5 shadow-lift transition-transform duration-200 hover:-translate-y-0.5">
      <Cover r={r} small />
      <span className="grid min-w-0 flex-1 gap-1.5"><span className="line-clamp-2 leading-snug font-semibold group-hover:text-link">{r.title}</span><span className="text-sm text-muted tabular-nums">{solving ? `${value}/${total} soru işaretli` : `Sayfa ${value}/${total}`}</span>
        <span aria-hidden className="h-1 overflow-hidden rounded-full bg-ink/10"><span className="block h-full rounded-full bg-link" style={{ width: `${(value / Math.max(1, total)) * 100}%` }} /></span></span>
    </Link>
  );
}
