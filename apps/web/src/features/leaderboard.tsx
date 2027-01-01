'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Crown, Medal, Trophy } from '@phosphor-icons/react';
import { LeaguePanel, LeagueTag } from './leagues';
import type { LeagueStatus, levelFor, periodDates } from '@bisoru/core';
import { useApi, useMe } from '@/lib/api';
import { Avatar, cx, LinkButton, LoadError, Skeleton } from '@/ui';
import { Private } from './shell';
import { LevelMeter } from './level-meter';

type Player = { league: number; username: string; avatar: string | null; level: number; xp: number; count: number; rank: number };
type Board = {
  league: LeagueStatus;
  items: Player[];
  dates: ReturnType<typeof periodDates>;
  total: number;
  mine: ReturnType<typeof levelFor> & { periodXp: number; count: number; isPrivate: boolean; rank: number | null };
};
const fmt = (n: number) => n.toLocaleString('tr-TR');
const colors = [
  'from-amber-400/20 via-amber-300/5 border-amber-400/60 text-amber-700 dark:text-amber-300',
  'from-slate-400/20 via-slate-300/5 border-slate-400/40 text-slate-600 dark:text-slate-200',
  'from-orange-400/20 via-orange-300/5 border-orange-400/40 text-orange-800 dark:text-orange-300',
];
export function Leaderboard() {
  return (
    <Private reason="Liderlik tablosunu görmek için giriş yap.">
      <Scores />
    </Private>
  );
}
const periods = { week: 'Haftalık', month: 'Aylık', all: 'Genel' };
const label = (s: string) =>
  new Date(s + 'T12:00:00Z').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', timeZone: 'Europe/Istanbul' });
