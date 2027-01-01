'use client';
import { useState } from 'react';
import Link from 'next/link';
import {
  Atom, BellSimple, BellSimpleRinging, Books, ChatCircleDots, GraduationCap, MapTrifold, MathOperations,
  Question, SealCheck, Student, TextAa, Translate, UsersThree, type Icon,
} from '@phosphor-icons/react';
import { FORUM_CATEGORIES, ROLES } from '@bisoru/core';
import { api, mutate, useMe } from '@/lib/api';
import type { Author } from '@/lib/types';
import { Avatar, cx, toast, toastError } from '@/ui';

type Category = keyof typeof FORUM_CATEGORIES;
const styles: Record<Category, [Icon, string]> = {
  'soru-cozum': [Question, 'text-blue-600 dark:text-blue-300'],
  matematik: [MathOperations, 'text-violet-600 dark:text-violet-300'],
  'turkce-edebiyat': [TextAa, 'text-rose-600 dark:text-rose-300'],
  fen: [Atom, 'text-emerald-700 dark:text-emerald-300'],
  sosyal: [MapTrifold, 'text-orange-700 dark:text-orange-300'],
  'yabanci-dil': [Translate, 'text-cyan-700 dark:text-cyan-300'],
  yks: [GraduationCap, 'text-indigo-600 dark:text-indigo-300'],
  tercih: [Student, 'text-fuchsia-700 dark:text-fuchsia-300'],
  kaynak: [Books, 'text-teal-700 dark:text-teal-300'],
  'calisma-arkadasi': [UsersThree, 'text-sky-700 dark:text-sky-300'],
  sohbet: [ChatCircleDots, 'text-pink-700 dark:text-pink-300'],
};
export const isCategory = (c?: string): c is Category => !!c && Object.hasOwn(styles, c);

export function CategoryName({ category, tag = false }: { category: string; tag?: boolean }) {
  if (!isCategory(category)) return null;
  const [Glyph, color] = styles[category];
  if (tag) return <span className={cx('inline-flex items-center gap-1.5 rounded-lg bg-current/8 px-2.5 py-1 text-xs font-semibold', color)}>
    <Glyph weight="duotone" size={17} />{FORUM_CATEGORIES[category]}
  </span>;
  return <><span className={cx('grid size-8 shrink-0 place-items-center rounded-[10px] bg-current/8', color)}><Glyph size={19} weight="duotone" /></span>{FORUM_CATEGORIES[category]}</>;
}

export function AuthorName({ author, official, detail }: { author: Author | null; official: boolean; detail?: boolean }) {
  if (official) return <span className="inline-flex items-center gap-1 font-semibold text-ink">BiSoru<SealCheck size={17} weight="fill" className="text-link" aria-label="Resmî konu" /></span>;
  if (!author) return <span>Silinmiş kullanıcı</span>;
  return <>
    <Link href={`/u/${author.username}`} className="relative inline-flex items-center gap-2 font-semibold text-ink hover:text-link">
      <Avatar user={author} size={detail ? 28 : 22} />@{author.username}
    </Link>
    {author.role !== 'STUDENT' && <span className="font-semibold text-link">{ROLES[author.role]}</span>}
    {detail && <span>{author.reputation} puan</span>}
  </>;
}

export const refreshFeed = () => mutate((key) => typeof key === 'string' && key.startsWith('/forum/threads?'));
export function Follow({ id, following, compact = false }: { id: string; following: boolean; compact?: boolean }) {
  const { me } = useMe();
  const [busy, setBusy] = useState(false);
  const label = following ? 'Takibi bırak' : 'Takip et';
  const style = cx('relative inline-flex min-h-10 items-center justify-center gap-2 rounded-full text-sm font-semibold transition-colors hover:bg-sunken',
    compact ? 'size-10' : 'px-3', following ? 'text-link' : 'text-muted');
  if (!me) return <Link className={style} title="Takip etmek için giriş yap" aria-label="Takip etmek için giriş yap"
    href={`/giris?devam=/forum/${id}`}><BellSimple size={20} />{!compact && 'Takip et'}</Link>;
  const Glyph = following ? BellSimpleRinging : BellSimple;
  async function toggle() {
    setBusy(true);
    try {
      await api('POST', `/forum/threads/${id}/follow`, { on: !following });
      toast(following ? 'Takip bırakıldı' : 'Yeni yanıtlarda bildirim alacaksın');
      await Promise.all([refreshFeed(), mutate(`/forum/threads/${id}`)]);
    } catch (e) { toastError(e); } finally { setBusy(false); }
  }
  return <button type="button" className={style} title={label} aria-label={label} aria-pressed={following} disabled={busy} onClick={toggle}>
    <Glyph size={20} weight={following ? 'fill' : 'regular'} />{!compact && label}
  </button>;
}
