'use client';
import Link from 'next/link';
import { useId } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, CaretDown, Clock, Equals, LockSimple } from '@phosphor-icons/react';
import { LEAGUES, leagueOutcome, leagueZones, shiftDay, type LeagueStatus } from '@bisoru/core';
import { cx } from '@/ui';

const metals = [
  ['#ffdeb0', '#d8874f', '#803519', '#4b1e10'],
  ['#f4fbff', '#a6bcd4', '#4d617b', '#27364f'],
  ['#fff7b5', '#ffbd35', '#ba650c', '#783500'],
  ['#d2ffff', '#53d7ff', '#345adb', '#302079'],
];
const fmt = (n: number) => n.toLocaleString('tr-TR');
const date = (d: string) =>
  new Date(d + 'T12:00Z').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', timeZone: 'Europe/Istanbul' });

function Crest({ tier, size = 52 }: { tier: number; size?: number }) {
  const id = useId().replace(/:/g, '');
  const [light, metal, edge, deep] = metals[tier];
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 88 92" className="shrink-0 drop-shadow-sm">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2=".75" y2="1">
          <stop stopColor={light} />
          <stop offset=".33" stopColor={metal} />
          <stop offset=".52" stopColor={light} />
          <stop offset=".75" stopColor={edge} />
          <stop offset="1" stopColor={metal} />
        </linearGradient>
      </defs>
      <path d="M43 77 14 58 5 32 26 42M45 77 74 58 83 32 62 42" fill={metal} stroke={edge} strokeWidth="2" />
      <path d="M44 3 78 17 74 53Q70 73 44 88Q18 73 14 53L10 17Z" fill={'url(#' + id + ')'} stroke={edge} strokeWidth="2" />
      <path d="M44 12 69 22 66 51Q64 64 44 78Q24 64 22 51L19 22Z" fill={deep} stroke={light} strokeWidth="2" />
      <path d="M44 14 67 23 64 50 44 73Z" fill={edge} />
      <path d="M19 22 44 12 69 22 42 34Z" fill={metal} opacity=".3" />
      {tier === 3 ? (
        <g stroke={light} strokeWidth="1.25" strokeLinejoin="round">
          <path d="M24 37 34 26H54L64 37 44 60Z" fill={metal} />
          <path d="M24 37H64L44 60Z" fill={edge} />
          <path d="M34 37 44 26 54 37 44 60Z" fill={metal} />
          <path d="M34 37 44 26 54 37Z" fill="white" />
        </g>
      ) : (
        <path
          d="m44 23 6 12 13 2-9.5 9.5 2.3 13L44 53.3 32.2 59.5l2.3-13L25 37l13-2Z"
          fill={'url(#' + id + ')'}
          stroke={light}
          strokeWidth="1.4"
        />
      )}
      <path d="m31 59 13 9 13-9" stroke={metal} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="m64 6 2 8 8 2-8 2-2 8-2-8-8-2 8-2Z" fill="white" />
    </svg>
  );
}

export function LeagueTag({ tier, rank, total }: { tier: number; rank: number | null; total: number }) {
  const projected = leagueOutcome(tier, rank, total);
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink">
      <Crest tier={tier} size={22} />
      {LEAGUES[tier]}
      {projected !== tier && (
        <span title={'Haftalık tahmin · ' + LEAGUES[projected] + ' Ligi'}>
          {projected > tier ? (
            <ArrowUp size={15} weight="bold" className="text-ok-ink" aria-label="Terfi bölgesi" />
          ) : (
            <ArrowDown size={15} weight="bold" className="text-bad-ink" aria-label="Düşme bölgesi" />
          )}
        </span>
      )}
    </span>
  );
}

