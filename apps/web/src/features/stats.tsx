'use client';
import Link from 'next/link';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { create } from 'zustand';
import { Pause, Play } from '@phosphor-icons/react';
import { dayKey, EXAM_DATES, formatDuration, shiftDay } from '@bisoru/core';
import { api, mutate, useApi, useMe } from '@/lib/api';
import { num, shortDate, studyTime } from '@/lib/format';
import type { Stats } from '@/lib/types';
import { Button, cx, Empty, IconButton, LinkButton, LoadError, Select, Skeleton, toast, toastError } from '@/ui';
import { Banner } from '@/ui/banner';
import { ContinueCard, Fill } from './resource-bits';
import { Table } from './result';
import { AiButton } from './tutor';
import { progress } from './tutor/assistant';
import { Private } from './shell';

export const StatsPage = () => <Private reason="İstatistikler çözdüğün sorulardan hesaplanır."><Panel /></Private>;
function Panel() {
  const { data: s, error, mutate: reload } = useApi<Stats>('/stats');
  const { me } = useMe();
  if (error) return <LoadError error={error} retry={() => reload()} />;
  if (!s) return <Skeleton kind="page" />;
  const exam = EXAM_DATES.find((e) => e.id === me?.examType) ?? EXAM_DATES[0];
  const facts: [string, string][] = [['Bugünkü çalışma', studyTime(s.today.seconds)], ['Çalışma serisi', `${s.today.streak} gün`], [exam.name, `${Math.max(0, Math.ceil((Date.parse(exam.at) - Date.now()) / 864e5))} gün`]];
  return (
    <div className="grid gap-14">
      <div className="grid gap-6"><Banner art="istatistik" title="İstatistikler" text="Netlerin, sürelerin ve zorlandığın konular tek yerde.">
        <AiButton label="AI çalışma koçu" tasks={['coach', 'plan', 'quiz', 'cards']} context={progress(s)} /></Banner>
        <Insight s={s} />
        <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <section className="grid content-start gap-8 rounded-[1.5rem] bg-surface p-6 shadow-lift sm:p-8"><div><h2>Bugünün hedefi</h2><p className="figure mt-3 mb-5 text-7xl leading-none">{s.today.answered}<span className="font-sans text-xl font-medium tracking-normal"> / {s.goal} soru</span></p><Fill value={s.today.answered} total={s.goal} label={`${s.today.answered}/${s.goal} soru`} big /></div>
            <dl className="flex flex-wrap gap-x-10 gap-y-4">{facts.map(([k, v]) => <div key={k}><dt className="text-sm">{k}</dt><dd className="figure text-2xl">{v}</dd></div>)}</dl>
            {s.mistakes.due > 0 && <LinkButton href="/yanlislar?basla=1" className="justify-self-start">{s.mistakes.due} tekrarı çöz</LinkButton>}</section>
          <Pomodoro onDone={() => reload()} />
        </div></div>
      <Activity days={s.days} />
      <NetTrend finished={s.finished} />
      <div className="grid gap-12 lg:grid-cols-2">
        <section><h2 className="mb-4">Ders bazlı başarı</h2>{s.subjects.length ? <><Legend /><ul className="grid gap-4">{s.subjects.map((x) => <Share key={x.subject} label={x.subject} {...x} />)}</ul></> : <Empty title="Puanlanmış testin yok"><p>Cevap anahtarı olan bir test bitirince dersler burada ayrılır.</p></Empty>}</section>
        <section><h2 className="mb-4">Eksik konuların</h2>{s.weakTopics.length ? <><Legend /><ul className="grid gap-4">{s.weakTopics.map((x) => <Share key={x.subject + x.name} label={x.name} {...x} />)}</ul></> : <p className="text-muted">Konu bilgisi olan testlerde yanlış yaptıkça en zayıf konuların burada sıralanır.</p>}</section>
      </div>
      {s.continuing.length > 0 && <section><h2 className="mb-4">Devam edenler</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{s.continuing.map((r) => <ContinueCard key={r.id} r={r} />)}</div></section>}
      {s.finished.length > 0 && <section><h2 className="mb-2">Bitirdiğin testler</h2><Table head={['Test', 'Tarih', 'Net', 'D / Y / B', 'Süre']} rows={s.finished.map((f) => ({ href: `/sonuc/${f.id}`, cells: [f.title, shortDate(f.finishedAt), f.scored ? num(f.net) : 'Anahtar yok', f.scored ? `${f.correct} / ${f.wrong} / ${f.blank}` : '', formatDuration(f.elapsedSec)] }))} /></section>}
    </div>
  );
}

