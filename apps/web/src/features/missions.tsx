'use client';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle,
  Clock,
  FlagCheckered,
  Lightning,
  Books,
  Sun,
  Medal,
  Target,
  Trophy,
  Timer,
} from '@phosphor-icons/react';
import { ANSWER_XP, type Mission, type levelFor, type periodDates } from '@bisoru/core';
import { useApi } from '@/lib/api';
import { cx, LinkButton, LoadError, Skeleton } from '@/ui';
import { LevelMeter } from './level-meter';
import { Private } from './shell';

type Data = {
  tasks: Mission[];
  dates: ReturnType<typeof periodDates>;
  answerXp: number;
  taskXp: number;
  badgeXp: number;
  experience: ReturnType<typeof levelFor>;
};
const icons = {
  daily: Sun,
  ten: Target,
  finish: FlagCheckered,
  focus: Timer,
  days: CalendarCheck,
  sources: Books,
  marathon: Target,
  time: Clock,
};
const useMissions = () => useApi<Data>('/missions', { refreshInterval: 60000, revalidateOnFocus: true, dedupingInterval: 1000 });
const fmt = (n: number) => n.toLocaleString('tr-TR');
const dateLabel = (d: string) =>
  new Date(d + 'T12:00:00Z').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', timeZone: 'Europe/Istanbul' });

export function MissionPreview() {
  const { data } = useMissions();
  if (!data) return null;
  const daily = data.tasks.filter((m) => m.period === 'day');
  return (
    <Link
      href="/gorevler"
      className="flex items-center gap-3 rounded-3xl border border-line bg-surface p-5 shadow-lift transition hover:border-primary"
    >
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-tint text-link">
        <Target size={28} weight="duotone" />
      </span>
      <span className="grid flex-1 gap-1">
        <strong>
          Günlük görevler · {daily.filter((m) => m.done).length}/{daily.length}
        </strong>
        <span className="text-sm text-muted">
          Seviye {data.experience.level} · {fmt(data.experience.xp)} XP
        </span>
      </span>
      <ArrowRight size={20} />
    </Link>
  );
}

export function MissionPage() {
  return (
    <Private reason="Görevlerini görmek için giriş yap.">
      <Dashboard />
    </Private>
  );
}

