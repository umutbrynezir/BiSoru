'use client';
import { useEffect, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { X, Lightning, Target } from '@phosphor-icons/react';
import { badgeCatalog, missions, levelFor, type Badge } from '@bisoru/core';
import { api, mutate, useMe } from '@/lib/api';
import { Emblem } from './emblem';
import styles from './celebration.module.css';

type Result = ReturnType<typeof levelFor> & { activity: { kind: string; xp: number }[]; unlocks: { badgeId: string; xp: number }[] };
type Win = { tasks: string[]; badges: Badge[]; xp: number; level: number; up: boolean };

export function Celebration() {
  const { me } = useMe();
  return me ? <Listener key={me.id} username={me.username} /> : null;
}
function Listener({ username }: { username: string }) {
  const [queue, setQueue] = useState<Win[]>([]);
  const current = queue[0];
  const [quick, setQuick] = useState<{ xp: number } | null>(null);
  useEffect(() => {
    if (!quick) return;
    const id = setTimeout(() => setQuick(null), 1600);
    return () => clearTimeout(id);
  }, [quick]);
  const dismiss = () => setQueue((items) => items.slice(1));
  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(() => setQueue((items) => items.slice(1)), 5500);
    return () => clearTimeout(timer);
  }, [current]);
  useEffect(() => {
    let busy = false,
      again = false,
      disposed = false;
    const check = async () => {
      if (document.hidden || disposed) return;
      if (busy) {
        again = true;
        return;
      }
      busy = true;
      try {
        const data = await api<Result>('POST', '/progress/claim');
        if (disposed || (!data.unlocks.length && !data.activity.length)) return;
        const tasks = data.activity.flatMap((a) => missions.filter((m) => m.id === a.kind).map((m) => m.name));
        const badges = data.unlocks.flatMap(({ badgeId, xp }) => {
          const item = badgeCatalog.find((b) => b.id === badgeId);
          return item ? [{ ...item, xp, earned: true, current: item.goal }] : [];
        });
        const xp = badges.reduce((n, b) => n + b.xp, 0) + data.activity.reduce((n, a) => n + a.xp, 0);
        const up = levelFor(data.xp - xp).level < data.level;
        if (!badges.length && !tasks.length && !up) setQuick((prev) => ({ xp: xp + (prev?.xp ?? 0) }));
        else setQueue((q) => [...q, { tasks, badges, xp, level: data.level, up }]);
        void mutate('/users/' + encodeURIComponent(username));
        void mutate('/missions');
        void mutate((key) => typeof key === 'string' && key.startsWith('/leaderboard'));
      } catch {
        /* Bağlantı geri geldiğinde yeniden kontrol edilir. */
      } finally {
        busy = false;
        if (again) {
          again = false;
          void check();
        }
      }
    };
    const first = setTimeout(check, 0);
    const poll = setInterval(check, 60000);
    window.addEventListener('bisoru:progress', check);
    window.addEventListener('online', check);
    document.addEventListener('visibilitychange', check);
    return () => {
      disposed = true;
      clearTimeout(first);
      clearInterval(poll);
      window.removeEventListener('bisoru:progress', check);
      window.removeEventListener('online', check);
      document.removeEventListener('visibilitychange', check);
    };
  }, [username]);
  if (!current)
    return quick ? (
      <div
        role="status"
        className="pointer-events-none fixed right-5 top-20 z-[100] flex items-center gap-1 rounded-full bg-slate-900 px-4 py-2 text-sm font-bold text-amber-200 shadow-lift"
      >
        <Lightning weight="fill" />+{quick.xp} XP
      </div>
    ) : null;
  const { badges, tasks, xp, level, up } = current;
  const title = badges.length
    ? badges.length === 1
      ? 'Yeni rozet kazandın!'
      : badges.length + ' yeni rozet kazandın!'
    : tasks.length
      ? 'Görev tamamlandı!'
      : 'Seviye atladın!';
  const names = [...new Set([...badges.map((b) => b.name), ...tasks])];
  return (
    <aside role="status" aria-live="polite" className={styles.stage} key={badges[0]?.id ?? tasks[0] ?? level}>
      <div aria-hidden className={styles.burst}>
        {Array.from({ length: 30 }, (_, i) => {
          const angle = (i * 137.5 * Math.PI) / 180,
            r = 110 + ((i * 37) % 185);
          return (
            <i
              key={i}
              style={
                {
                  '--x': Math.cos(angle) * r + 'px',
                  '--y': Math.sin(angle) * r * 0.65 + 8 + 'px',
                  '--delay': (i % 6) * 38 + 'ms',
                  background: ['#ffe399', '#f8ac4a', '#a5c8ff', '#78eed6', '#dbb6ff'][i % 5],
                } as CSSProperties
              }
            />
          );
        })}
      </div>
      <div className={styles.card}>
        <Link
          href={badges.length ? '/rozetler' : '/gorevler'}
          onClick={dismiss}
          className="flex min-w-0 items-center gap-3 p-4 sm:gap-5 sm:p-5"
        >
          <span className={styles.medal}>
            {badges.length ? <Emblem badge={badges[0]} /> : <Target size={54} color="#ffe393" weight="duotone" />}
          </span>
          <span className="relative grid min-w-0 gap-1">
            <span className="text-xs font-semibold tracking-wide text-blue-100">
              {title}
              {badges.length > 0 && tasks.length > 0 ? ' · ' + tasks.length + ' görev tamamlandı' : ''}
            </span>
            <strong className="font-display text-lg leading-tight text-white sm:text-xl">
              {names.length ? names.slice(0, 3).join(' · ') : 'Soru çözdün'}
              {names.length > 3 ? ' +' + (names.length - 3) : ''}
            </strong>
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-bold text-amber-200">
              <span className="inline-flex items-center gap-1">
                <Lightning weight="fill" />+{xp.toLocaleString('tr-TR')} XP
              </span>
              {up && <span className="rounded-full bg-amber-200 px-2 py-0.5 text-xs text-slate-950">{level}. seviyeye ulaştın!</span>}
            </span>
          </span>
        </Link>
        <button
          type="button"
          aria-label="Kutlamayı kapat"
          onClick={dismiss}
          className="relative m-1 grid size-9 shrink-0 place-items-center self-start rounded-full text-white hover:bg-white/15"
        >
          <X size={17} />
        </button>
      </div>
    </aside>
  );
}