/** Son testleri öncekilerle karşılaştırır ve bir sonraki adımı söyler. En az dört puanlı test ister. */
function Insight({ s }: { s: Stats }) {
  const rates = s.finished.filter((f) => f.scored).map((f) => (f.net / Math.max(1, f.correct + f.wrong + f.blank)) * 100);
  const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  // Bir iki soruya bakarak konu yorumu yapılmaz.
  const weak = s.weakTopics.find((t) => t.correct + t.wrong + t.blank >= 3);
  const diff = rates.length >= 4 ? Math.round(mean(rates.slice(0, 2)) - mean(rates.slice(2, 4))) : null;
  if (diff === null && !weak) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-[1.5rem] bg-surface p-6 shadow-lift sm:px-8">
      <p className="max-w-[60ch] font-display text-xl leading-snug font-medium tracking-[-0.02em]">{diff !== null && (Math.abs(diff) < 3 ? 'Son iki testinde net oranın öncekilerle aynı. ' : `Son iki testinde net oranın öncekilere göre ${Math.abs(diff)} puan ${diff > 0 ? 'yükseldi' : 'düştü'}. `)}{weak && <span className="text-muted">En çok zorlandığın konu {weak.name}: {weak.correct + weak.wrong + weak.blank} sorunun {weak.correct} tanesi doğru.</span>}</p>
      {weak && <LinkButton href={`/kutuphane?subject=${encodeURIComponent(weak.subject)}`} variant="secondary">{weak.subject} testlerine bak</LinkButton>}
    </div>
  );
}

const PARTS = [['correct', 'Doğru', 'bg-ok'], ['wrong', 'Yanlış', 'bg-bad'], ['blank', 'Boş', 'bg-edge/50']] as const;
const Legend = () => <p aria-hidden className="mb-4 flex gap-4 text-sm text-muted">{PARTS.map(([, l, c]) => <span key={l} className="inline-flex items-center gap-1.5"><span className={cx('size-3 rounded-full', c)} />{l}</span>)}</p>;
function Share(p: { label: string; correct: number; wrong: number; blank: number }) {
  const total = p.correct + p.wrong + p.blank;
  return <li><p className="mb-1.5 flex justify-between gap-3"><span className="font-semibold">{p.label}</span><span className="text-sm text-muted tabular-nums">{p.correct} D, {p.wrong} Y, {p.blank} B</span></p><div aria-hidden className="flex h-2.5 gap-0.5">{PARTS.map(([k, l, c]) => p[k] > 0 && <span key={k} title={`${l}: ${p[k]}`} className={cx('rounded-sm', c)} style={{ width: `${(p[k] / total) * 100}%` }} />)}</div></li>;
}

