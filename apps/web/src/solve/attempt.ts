import { create } from 'zustand';
import type { Choice } from '@bisoru/core';
import { api } from '@/lib/api';
import type { ActiveAttempt, Answer } from '@/lib/types';
import { queue } from './store';

interface State { id: string | null; limitSec: number | null; elapsed: number; running: boolean; answers: Record<number, Answer>; active: number; total: number }
const blank: State = { id: null, limitSec: null, elapsed: 0, running: false, answers: {}, active: 1, total: 0 };
export const useAttempt = create<State>(() => blank);
const { getState: get, setState: set } = useAttempt;
const path = (id: string) => `/attempts/${id}`;

/** Son işaretlemeden bu yana geçen süre. Hangi soru işaretlenirse ona yazılır. */
let sinceMark = 0;
let lastTick = 0;

export function openAttempt(a: ActiveAttempt | null, total: number) {
  sinceMark = 0;
  lastTick = Date.now();
  if (!a) { set({ ...blank, total }); return; }
  const local = queue.pending<{ elapsedSec: number; answers: Answer[] }>(path(a.id));
  const answers = Object.fromEntries([...a.answers, ...(local?.answers ?? [])].map(({ number, choice, flagged, seconds, page }) => [number, { number, choice, flagged, seconds, page }]));
  let active = 1;
  while (active < total && answers[active]?.choice) active++;
  set({ id: a.id, limitSec: a.limitSec, elapsed: Math.max(a.elapsedSec, local?.elapsedSec ?? 0), running: true, answers, active, total });
  if (local) save(0);
}
export const save = (delay?: number) => { const s = get(); if (s.id) queue.put(path(s.id), { elapsedSec: Math.floor(s.elapsed), answers: Object.values(s.answers) }, delay); };

export function mark(number: number, change: { choice?: Choice; flag?: true }, page: number) {
  const s = get();
  if (!s.id || number < 1 || number > s.total) return;
  const old = s.answers[number] ?? { number, choice: null, flagged: false, seconds: 0, page: null };
  const choice = change.choice ? (old.choice === change.choice ? null : change.choice) : old.choice;
  const next = { ...old, choice, flagged: change.flag ? !old.flagged : old.flagged, seconds: old.seconds + Math.floor(sinceMark), page };
  sinceMark = 0;
  set({ answers: { ...s.answers, [number]: next }, active: change.choice && choice && !old.choice ? Math.min(s.total, number + 1) : number });
  save();
}

/** Saniyede bir çağrılır. Geri sayım sekme arkadayken de sürer, kronometre durur. */
export function tick(visible: boolean) {
  const now = Date.now(), gone = (now - lastTick) / 1000;
  lastTick = now;
  const s = get();
  if (!s.id || !s.running || (!visible && !s.limitSec)) return;
  const add = s.limitSec ? gone : Math.min(gone, 2);
  const elapsed = s.limitSec ? Math.min(s.limitSec, s.elapsed + add) : s.elapsed + add;
  sinceMark += add;
  set({ elapsed });
  if (Math.floor(elapsed / 20) !== Math.floor(s.elapsed / 20)) save();
}
export const toggleRun = () => { lastTick = Date.now(); set((s) => ({ running: !s.running })); save(); };

export async function start(resourceId: string, limitSec: number | null, total: number) {
  openAttempt(await api<ActiveAttempt>('POST', `/solve/${resourceId}/attempts`, { limitSec }), total);
}
export async function finish(includeBlank: boolean) {
  const { id } = get();
  if (!id) return null;
  save(0);
  if (!(await queue.flush())) throw new Error('Cevapların henüz kaydedilemedi. Bağlantını kontrol edip yeniden dene.');
  set({ running: false });
  await api('POST', `${path(id)}/finish`, { includeBlank });
  set({ ...blank, total: get().total });
  return id;
}