export function LeaguePanel({
  data: l,
  weekEnd,
  hidden,
  weekly,
}: {
  data: LeagueStatus;
  weekEnd: string;
  hidden: boolean;
  weekly: boolean;
}) {
  const diff = l.projected - l.tier;
  const { lastUp, firstDown } = leagueZones(l.total);
  const direction = diff > 0 ? 'Terfi bölgesi' : diff < 0 ? 'Düşme bölgesi' : 'Ligini koruyorsun';
  const status = hidden ? 'Profilin gizli' : !l.rank ? 'Henüz sıralamada değilsin' : direction;
  const Move = hidden ? LockSimple : diff > 0 ? ArrowUp : diff < 0 ? ArrowDown : Equals;
  const next = LEAGUES[l.projected];
  const gap = (l.promotionXp ?? 0) - l.xp;
  const text = hidden
    ? 'Haftalık yarışa katılmak için profilini herkese aç.'
    : !l.rank
      ? 'Bu hafta XP kazanarak sıralamaya katıl.'
      : diff > 0
        ? 'Hafta bu sırada biterse ' + next + ' Ligi’ne yükseleceksin.'
        : diff < 0
          ? 'Hafta bu sırada biterse ' + next + ' Ligi’ne düşeceksin.'
          : l.tier === 3
            ? 'En yüksek ligdesin. Yerini korumak için son %20’nin üzerinde kal.'
            : gap > 0
              ? 'Terfi sınırına ulaşmak için ' + fmt(gap) + ' XP daha kazan.'
              : 'Haftalık sıralamana göre ligin belirlenecek.';
  return (
    <section aria-label="Haftalık lig" className="min-w-0 overflow-hidden rounded-[1.75rem] border border-line bg-surface shadow-lift">
      <div className="grid gap-6 p-5 sm:p-6 xl:grid-cols-[1.15fr_1fr] xl:items-center">
        <div className="flex items-center gap-3 sm:gap-5">
          <div className="hidden sm:block">
            <Crest tier={l.tier} size={88} />
          </div>
          <div className="grid min-w-0 gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl">{LEAGUES[l.tier]} Ligi</h2>
              <span
                className={cx(
                  'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold',
                  diff > 0 ? 'bg-mint text-ok-ink' : diff < 0 ? 'bg-bad/10 text-bad-ink' : 'bg-tint text-link',
                )}
              >
                <Move weight="bold" />
                {status}
              </span>
            </div>
            <p className="text-sm text-muted">{text}</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold">
              {hidden ? (
                <Link href="/ayarlar#profil-gizlilik" className="inline-flex items-center gap-1 text-link">
                  Gizlilik ayarları <ArrowRight />
                </Link>
              ) : l.rank ? (
                <span>
                  Bu hafta #{fmt(l.rank)} · {fmt(l.xp)} XP
                </span>
              ) : (
                <Link className="text-link" href="/gorevler">
                  Görevleri gör →
                </Link>
              )}
              <span className="inline-flex items-center gap-1 text-xs text-muted">
                <Clock size={15} />
                {date(shiftDay(weekEnd, 1))} 00.00’da yenilenir
              </span>
            </div>
          </div>
        </div>
        <div className="relative grid grid-cols-4 gap-1">
          <span className="absolute inset-x-[12.5%] top-8 h-1 rounded-full bg-sunken">
            <span className="block h-full rounded-full bg-primary" style={{ width: (l.tier * 100) / 3 + '%' }} />
          </span>
          {LEAGUES.map((label, i) => (
            <div key={label} aria-current={i === l.tier ? 'step' : undefined} className="relative grid justify-items-center gap-2">
              <span
                className={cx(
                  'grid size-16 place-items-center rounded-full bg-surface',
                  i === l.tier ? 'bg-tint ring-2 ring-primary ring-offset-2 ring-offset-surface' : '',
                )}
              >
                <Crest tier={i} size={i === l.tier ? 54 : 43} />
              </span>
              <span className={cx('text-xs font-semibold sm:text-sm', i === l.tier ? 'text-link' : 'text-muted')}>{label}</span>
            </div>
          ))}
        </div>
      </div>
      {l.history[0] && (
        <p className="mx-5 mb-4 rounded-2xl bg-sunken px-4 py-3 text-sm sm:mx-6">
          Son katıldığın hafta · {date(l.history[0].week)} – {date(shiftDay(l.history[0].week, 6))} · #{l.history[0].rank} ·{' '}
          {fmt(l.history[0].xp)} XP ·{' '}
          <b>
            {LEAGUES[l.history[0].tier]} → {LEAGUES[l.history[0].nextTier]}
          </b>
        </p>
      )}
      <details className="group border-t border-line">
        <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-5 py-4 text-sm font-semibold sm:px-6">
          <span className="inline-flex items-center gap-2 text-link">
            Lig kuralları{l.history.length > 1 ? ' ve geçmişin' : ''}
            <CaretDown className="group-open:rotate-180" />
          </span>
          <span className="text-xs text-muted">
            {weekly && l.total
              ? (lastUp === 1 ? '1. sıra yükselir' : 'İlk ' + lastUp + ' sıra yükselir') +
                (firstDown <= l.total ? ' · ' + firstDown + '. sıra' + (firstDown < l.total ? ' ve sonrası' : '') + ' düşer' : '')
              : 'Haftalık XP sıralaması · İlk %20 yükselir, son %20 düşer'}
          </span>
        </summary>
        <div className="grid gap-3 px-5 pb-5 text-sm text-muted sm:px-6">
          <p>
            Her pazartesi Türkiye saatiyle 00.00’da önceki haftanın genel XP sıralaması kesinleşir. Tüm ligler birlikte yarışır. Aylık
            ve genel toplamlar ligini etkilemez.
          </p>
          <p>
            İlk %20 bir lig yükselir, son %20 bir lig düşer. Kontenjan aşağı yuvarlanır ve en az bir kişidir. Eşit XP aynı sırayı
            paylaşır. Tek katılımcı varsa yükselir.
          </p>
          <p>
            Herkes Bronz’da başlar. Bronz’dan aşağı düşemez, Elmas’tan yukarı çıkamazsın. Gizli profiller ve o hafta XP kazanmayanlar
            liglerini korur.
          </p>
          {l.history.length > 1 && (
            <div className="grid gap-2">
              <strong className="text-ink">Önceki haftalar</strong>
              {l.history.slice(1).map((r) => (
                <p key={r.week}>
                  {date(r.week)} – {date(shiftDay(r.week, 6))} · #{r.rank}/{r.total} · {fmt(r.xp)} XP · {LEAGUES[r.tier]} →{' '}
                  {LEAGUES[r.nextTier]}
                </p>
              ))}
            </div>
          )}
        </div>
      </details>
    </section>
  );
}