function Activity({ days }: { days: Stats['days'] }) {
  const [range, setRange] = useState<7 | 30>(7), [metric, setMetric] = useState<'answered' | 'seconds'>('answered'), [on, setOn] = useState<number | null>(null);
  const map = new Map(days.map((d) => [d.date, d])), today = dayKey();
  const list = Array.from({ length: range }, (_, i) => { const date = shiftDay(today, i - range + 1), d = map.get(date); return { date, answered: d?.answered ?? 0, seconds: d?.seconds ?? 0 }; });
  const val = (d: (typeof list)[number]) => (metric === 'answered' ? d.answered : d.seconds / 60);
  const max = Math.max(1, ...list.map(val)), total = list.reduce((a, d) => a + d[metric], 0);
  const say = (d: (typeof list)[number]) => `${shortDate(d.date)}: ${d.answered} soru, ${studyTime(d.seconds)}`;
  const weeks = 26, first = shiftDay(today, -((new Date(today).getUTCDay() + 6) % 7) - (weeks - 1) * 7);
  const seg = <T,>(value: T, set: (v: T) => void, opts: [T, string][]) => <div className="flex rounded-full bg-sunken p-1">{opts.map(([v, l]) => <button key={l} type="button" aria-pressed={value === v} onClick={() => set(v)} className={cx('min-h-9 rounded-full px-4 text-sm font-semibold', value === v ? 'bg-surface text-link shadow-sm' : 'text-muted')}>{l}</button>)}</div>;
  return (
    <section className="grid gap-10 rounded-[1.5rem] bg-surface p-6 shadow-lift sm:p-8"><div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2>{range === 7 ? 'Son 7 gün' : 'Son 30 gün'}: {metric === 'answered' ? `${total} soru` : studyTime(total)}</h2><div className="flex flex-wrap gap-2">{seg(metric, setMetric, [['answered', 'Soru'], ['seconds', 'Süre']])}{seg(range, setRange, [[7, 'Hafta'], [30, 'Ay']])}</div></div>
      <div className="flex h-44 items-end gap-1 border-b border-edge/60 sm:gap-2" onPointerLeave={() => setOn(null)}>{list.map((d, i) => <button key={d.date} type="button" aria-label={say(d)} onPointerEnter={() => setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(null)} className="flex h-full min-w-0 flex-1 items-end justify-center"><span className={cx('w-full max-w-10 rounded-t-lg bg-link transition-opacity', on !== null && on !== i && 'opacity-40')} style={{ height: val(d) ? `max(3px, ${(val(d) / max) * 100}%)` : 0 }} /></button>)}</div>
      <div className="mt-1 flex justify-between text-xs text-muted">{range === 7 ? list.map((d) => <span key={d.date} className="flex-1 text-center">{new Date(d.date).toLocaleDateString('tr-TR', { weekday: 'short', timeZone: 'UTC' })}</span>) : <><span>{shortDate(list[0].date)}</span><span>Bugün</span></>}</div>
      <p className="mt-2 min-h-6 text-sm text-muted">{on !== null && say(list[on])}</p></div>
      <div><h2 className="mb-3">Çalışma takvimi</h2><div className="overflow-x-auto pb-2"><div role="img" aria-label="Son altı ayın çalışma takvimi" className="grid w-max grid-flow-col grid-rows-7 gap-1">{Array.from({ length: weeks * 7 }, (_, i) => shiftDay(first, i)).map((k) => { const d = map.get(k), n = d?.answered ?? 0, lvl = !d || (!n && d.seconds < 60) ? 0 : n < 20 ? 1 : n < 60 ? 2 : 3; return <span key={k} title={k > today ? undefined : say(d ?? { date: k, answered: 0, seconds: 0 })} className={cx('size-3.5 rounded-full', k > today ? 'invisible' : lvl ? 'bg-link' : 'bg-sunken')} style={lvl ? { opacity: [0, 0.4, 0.7, 1][lvl] } : undefined} />; })}</div></div><p className="text-sm text-muted">Son altı ayda {days.filter((d) => d.answered || d.seconds >= 60).length} gün çalıştın. Koyu daire daha çok soru demek.</p></div>
    </section>
  );
}

