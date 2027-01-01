'use client';
import { useState } from 'react';
import { ArrowRight, ArrowUpRight, CheckCircle, LockSimple, Medal, Trophy, Lightning } from '@phosphor-icons/react';
import { Emblem, palette } from './emblem';
import { LevelMeter } from './level-meter';
import { BADGE_GROUPS, type Badge, levelFor, type BadgeMetric } from '@bisoru/core';
import { useApi, useMe } from '@/lib/api';
import { Button, cx, Dialog, LinkButton, LoadError, Select, Skeleton } from '@/ui';
import { Private } from './shell';

const study = ['/coz', 'Soru çöz'];
const forum = ['/forum', 'Foruma git'];
const review = ['/yanlislar', 'Yanlış defterini aç'];
const actions: Record<BadgeMetric, string[]> = {
  answered: study,
  bestDay: study,
  finished: study,
  different: ['/kutuphane', 'Kaynak keşfet'],
  perfect: study,
  streak: study,
  days: study,
  daily: ['/#gunun-sorusu', 'Günün sorusuna git'],
  minutes: ['/istatistikler#pomodoro', 'Pomodoro’ya git'],
  learned: review,
  notes: review,
  mastered: review,
  saved: ['/kutuphane', 'Kütüphaneyi aç'],
  published: ['/kutuphane?scope=mine', 'Kaynak paylaş'],
  created: ['/soru-atolyesi', 'Soru Atölyesi’ni aç'],
  threads: forum,
  replies: forum,
  accepted: forum,
};
const fmt = (n: number) => n.toLocaleString('tr-TR');
const ratio = (b: Badge) => (b.earned ? 1 : (b.current ?? 0) / b.goal);
const percent = (n: number) =>
  n.toLocaleString('tr-TR', { style: 'percent', maximumFractionDigits: n > 0 && (n < 0.01 || n > 0.99) ? 2 : 1 });

function Meter({ badge: b }: { badge: Badge }) {
  if (b.current === null) return null;
  return (
    <span className="grid w-full gap-2">
      <span className="flex flex-wrap items-center justify-between gap-1 text-xs text-muted tabular-nums">
        <span>
          {fmt(b.current)} / {fmt(b.goal)} {b.unit}
        </span>
        {b.earned ? <CheckCircle weight="fill" className="text-ok-ink" size={16} /> : <span>{percent(ratio(b))}</span>}
      </span>
      <span
        role="progressbar"
        aria-label={b.name}
        aria-valuenow={b.current}
        aria-valuemax={b.goal}
        className="h-1.5 overflow-hidden rounded-full bg-sunken"
      >
        <span
          className="block h-full rounded-full"
          style={{ width: ratio(b) * 100 + '%', background: b.earned ? 'var(--ok)' : palette[b.group][0] }}
        />
      </span>
    </span>
  );
}

function BadgeDialog({ badge: b, mine, close }: { badge: Badge; mine: boolean; close: () => void }) {
  const [href, label] = actions[b.metric];
  return (
    <Dialog title={b.name} onClose={close}>
      <div className="grid justify-items-center gap-5 text-center">
        <Emblem badge={b} large />
        <span className="inline-flex items-center gap-1 rounded-full bg-tint px-3 py-1 font-bold text-link">
          <Lightning weight="fill" />+{fmt(b.xp)} XP
        </span>
        <div>
          <p className="mb-1 text-sm font-semibold text-link">
            {BADGE_GROUPS[b.group]} · {b.earned ? 'Kazanıldı' : 'Kilitli'}
          </p>
          <p className="text-lg font-semibold">{b.rule}</p>
        </div>
        {mine && <Meter badge={b} />}
        {mine && !b.earned && b.current !== null && (
          <p className="text-muted">
            Hedefe {fmt(b.goal - b.current)} {b.unit} kaldı.
          </p>
        )}
        {['streak', 'days'].includes(b.metric) && (
          <p className="text-sm text-muted">
            Bir soru cevaplanan veya en az bir dakika çalışılan günler sayılır. Seri rozetleri en uzun seriye göre hesaplanır.
          </p>
        )}
        {b.metric === 'minutes' && (
          <p className="text-sm text-muted">Testlerde ve tamamlanan Pomodoro oturumlarında kaydedilen süreler sayılır.</p>
        )}
        {b.metric === 'mastered' && (
          <p className="text-sm text-muted">Yanlış defterinde aynı soruyu beş tekrar aşamasında doğru yanıtla.</p>
        )}
        {mine && !b.earned ? (
          <LinkButton href={href} onClick={close}>
            {label}
            <ArrowRight />
          </LinkButton>
        ) : (
          <Button variant="secondary" onClick={close}>
            Tamam
          </Button>
        )}
      </div>
    </Dialog>
  );
}