function Dashboard() {
  const { data, error, mutate } = useMissions();
  if (error) return <LoadError error={error} retry={() => mutate()} />;
  if (!data) return <Skeleton kind="page" />;
  const { dates, tasks, experience, badgeXp, answerXp, taskXp } = data;
  return (
    <div className="grid min-w-0 gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>Görevler</h1>
        <div className="flex flex-wrap gap-2">
          <LinkButton href="/rozetler" variant="secondary" small>
            <Medal weight="duotone" />
            Rozetler
          </LinkButton>
          <LinkButton href="/liderlik" variant="secondary" small>
            <Trophy weight="duotone" />
            Liderlik tablosu
          </LinkButton>
        </div>
      </div>
      <section className="night grid items-center gap-6 rounded-[1.75rem] p-5 shadow-lift sm:p-7 md:grid-cols-[1.15fr_1fr]">
        <div>
          <p className="mb-4 text-sm text-blue-100">Toplam XP dağılımı</p>
          <dl className="grid grid-cols-3 gap-2">
            {[
              ['Sorular', answerXp],
              ['Görevler', taskXp],
              ['Rozetler', badgeXp],
            ].map(([label, n]) => (
              <div key={label} className="grid gap-1">
                <dt className="text-sm text-blue-100">{label}</dt>
                <dd className="figure text-xl sm:text-2xl">
                  {fmt(Number(n))}
                  <span className="ml-1 text-xs text-amber-200">XP</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="rounded-2xl bg-slate-950/35 p-4 ring-1 ring-white/15">
          <LevelMeter value={experience} />
        </div>
      </section>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        {(['day', 'week'] as const).map((period) => {
          const day = period === 'day',
            list = tasks.filter((m) => m.period === period),
            done = list.filter((m) => m.done);
          return (
            <section key={period} className="min-w-0 overflow-hidden rounded-3xl border border-line bg-surface shadow-lift">
              <div
                className={cx(
                  'flex flex-wrap items-center justify-between gap-2 p-5 sm:p-6',
                  day ? 'bg-linear-to-br from-amber-400/15 to-transparent' : 'bg-linear-to-br from-indigo-400/15 to-transparent',
                )}
              >
                <div>
                  <h2 className="flex items-center gap-2 text-xl sm:text-2xl">
                    {day ? (
                      <Sun weight="duotone" className="text-amber-500" />
                    ) : (
                      <CalendarCheck weight="duotone" className="text-link" />
                    )}
                    {day ? 'Günlük' : 'Haftalık'} görevler
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    {day ? dateLabel(dates.today) : dateLabel(dates.week) + ' – ' + dateLabel(dates.weekEnd)}
                  </p>
                </div>
                <div className="text-right">
                  <b>
                    {done.length}/{list.length}
                  </b>
                  <p className="text-xs font-semibold text-link">
                    {done.reduce((n, m) => n + m.xp, 0)} / {list.reduce((n, m) => n + m.xp, 0)} XP
                  </p>
                </div>
              </div>
              <ul className="divide-y divide-line">
                {list.map((m) => (
                  <Task key={m.id} task={m} />
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      <section className="grid gap-2 rounded-3xl border border-line bg-surface p-5 text-sm text-muted">
        <h2 className="text-lg text-ink">XP nasıl kazanılır?</h2>
        <p>
          Her denemede bir soruya verdiğin ilk cevap +{ANSWER_XP} XP kazandırır. Günün sorusu ve yanlış defterindeki her soru günde bir
          kez puan getirir. Şık değiştirmek ek XP kazandırmaz.
        </p>
        <p>
          Görev ödülleri otomatik eklenir. Türkiye saatiyle günlük görevler gece yarısında, haftalık görevler pazartesiye girerken
          yenilenir. Kazandığın XP sende kalır.
        </p>
      </section>
    </div>
  );
}
function Task({ task: m }: { task: Mission }) {
  const Icon = icons[m.id];
  const content = (
    <>
      <span
        className={cx('grid size-10 shrink-0 place-items-center rounded-2xl', m.done ? 'bg-mint text-ok-ink' : 'bg-tint text-link')}
      >
        {m.done ? <CheckCircle size={26} weight="fill" /> : <Icon size={24} weight="duotone" />}
      </span>
      <span className="grid min-w-0 flex-1 gap-1.5">
        <span className="flex flex-wrap items-center justify-between gap-1">
          <strong className="font-display text-base sm:text-lg">{m.name}</strong>
          <span
            className={cx(
              'inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-bold',
              m.done ? 'bg-mint text-ok-ink' : 'bg-tint text-link',
            )}
          >
            <Lightning weight="fill" />+{m.xp} XP
          </span>
        </span>
        <span className="text-sm text-muted">{m.rule}</span>
        <span className="mt-1 flex items-center justify-between text-xs font-semibold text-muted">
          <span>
            {m.current} / {m.goal} {m.unit}
          </span>
          {m.done ? (
            <span className="text-ok-ink">Tamamlandı</span>
          ) : (
            <span className="inline-flex items-center gap-1 text-link">
              {m.current ? 'Devam et' : 'Başla'} <ArrowRight />
            </span>
          )}
        </span>
        <span
          role="progressbar"
          aria-label={m.name}
          aria-valuenow={m.current}
          aria-valuemax={m.goal}
          className="h-1.5 overflow-hidden rounded-full bg-sunken"
        >
          <span
            className={cx('block h-full rounded-full', m.done ? 'bg-ok' : 'bg-primary')}
            style={{ width: (m.current / m.goal) * 100 + '%' }}
          />
        </span>
      </span>
    </>
  );
  const style = 'flex items-start gap-3 p-4 sm:p-5';
  return (
    <li>
      {m.done ? (
        <div className={style}>{content}</div>
      ) : (
        <Link href={m.href} className={cx(style, 'transition hover:bg-sunken/50')}>
          {content}
        </Link>
      )}
    </li>
  );
}
