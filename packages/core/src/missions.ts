import { dayKey, shiftDay } from './review.js';

export const ANSWER_XP = 5;
export function periodDates(today = dayKey()) {
  const weekday = (new Date(today + 'T00:00:00Z').getUTCDay() + 6) % 7;
  const week = shiftDay(today, -weekday);
  const month = today.slice(0, 7) + '-01';
  return { today, week, month, weekEnd: shiftDay(week, 6), monthEnd: shiftDay(shiftDay(month, 31).slice(0, 7) + '-01', -1) };
}
export const missions = [
  {
    id: 'daily',
    period: 'day',
    name: 'Günün sorusu',
    rule: 'Günün sorusunu yanıtla.',
    goal: 1,
    unit: 'soru',
    xp: 20,
    href: '/#gunun-sorusu',
  },
  { id: 'ten', period: 'day', name: 'Isınma turu', rule: 'Bugün 10 soru cevapla.', goal: 10, unit: 'soru', xp: 30, href: '/coz' },
  {
    id: 'finish',
    period: 'day',
    name: 'Son noktayı koy',
    rule: 'En az bir sorusunu cevapladığın bir testi bitir.',
    goal: 1,
    unit: 'test',
    xp: 40,
    href: '/coz',
  },
  {
    id: 'focus',
    period: 'day',
    name: 'Odak zamanı',
    rule: 'Testlerde veya Pomodoro ile 25 dakika çalış.',
    goal: 25,
    unit: 'dk',
    xp: 40,
    href: '/istatistikler#pomodoro',
  },
  {
    id: 'days',
    period: 'week',
    name: 'İstikrarlı adımlar',
    rule: '4 farklı günde en az bir soru cevapla.',
    goal: 4,
    unit: 'gün',
    xp: 120,
    href: '/coz',
  },
  {
    id: 'sources',
    period: 'week',
    name: 'Keşif rotası',
    rule: '3 farklı kaynaktan en az birer soru cevaplayıp testleri bitir.',
    goal: 3,
    unit: 'kaynak',
    xp: 100,
    href: '/kutuphane',
  },
  {
    id: 'marathon',
    period: 'week',
    name: 'Soru maratonu',
    rule: 'Bu hafta 75 soru cevapla.',
    goal: 75,
    unit: 'soru',
    xp: 150,
    href: '/coz',
  },
  {
    id: 'time',
    period: 'week',
    name: 'Derin çalışma',
    rule: 'Testlerde veya Pomodoro ile toplam 150 dakika çalış.',
    goal: 150,
    unit: 'dk',
    xp: 180,
    href: '/istatistikler#pomodoro',
  },
] as const;
export type MissionId = (typeof missions)[number]['id'];
export type Mission = (typeof missions)[number] & { current: number; done: boolean };
export function missionProgress(values: Record<MissionId, number>, saved: ReadonlySet<string>): Mission[] {
  return missions.map((m) => {
    const done = saved.has(m.id) || values[m.id] >= m.goal;
    return { ...m, current: done ? m.goal : values[m.id], done };
  });
}