export function BadgeShelf({ badges, xp, mine, full = false }: { badges: Badge[]; xp: number; mine: boolean; full?: boolean }) {
  const [filter, setFilter] = useState('all');
  const [group, setGroup] = useState('');
  const [selected, select] = useState<string | null>(null);
  const [expanded, expand] = useState(false);
  const detail = badges.find((b) => b.id === selected);
  const earned = badges.filter((b) => b.earned).length;
  const share = earned / badges.length;

  const all = badges.slice().sort((a, b) => ratio(b) - ratio(a) || a.goal - b.goal);
  const near = all.find((b) => !b.earned);
  const visible = all.filter(
    (b) =>
      (!group || b.group === group) &&
      (filter === 'all' || (filter === 'earned' ? b.earned : filter === 'progress' ? !b.earned && !!b.current : !b.earned)),
  );
  const count = full || expanded ? visible.length : 8;
  const filters: Record<string, string> = { all: 'Tüm rozetler', earned: 'Kazanılanlar', locked: 'Kilitli rozetler' };
  if (mine) filters.progress = 'Devam edenler';
  return (
    <section id="rozetler" className="grid scroll-mt-24 gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {full ? <h1>Rozetler</h1> : <h2 className="text-2xl">Rozetler</h2>}
        {full && (
          <div className="flex flex-wrap gap-2">
            <LinkButton small variant="secondary" href="/gorevler">
              <Lightning weight="fill" />
              Görevler
            </LinkButton>
            <LinkButton small variant="secondary" href="/liderlik">
              <Trophy weight="duotone" />
              Liderlik tablosu
            </LinkButton>
          </div>
        )}
        {mine && !full && (
          <LinkButton small variant="secondary" href="/rozetler">
            Koleksiyonu aç
            <ArrowUpRight />
          </LinkButton>
        )}
      </div>
      <div className="night flex flex-wrap items-center gap-6 rounded-[1.75rem] p-5 !shadow-lift sm:p-7">
        <div className="flex flex-1 basis-56 items-center gap-5">
          <div className="relative grid size-[5.25rem] shrink-0 place-items-center">
            <svg className="absolute inset-0 -rotate-90" viewBox="0 0 80 80" aria-hidden>
              <circle cx="40" cy="40" r="36" stroke="#ffffff24" fill="none" strokeWidth="6" />
              {!!earned && (
                <circle
                  cx="40"
                  cy="40"
                  r="36"
                  pathLength="100"
                  strokeDasharray={share * 100 + ' 100'}
                  stroke="#ffd47a"
                  strokeLinecap="round"
                  strokeWidth="6"
                  fill="none"
                />
              )}
            </svg>
            <Trophy weight="duotone" size={40} color="#ffd47a" />
          </div>
          <div>
            <p className="text-sm text-blue-100">Kazanılan rozetler</p>
            <p className="figure my-1 text-4xl">
              {earned}
              <span className="text-2xl text-blue-200"> / {badges.length}</span>
            </p>
            <p className="text-sm text-blue-100">{percent(share)} tamamlandı</p>
          </div>
        </div>
        <div className="min-w-0 grow basis-56">
          <LevelMeter value={levelFor(xp)} />
        </div>
        {mine && near && (
          <button
            type="button"
            className="flex flex-1 basis-72 items-center gap-4 rounded-2xl border border-white/15 bg-white/[.07] p-4 text-left transition hover:bg-white/15"
            onClick={() => select(near.id)}
          >
            <Emblem badge={near} />
            <span className="grid flex-1 gap-1">
              <span className="text-xs font-semibold text-blue-200">Sıradaki hedef · +{fmt(near.xp)} XP</span>
              <strong className="text-lg">{near.name}</strong>
              <span className="text-sm text-blue-100">{near.rule}</span>
            </span>
            <ArrowRight size={20} className="shrink-0" />
          </button>
        )}
        {!near && <p className="font-semibold text-amber-200">Koleksiyon tamamlandı!</p>}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Rozet kategorileri" className="flex flex-wrap gap-1.5">
          {Object.entries({ '': 'Tümü', ...BADGE_GROUPS }).map(([key, label]) => (
            <button
              type="button"
              key={key}
              aria-pressed={key === group}
              onClick={() => {
                setGroup(key);
                expand(false);
              }}
              className={cx(
                'min-h-10 rounded-full border px-2.5 text-sm font-semibold transition sm:px-3.5',
                key === group
                  ? 'border-primary bg-primary text-white'
                  : 'border-line bg-surface text-muted hover:border-edge/60 hover:text-ink',
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <Select
          aria-label="Kazanma durumu"
          className="!min-h-10 !w-auto text-sm"
          options={filters}
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            expand(false);
          }}
        />
      </div>
      {!visible.length ? (
        <div role="status" className="grid justify-items-center gap-3 rounded-3xl border border-line bg-surface p-7 text-center">
          <Medal size={32} className="text-muted" />
          <p>Bu filtreye uyan rozet yok.</p>
          <Button
            variant="secondary"
            small
            onClick={() => {
              setFilter('all');
              setGroup('');
            }}
          >
            Tümünü göster
          </Button>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 [overflow-wrap:anywhere] sm:grid-cols-3 xl:grid-cols-4 sm:gap-4">
          {visible.slice(0, count).map((b) => (
            <li key={b.id}>
              <button
                type="button"
                onClick={() => select(b.id)}
                aria-label={b.name + ' · ' + (b.earned ? 'Kazanıldı' : 'Kilitli')}
                className={cx(
                  'group flex h-full w-full flex-col items-start gap-3 rounded-3xl border bg-surface p-3 min-[375px]:p-4 text-left transition hover:border-link/40 hover:shadow-lift sm:p-5',
                  b.earned ? 'border-ok/30 bg-linear-to-br from-mint/65 to-surface' : 'border-line',
                )}
              >
                <span className="flex w-full flex-wrap items-start justify-between gap-1">
                  <span className="transition-transform group-hover:-translate-y-1 motion-reduce:transform-none">
                    <Emblem badge={b} />
                  </span>
                  {b.earned ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2 py-1 text-xs font-semibold text-ok-ink">
                      <CheckCircle weight="fill" size={16} />
                      <span className="max-sm:sr-only">Kazanıldı</span>
                    </span>
                  ) : (
                    <LockSimple size={17} className="text-muted" aria-label="Kilitli" />
                  )}
                </span>
                <span className="grid flex-1 content-start gap-1">
                  <span className="flex items-center gap-1 text-xs font-bold text-link">
                    <Lightning size={14} weight="fill" />+{fmt(b.xp)} XP
                  </span>
                  <span className="text-xs font-semibold text-muted">{BADGE_GROUPS[b.group]}</span>
                  <strong className="font-display text-base leading-tight sm:text-lg">{b.name}</strong>
                  <span className="text-sm text-muted">{b.rule}</span>
                </span>
                {mine && <Meter badge={b} />}
              </button>
            </li>
          ))}
        </ul>
      )}
      {!full && visible.length > 8 && (
        <Button variant="secondary" className="justify-self-center" onClick={() => expand(!expanded)}>
          {expanded ? 'Daha az göster' : 'Tümünü göster (' + visible.length + ')'}
        </Button>
      )}
      {detail && <BadgeDialog badge={detail} mine={mine} close={() => select(null)} />}
    </section>
  );
}
export const Collection = () => (
  <Private reason="Rozetlerini görmek için giriş yap.">
    <Mine />
  </Private>
);
function Mine() {
  const { me } = useMe();
  const { data, error, mutate } = useApi<{ badges: Badge[]; experience: { xp: number } }>(
    '/users/' + encodeURIComponent(me!.username),
    {
      revalidateOnFocus: true,
    },
  );
  if (error) return <LoadError error={error} retry={() => mutate()} />;
  if (!data) return <Skeleton kind="page" />;
  return <BadgeShelf xp={data.experience.xp} badges={data.badges} mine full />;
}
