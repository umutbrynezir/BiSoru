export const CHOICES = ['A', 'B', 'C', 'D', 'E'] as const;
export type Choice = (typeof CHOICES)[number];
export type Outcome = 'correct' | 'wrong' | 'blank' | 'unkeyed';

export interface KeyedQuestion { number: number; answer: string | null; subject: string; topic: string | null }
export interface GivenAnswer { number: number; choice: string | null }
export interface Tally { correct: number; wrong: number; blank: number; net: number }
export interface Score extends Tally {
  outcomes: Record<number, Outcome>;
  subjects: ({ name: string } & Tally)[];
  topics: ({ subject: string; name: string } & Tally)[];
}

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Beş seçenekte dört yanlış, dört seçenekte üç yanlış bir doğruyu götürür. */
export const computeNet = (correct: number, wrong: number, choiceCount = 5) =>
  round2(correct - wrong / (choiceCount - 1));

export function scoreAttempt(questions: KeyedQuestion[], answers: GivenAnswer[], choiceCount = 5): Score {
  const given = new Map(answers.map((a) => [a.number, a.choice]));
  const outcomes: Record<number, Outcome> = {};
  const total: Tally = { correct: 0, wrong: 0, blank: 0, net: 0 };
  const subjects = new Map<string, { name: string } & Tally>();
  const topics = new Map<string, { subject: string; name: string } & Tally>();
  for (const q of questions) {
    if (!q.answer) { outcomes[q.number] = 'unkeyed'; continue; }
    const choice = given.get(q.number);
    const outcome = !choice ? 'blank' : choice === q.answer ? 'correct' : 'wrong';
    outcomes[q.number] = outcome;
    const buckets: Tally[] = [total];
    if (!subjects.has(q.subject)) subjects.set(q.subject, { name: q.subject, correct: 0, wrong: 0, blank: 0, net: 0 });
    buckets.push(subjects.get(q.subject)!);
    if (q.topic) {
      const id = `${q.subject}\u0000${q.topic}`;
      if (!topics.has(id)) topics.set(id, { subject: q.subject, name: q.topic, correct: 0, wrong: 0, blank: 0, net: 0 });
      buckets.push(topics.get(id)!);
    }
    for (const b of buckets) b[outcome]++;
  }
  const all = [total, ...subjects.values(), ...topics.values()];
  for (const t of all) t.net = computeNet(t.correct, t.wrong, choiceCount);
  return { ...total, outcomes, subjects: [...subjects.values()], topics: [...topics.values()] };
}

/**
 * "ABCDE", "1-A 2-B" veya "1A2B" biçimlerini okur. Boş veya iptal soru için "X" ya da "-" yazılır.
 * Sonuç, 1'den başlayan soru numarasından cevaba bir eşlemedir.
 */
export function parseAnswerKey(text: string): Map<number, Choice | null> {
  const src = text.toUpperCase();
  const out = new Map<number, Choice | null>();
  const val = (c: string) => (c === 'X' || c === '-' ? null : (c as Choice));
  if (/\d/.test(src)) {
    for (const m of src.matchAll(/(\d{1,3})\s*[-.):=]?\s*([A-EX])/g)) {
      const n = Number(m[1]);
      if (n > 0) out.set(n, val(m[2]));
    }
    return out;
  }
  let n = 0;
  for (const c of src) if (/[A-EX-]/.test(c)) out.set(++n, val(c));
  return out;
}

export const formatDuration = (total: number) => {
  const s = Math.max(0, Math.floor(total));
  const h = Math.floor(s / 3600);
  const p = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}` : `${p(Math.floor(s / 60))}:${p(s % 60)}`;
};
