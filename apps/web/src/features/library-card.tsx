'use client';
import Link from 'next/link';
import { BookmarkSimple, ArrowUpRight } from '@phosphor-icons/react';
import { RESOURCE_KINDS } from '@bisoru/core';
import { api, mutate, useMe } from '@/lib/api';
import type { Resource } from '@/lib/types';
import { IconButton, LinkButton, toast, toastError } from '@/ui';
import { CoverTransition } from '@/ui/transition';
import { Cover } from './resource-bits';
import { useState } from 'react';

export function LibraryCards({ items }: { items: Resource[] }) {
  return (
    <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
      {items.map((r) => (
        <Card key={r.id} r={r} />
      ))}
    </ul>
  );
}
function Card({ r }: { r: Resource }) {
  const { me } = useMe();
  const [busy, setBusy] = useState(false);
  async function toggle() {
    setBusy(true);
    try {
      await api('PUT', '/resources/' + r.id + '/save', { saved: !r.saved });
      await mutate((k) => typeof k === 'string' && k.startsWith('/resources'));
      toast(r.saved ? 'Kaydedilenlerden kaldırıldı' : 'Kütüphanene kaydedildi', false, r.saved ? { label: 'Geri al', run: () => void api('PUT', '/resources/' + r.id + '/save', { saved: true }).then(() => mutate((k) => typeof k === 'string' && k.startsWith('/resources'))).catch(toastError) } : undefined);
    } catch (e) {
      toastError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <li className="grid content-between gap-5 rounded-3xl border border-line bg-surface p-5 transition hover:border-link/40 hover:shadow-lift">
      <div className="flex items-start gap-4">
        <Link className="shrink-0" aria-label={r.title + ' ayrıntıları'} href={'/kaynak/' + r.id}>
          <CoverTransition id={r.id}><Cover r={r} small /></CoverTransition>
        </Link>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-link">
            {r.exam} · {r.subject} · {RESOURCE_KINDS[r.kind]}
          </p>
          <Link
            className="my-1 line-clamp-2 font-display text-lg leading-tight font-semibold break-words hover:text-link"
            href={'/kaynak/' + r.id}
          >
            {r.title}
          </Link>
          <p className="text-sm text-muted">
            {r.pageCount} sayfa · {r.questionCount ? r.questionCount + ' soru' : 'Serbest çalışma'}
            {r.topic ? ' · ' + r.topic : ''}
          </p>
        </div>
        {me && !r.mine && r.visibility === 'PUBLIC' && (
          <IconButton
            label={r.saved ? 'Kaydedilenlerden kaldır' : 'Kütüphaneme kaydet'}
            active={!!r.saved}
            disabled={busy}
            className="-mt-2 -mr-2 shrink-0"
            onClick={toggle}
          >
            <BookmarkSimple size={21} weight={r.saved ? 'fill' : 'regular'} />
          </IconButton>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
        <div className="mr-auto min-w-0 text-sm font-medium">
          {r.author && !r.mine ? (
            <Link href={'/kutuphane?q=' + encodeURIComponent('@' + r.author)} className="break-all hover:text-link">
              @{r.author}
            </Link>
          ) : r.mine ? (
            'Benim kaynağım'
          ) : (
            'BiSoru'
          )}
          <p className="text-xs text-muted">
            {r.visibility === 'PENDING'
              ? 'Onay bekliyor'
              : r.visibility === 'PRIVATE'
                ? 'Sadece ben'
                : r.mine
                  ? 'Topluluğa açık'
                  : (r.attemptsCount ?? 0) + ' deneme'}
          </p>
        </div>
        <LinkButton small variant="secondary" href={'/kaynak/' + r.id}>
          {r.mine && r.visibility === 'PRIVATE' ? 'Paylaş' : 'Detay'}
        </LinkButton>
        <LinkButton small href={'/coz/' + r.id}>
          Çöz
          <ArrowUpRight size={15} />
        </LinkButton>
      </div>
    </li>
  );
}
