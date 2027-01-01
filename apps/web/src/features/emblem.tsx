import {
  BookmarkSimple,
  BookOpen,
  Books,
  CalendarCheck,
  CalendarDots,
  ChartLineUp,
  Check,
  CheckCircle,
  ChatsCircle,
  Clock,
  Crown,
  Diamond,
  Eye,
  FilePlus,
  Fire,
  FlagCheckered,
  GraduationCap,
  HandHeart,
  Hourglass,
  Lightning,
  Medal,
  NotePencil,
  PencilSimple,
  RocketLaunch,
  SealCheck,
  Sparkle,
  Star,
  Sun,
  Target,
  Timer,
  Trophy,
  type Icon,
} from '@phosphor-icons/react';
import type { Badge, BadgeGroup, BadgeMetric } from '@bisoru/core';
import { cx } from '@/ui';
export const palette: Record<BadgeGroup, [string, string]> = {
  questions: ['#367fff', '#183fbc'],
  exams: ['#885bea', '#5926a1'],
  streaks: ['#ff9038', '#cc3b13'],
  daily: ['#0eb8c8', '#00658c'],
  review: ['#16bb86', '#00694e'],
  library: ['#ea559c', '#9d175d'],
  community: ['#e7a71b', '#b56403'],
};
const symbols: Record<BadgeMetric, Icon[]> = {
  answered: [PencilSimple, Lightning, Star, Diamond, Trophy, RocketLaunch, Crown],
  bestDay: [Sun],
  finished: [FlagCheckered, CheckCircle, Medal, GraduationCap, Crown],
  perfect: [Target],
  different: [BookOpen, Books],
  days: [CalendarDots, CalendarCheck, SealCheck],
  streak: [Fire, Lightning, Star, RocketLaunch, Crown],
  daily: [Sun, CalendarCheck, Star, Trophy],
  minutes: [Clock, Timer, Hourglass, Medal],
  learned: [Check, Sparkle, ChartLineUp, GraduationCap],
  notes: [NotePencil, BookOpen, Eye],
  mastered: [SealCheck],
  saved: [BookmarkSimple, BookOpen, Books],
  published: [HandHeart, Star],
  created: [FilePlus, Sparkle, Crown],
  threads: [ChatsCircle, Lightning],
  replies: [NotePencil, HandHeart, Star],
  accepted: [HandHeart, GraduationCap, Trophy],
};
export function Emblem({ badge: b, large = false }: { badge: Badge; large?: boolean }) {
  const Glyph = symbols[b.metric][b.tier - 1] ?? Medal;
  const [light, dark] = palette[b.group];
  return (
    <span aria-hidden className={cx('relative inline-grid shrink-0 place-items-center', large ? 'size-28' : 'size-[4.25rem]')}>
      <svg viewBox="0 0 80 80" className="absolute inset-0 size-full overflow-visible">
        <path d="M21 43L10 74l14-4 8 9 8-26 9 26 8-9 13 4-11-31Z" fill={b.earned ? dark : '#94a3b8'} opacity={b.earned ? 1 : 0.38} />
        <path d="M27 55l-5 15m31-15 5 15" stroke="#fff" strokeWidth="2" opacity=".7" />
        <path
          d="M40 2 55 6 67 17 73 32 70 48 60 61 47 67 33 67 20 61 10 48 7 32 13 17 25 6Z"
          fill={b.earned ? '#e9a224' : '#c6d2e4'}
        />
        <circle cx="40" cy="34" r="30" fill={b.earned ? '#ffe49b' : '#e5ebf5'} />
        <circle cx="40" cy="34" r="26" fill={b.earned ? dark : '#fbfdff'} stroke={b.earned ? '#ac6505' : '#bcc9dc'} />
        <path d="M16 34a24 24 0 0 1 48 0Q40 25 16 41Z" fill={light} opacity={b.earned ? 0.8 : 0.13} />
        <circle
          cx="40"
          cy="34"
          r="22"
          stroke={b.earned ? '#fff' : light}
          strokeDasharray="1 4"
          strokeWidth="1.5"
          fill="none"
          opacity=".55"
        />
        {b.earned && <path d="M62 0l2.7 7L72 10l-7.3 2.7L62 20l-2.7-7.3L52 10l7.3-3Z" fill="#ffdc76" />}
      </svg>
      <Glyph
        className="relative -translate-y-[21%]"
        weight={b.earned ? 'fill' : 'duotone'}
        size={large ? 43 : 27}
        color={b.earned ? '#fff' : dark}
      />
    </span>
  );
}
