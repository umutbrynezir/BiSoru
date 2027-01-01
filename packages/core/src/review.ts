const DAY = 86_400_000;
/** Her doğru tekrardan sonra sorunun kaç gün sonra yeniden geleceği. */
export const REVIEW_INTERVALS = [1, 3, 7, 14, 30] as const;

export function nextReview(box: number, correct: boolean, now = new Date()) {
  if (!correct) return { box: 0, dueAt: new Date(now.getTime() + DAY), learned: false };
  const next = box + 1;
  if (next >= REVIEW_INTERVALS.length) return { box: REVIEW_INTERVALS.length, dueAt: now, learned: true };
  return { box: next, dueAt: new Date(now.getTime() + REVIEW_INTERVALS[next] * DAY), learned: false };
}

const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' });
/** Türkiye saatine göre YYYY-AA-GG. */
export const dayKey = (d = new Date()) => fmt.format(d);
export const shiftDay = (key: string, days: number) =>
  new Date(Date.parse(`${key}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);

/** Bugün henüz çalışılmadıysa seri bozulmaz, dünden geriye sayılır. */
export function streak(activeDays: Iterable<string>, today = dayKey()) {
  const set = new Set(activeDays);
  let cursor = set.has(today) ? today : shiftDay(today, -1);
  let n = 0;
  while (set.has(cursor)) { n++; cursor = shiftDay(cursor, -1); }
  return n;
}