function NetTrend({ finished }: { finished: Stats['finished'] }) {
  const scored = finished.filter((f) => f.scored).reverse(), subjects = [...new Set(scored.map((f) => `${f.exam} ${f.subject}`))];
  const [pick, setPick] = useState(''), [on, setOn] = useState<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const pts = scored.filter((f) => !pick || `${f.exam} ${f.subject}` === pick).slice(-30).map((f) => ({ ...f, rate: (f.net / Math.max(1, f.correct + f.wrong + f.blank)) * 100 }));
  const [W, setW] = useState(720);
  const holder = useRef<HTMLElement>(null);
  // Çizim alanı gerçek genişlikle eşleşir, yazılar telefonda küçülmez.
  useEffect(() => { const el = holder.current; if (!el) return; const ro = new ResizeObserver(() => setW(Math.max(280, el.clientWidth))); ro.observe(el); return () => ro.disconnect(); }, []);
  const H = 240, L = 40, R = 14, T = 12, B = 26, low = Math.min(0, Math.floor(Math.min(0, ...pts.map((p) => p.rate)) / 25) * 25);
  const x = (i: number) => (pts.length < 2 ? (W + L - R) / 2 : L + (i / (pts.length - 1)) * (W - L - R)), y = (v: number) => T + ((100 - v) / (100 - low)) * (H - T - B);
  const hover = (e: PointerEvent) => { const r = svg.current!.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width) * W; let best = 0; pts.forEach((_, i) => { if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i; }); setOn(best); };
  const cur = on !== null ? pts[on] : undefined;
  return (
    <section ref={holder}><div className="mb-1 flex flex-wrap items-center justify-between gap-3"><h2>Net gelişimi</h2>{subjects.length > 1 && <Select aria-label="Sınav ve ders" className="!w-auto" value={pick} onChange={(e) => { setPick(e.target.value); setOn(null); }} options={subjects} empty="Bütün testler" />}</div>
      {pts.length < 2 ? <p className="text-muted">Grafik için en az iki puanlanmış test gerekiyor. Şu an {pts.length} testin var.</p> : <>
        <p className="mb-3 text-sm text-muted">Netin soru sayısına oranı. Uzunluğu farklı testler böylece karşılaştırılır.</p>
        <svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Net oranı, son ${pts.length} test. İlk ${num(pts[0].rate, 0)}, son ${num(pts.at(-1)!.rate, 0)} yüzde.`} className="w-full touch-pan-y" onPointerMove={hover} onPointerDown={hover} onPointerLeave={() => setOn(null)}>
          {[...(low < 0 ? [low] : []), 0, 25, 50, 75, 100].map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="12" fill="var(--muted)">%{v}</text></g>)}
          {cur && <line x1={x(on!)} x2={x(on!)} y1={T} y2={H - B} stroke="var(--edge)" />}
          <polyline points={pts.map((p, i) => `${x(i)},${y(p.rate)}`).join(' ')} fill="none" stroke="var(--link)" strokeWidth="2" strokeLinejoin="round" />
          {pts.map((p, i) => <circle key={p.id} cx={x(i)} cy={y(p.rate)} r={on === i ? 6 : 4.5} fill="var(--link)" stroke="var(--bg)" strokeWidth="2" />)}
          <text x={L} y={H - 6} fontSize="12" fill="var(--muted)">{shortDate(pts[0].finishedAt)}</text><text x={W - R} y={H - 6} textAnchor="end" fontSize="12" fill="var(--muted)">{shortDate(pts.at(-1)!.finishedAt)}</text>
        </svg><p className="min-h-6 text-sm text-muted">{cur && <>{shortDate(cur.finishedAt)}, <Link href={`/sonuc/${cur.id}`} className="font-semibold text-ink">{cur.title}</Link>: {num(cur.net)} net (%{num(cur.rate, 0)})</>}</p></>}
    </section>
  );
}

/** Sayaç sayfalar arasında gezinirken de sürsün diye bileşenin dışında tutulur. */
const usePomo = create<{ work: number; rest: number; phase: 'work' | 'rest'; left: number; endsAt: number | null }>(() => ({ work: 25, rest: 5, phase: 'work', left: 25 * 60, endsAt: null }));
function Pomodoro({ onDone }: { onDone: () => void }) {
  const p = usePomo();
  const done = useRef(onDone); done.current = onDone;
  useEffect(() => {
    if (!p.endsAt) return;
    const t = setInterval(() => {
      const s = usePomo.getState();
      if (!s.endsAt) return;
      const left = Math.max(0, Math.round((s.endsAt - Date.now()) / 1000));
      if (left) { usePomo.setState({ left }); return; }
      const next = s.phase === 'work' ? 'rest' : 'work';
      usePomo.setState({ phase: next, left: s[next] * 60, endsAt: null });
      toast(s.phase === 'work' ? 'Süre doldu, mola zamanı' : 'Mola bitti');
      if (s.phase === 'work') api('POST', '/pomodoro', { minutes: s.work }).then(() => { done.current(); return mutate('/home'); }).catch(toastError);
    }, 500);
    return () => clearInterval(t);
  }, [p.endsAt]);
  const set = (work: number, rest: number) => usePomo.setState({ work, rest, phase: 'work', left: work * 60, endsAt: null });
  return (
    <section id="pomodoro" className="grid scroll-mt-28 content-between justify-items-start gap-5 rounded-[1.5rem] bg-surface p-6 shadow-lift sm:p-8"><h2>Pomodoro</h2>
      <div className="flex items-center gap-3"><span role="timer" className="figure text-7xl leading-none">{formatDuration(p.left)}</span><IconButton label={p.endsAt ? 'Duraklat' : 'Başlat'} className="size-14 bg-primary text-white hover:!bg-primary-strong" onClick={() => usePomo.setState({ endsAt: p.endsAt ? null : Date.now() + p.left * 1000 })}>{p.endsAt ? <Pause size={22} weight="fill" /> : <Play size={22} weight="fill" />}</IconButton></div>
      <p className="text-sm text-muted">{p.phase === 'work' ? 'Çalışma' : 'Mola'}. Tamamlanan çalışma süresi istatistiğine eklenir.</p>
      <div className="flex gap-2">{[[25, 5], [40, 10], [50, 10]].map(([w, r]) => <Button key={w} small variant={p.work === w ? 'primary' : 'secondary'} aria-pressed={p.work === w} onClick={() => set(w, r)}>{w}/{r}</Button>)}</div></section>
  );
}
