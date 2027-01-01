export const AI_TASKS = {
  solve: 'Soru çözümü', hint: 'İpucu', explain: 'Konu anlatımı', diagnose: 'Hata analizi',
  similar: 'Benzer soru', quiz: 'Mini test', cards: 'Tekrar kartları', summary: 'Özet',
  plan: 'Çalışma planı', coach: 'Performans analizi', resources: 'Kaynak önerisi',
  draft: 'Yazı asistanı', chat: 'Takip sorusu',
} as const;
export type AiTask = keyof typeof AI_TASKS;
export interface PracticeItem { sources?: {url:string;title:string;checked:string}[]; figure?:import('./figures.js').Figure; question: string; choices: string[]; answer: string; explanation: string }
export interface TutorReply { text: string; exercises?: PracticeItem[]; cards?: { front: string; back: string }[] }
export interface TutorTurn { role: 'user' | 'assistant'; text: string }

/** Sadece x'in sorulduğu, tam sayılı basit denklemlerde sonucu seçeneklerden bağımsız kontrol et. */
export function checkEquation(item: PracticeItem): PracticeItem {
  const q = item.question.replaceAll('−', '-').replaceAll('$', '').trim();
  const equation = q.match(/^([+-]?\d{0,5})\s*(?:x|\(\s*x\s*([+-]\s*\d{1,5})\s*\))\s*([+-]\s*\d{1,5})?\s*=\s*(-?\d{1,6})\s+(.+)$/i);
  if (!equation || !/^(ise x (kaçtır|nedir)|eşitliğinde x (kaçtır|değeri|değerini)|eşitliğinin çözümü|denkleminde x (kaçtır|değeri)|denkleminin çözümü)/iu.test(equation[5])) return item;
  if (/[+\-=*/^²\d]|değildir/.test(equation[5]) || !item.choices.every(c => /^-?\d+$/.test(c))) return item;
  const a = Number(/^[+-]?$/.test(equation[1]) ? equation[1] + '1' : equation[1]);
  const b = a * Number(equation[2]?.replace(/\s/g, '') || 0) + Number(equation[3]?.replace(/\s/g, '') || 0);
  const c = Number(equation[4]), x = (c - b) / a;
  if (!Number.isSafeInteger(x)) return item;
  const choices = [...item.choices];
  let index = choices.findIndex(v => Number(v) === x);
  if (index < 0) {
    index = 'ABCD'.indexOf(item.answer);
    if (index < 0) return item;
    choices[index] = String(x);
  }
  const first = equation[2] ? `Parantezi açıp sabitleri birleştirirsek $${a}x ${b >= 0 ? '+' : '-'} ${Math.abs(b)} = ${c}$ olur. ` : '';
  const step = b ? `Her iki ${b > 0 ? 'taraftan' : 'tarafa'} ${Math.abs(b)} ${b > 0 ? 'çıkarınca' : 'ekleyince'} $${a}x = ${c - b}$ kalır. ` : '';
  const explanation = first + step + `Her iki tarafı $${a}$ ile bölersek $x = ${x}$ bulunur.`;
  return { ...item, answer: 'ABCD'[index], choices, explanation };
}
