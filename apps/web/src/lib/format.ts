export const num = (n: number, digits = 2) => n.toLocaleString('tr-TR', { maximumFractionDigits: digits });
export const date = (d: string) => new Date(d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul' });
export const shortDate = (d: string) => new Date(d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', timeZone: 'Europe/Istanbul' });
export const size = (b: number) => (b >= 1 << 30 ? `${num(b / (1 << 30), 1)} GB` : b >= 1 << 20 ? `${num(b / (1 << 20), 1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
export const studyTime = (sec: number) => { const m = Math.floor(sec / 60); return m >= 60 ? `${Math.floor(m / 60)} sa ${m % 60} dk` : `${m} dk`; };
const rel = new Intl.RelativeTimeFormat('tr', { numeric: 'auto' });
export function ago(d: string) {
  const s = (Date.parse(d) - Date.now()) / 1000;
  for (const [unit, sec] of [['day', 86400], ['hour', 3600], ['minute', 60]] as const) if (Math.abs(s) >= sec) return Math.abs(s) > 30 * 86400 ? shortDate(d) : rel.format(Math.trunc(s / sec), unit);
  return 'az önce';
}