function Scores() {
  const [period, setPeriod] = useState<keyof typeof periods>('week');
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>Liderlik tablosu</h1>
        <div className="flex flex-wrap gap-2">
          <LinkButton href="/gorevler" small variant="secondary">
            <Trophy weight="duotone" />
            Görevler
          </LinkButton>
          <LinkButton href="/rozetler" small variant="secondary">
            <Medal weight="duotone" />
            Rozetlerim
          </LinkButton>
        </div>
      </div>
      <div
        role="group"
        aria-label="Sıralama dönemi"
        className="grid grid-cols-3 rounded-full bg-surface p-1 shadow-lift ring-1 ring-line sm:w-96"
      >
        {(Object.keys(periods) as (keyof typeof periods)[]).map((k) => (
          <button
            type="button"
            key={k}
            aria-pressed={k === period}
            onClick={() => setPeriod(k)}
            className={cx(
              'min-h-10 rounded-full text-sm font-semibold transition',
              k === period ? 'bg-primary text-white' : 'text-muted hover:bg-sunken',
            )}
          >
            {periods[k]}
          </button>
        ))}
      </div>
      <Ranking period={period} />
    </div>
  );
}
function Ranking({ period }: { period: keyof typeof periods }) {
  const { me } = useMe();
  const {
    data: board,
    error,
    mutate,
  } = useApi<Board>('/leaderboard?period=' + period, { revalidateOnFocus: true, refreshInterval: 60000, dedupingInterval: 500 });
  if (error) return <LoadError error={error} retry={() => mutate()} />;
  if (!board) return <Skeleton kind="page" />;
  const { mine, items, total, dates } = board;
  const range =
    period === 'week'
      ? label(dates.week) + ' – ' + label(dates.weekEnd)
      : period === 'month'
        ? label(dates.month) + ' – ' + label(dates.monthEnd)
        : 'Tüm zamanlar';
  const top = items.slice(0, 3);
  return (
    <div className="grid min-w-0 gap-6">
      <div className="night grid gap-6 rounded-[1.75rem] p-5 shadow-lift sm:p-7 md:grid-cols-2 md:items-center">
        <div className="flex items-center gap-4">
          <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/15 sm:size-20">
            <Trophy weight="duotone" color="#ffd77d" size={42} />
          </span>
          <div>
            <p className="text-sm text-blue-100">
              {periods[period]} sıralaman · {range}
            </p>
            <p className="figure my-1 text-3xl">
              {mine.rank ? '#' + fmt(mine.rank) : mine.isPrivate ? 'Profil gizli' : 'Henüz sırasız'}
            </p>
            <p className="text-sm text-blue-100">
              <strong className="text-amber-200">{fmt(mine.periodXp)} XP</strong> · {fmt(total)} katılımcı
            </p>
          </div>
        </div>
        <div className="rounded-2xl bg-slate-950/30 p-5 ring-1 ring-white/15">
          <LevelMeter value={mine} />
        </div>
      </div>
      <LeaguePanel data={board.league} weekEnd={dates.weekEnd} hidden={mine.isPrivate} weekly={period === 'week'} />
      <div>
        <h2 className="text-2xl">{periods[period]} sıralama</h2>
        <p className="mt-1 text-sm text-muted">
          Sorulardan, görevlerden ve rozetlerden en çok XP kazanan ilk 50 kişi. Eşit puanlar aynı sırayı paylaşır. Seviyeler toplam
          XP’ye göre hesaplanır.
        </p>
      </div>
      {!items.length ? (
        <div className="grid justify-items-center gap-3 rounded-3xl border border-line bg-surface px-5 py-10 text-center">
          <Crown size={54} weight="duotone" className="text-amber-500" />
          <h3 className="text-xl">İlk sıra seni bekliyor</h3>
          <p className="max-w-md text-muted">Bu dönemde henüz açık profiliyle XP kazanmış bir katılımcı yok.</p>
          <LinkButton href="/gorevler">
            Görevlerini keşfet
            <ArrowRight />
          </LinkButton>
        </div>
      ) : (
        <>
          <ol aria-label="İlk üç" className="grid grid-cols-1 items-end gap-3 sm:grid-cols-3 sm:gap-4">
            {top.map((p, i) => (
              <li key={p.username} className={cx('min-w-0', top.length === 3 && i === 0 && 'sm:col-start-2 sm:row-start-1')}>
                <Link
                  href={'/u/' + encodeURIComponent(p.username)}
                  className={cx(
                    'flex items-center gap-3 rounded-3xl border bg-surface bg-linear-to-b to-surface p-4 text-center transition hover:shadow-lift sm:flex-col sm:p-5',
                    colors[p.rank - 1],
                    p.rank === 1 && 'sm:py-8',
                  )}
                >
                  <span className="flex items-center gap-1 text-lg font-bold">
                    {p.rank === 1 ? <Crown size={24} weight="fill" /> : <Medal size={23} weight="fill" />}#{p.rank}
                  </span>
                  <span className="shrink-0 rounded-full ring-2 ring-current ring-offset-2 ring-offset-surface">
                    <Avatar user={p} size={46} />
                  </span>
                  <span className="grid min-w-0 max-w-full gap-1 text-left sm:text-center">
                    <strong className="truncate text-ink">
                      @{p.username}
                      {p.username === me?.username ? ' (sen)' : ''}
                    </strong>
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted sm:justify-center">
                      <LeagueTag tier={p.league} rank={period === 'week' ? p.rank : null} total={total} />{' '}
                      <span>
                        Seviye {p.level} · {p.count} rozet
                      </span>
                    </span>
                    <strong className="figure text-xl">{fmt(p.xp)} XP</strong>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
          {items.length > 3 && (
            <ol
              aria-label="Sıralamanın devamı"
              start={4}
              className="min-w-0 divide-y divide-line overflow-hidden rounded-3xl border border-line bg-surface"
            >
              {items.slice(3).map((p) => (
                <li key={p.username}>
                  <Link
                    href={'/u/' + encodeURIComponent(p.username)}
                    className={cx(
                      'flex items-center gap-3 p-3 hover:bg-sunken sm:gap-5 sm:p-5',
                      p.username === me?.username && 'bg-tint',
                    )}
                  >
                    <strong className="w-8 text-muted">#{p.rank}</strong>
                    <Avatar user={p} />
                    <span className="grid min-w-0 flex-1 gap-0.5">
                      <strong className="truncate">
                        @{p.username}
                        {p.username === me?.username ? ' (sen)' : ''}
                      </strong>
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted ">
                        <LeagueTag tier={p.league} rank={period === 'week' ? p.rank : null} total={total} />{' '}
                        <span>
                          Seviye {p.level} · {p.count} rozet
                        </span>
                      </span>
                    </span>
                    <b className="shrink-0 text-sm text-link sm:text-base">{fmt(p.xp)} XP</b>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </div>
  );
}
