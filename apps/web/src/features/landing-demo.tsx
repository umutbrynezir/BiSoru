'use client';
import { useRef, useState, type PointerEvent } from 'react';
import { Eraser, Highlighter, PencilSimple } from '@phosphor-icons/react';
import { CHOICES, type Choice } from '@bisoru/core';
import { Bubble, cx, IconButton, LinkButton } from '@/ui';
import { Burst } from '@/ui/burst';

const OPTIONS = ['24', '30', '36', '48', '54'], ANSWER: Choice = 'C';
type Stroke = { hl: boolean; d: string };

/** Üye olmadan denenen gerçek bir soru: üzerine çizilir, işaretlenir, sonucu görülür. Hiçbir şey kaydedilmez. */
export function DemoSheet() {
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [hl, setHl] = useState(false);
  const [choice, setChoice] = useState<Choice | null>(null);
  const active = useRef<number | null>(null);
  const at = (e: PointerEvent<SVGSVGElement>) => { const r = e.currentTarget.getBoundingClientRect(); return `${(e.clientX - r.left).toFixed(1)} ${(e.clientY - r.top).toFixed(1)}`; };
  const down = (e: PointerEvent<SVGSVGElement>) => { if (e.button || active.current !== null) return; active.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); const p = at(e); setStrokes((s) => [...s.slice(-60), { hl, d: `M${p}l0.1 0` }]); };
  const move = (e: PointerEvent<SVGSVGElement>) => { if (active.current !== e.pointerId) return; const p = at(e); setStrokes((s) => [...s.slice(0, -1), { ...s[s.length - 1], d: `${s[s.length - 1].d}L${p}` }]); };
  const up = () => { active.current = null; };
  const right = choice === ANSWER;
  return (
    <section aria-label="Örnek soru, üye olmadan dene" className="rise relative rounded-xl bg-[#fffefb] p-5 text-[#0f172a] shadow-[0_1px_0_rgb(255_255_255)_inset,0_2px_4px_rgb(2_8_30/0.3),0_50px_90px_-30px_rgb(2_8_30/0.9)] before:absolute before:inset-0 before:-z-1 before:rotate-[1.6deg] before:rounded-xl before:bg-[#e4e6ea] before:shadow-[0_20px_40px_-20px_rgb(2_8_30/0.8)] [--edge:#8494ac] [--link:#1d4ed8] [--muted:#4b5b74] [--sunken:#edf2fa] [--bad-ink:#b91c1c] [--ok-ink:#047857] sm:p-7" style={{ animationDelay: '120ms' }}>
      <div className="flex gap-4">
        <div className="shrink-0 max-sm:hidden bg-[repeating-linear-gradient(to_bottom,#0f172a_0_4px,transparent_4px_20px)] w-2.5" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-lg leading-snug font-medium sm:text-xl"><b className="mr-2 font-bold">1.</b><span className="marker !m-0 !p-0 before:!rounded-sm">Bir sayının %25’i 18</span> olduğuna göre bu sayının yarısı kaçtır?</p>
          <div className="relative mt-4 overflow-hidden rounded-2xl bg-[radial-gradient(#cfd9e8_1.2px,transparent_1.2px)] [background-size:18px_18px]">
            {!strokes.length && <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-[#4b5b74]"><span className="rounded-full bg-white px-4 py-1.5">Buraya karalayarak çöz</span></p>}
            <svg aria-label="Karalama alanı" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} className="relative block h-36 w-full cursor-crosshair touch-none sm:h-52">{strokes.map((s, i) => <path key={i} d={s.d} fill="none" stroke={s.hl ? '#ffd23f' : '#2563eb'} strokeOpacity={s.hl ? 0.55 : 1} strokeWidth={s.hl ? 16 : 3} strokeLinecap="round" strokeLinejoin="round" />)}</svg>
            <div className="absolute top-2 right-2 flex rounded-full bg-[#fffefb] shadow-[0_2px_10px_rgb(15_23_42/0.14)]"><IconButton label="Kalem" active={!hl} onClick={() => setHl(false)}><PencilSimple size={20} /></IconButton><IconButton label="Fosforlu kalem" active={hl} onClick={() => setHl(true)}><Highlighter size={20} /></IconButton><IconButton label="Karalamayı sil" disabled={!strokes.length} onClick={() => setStrokes([])}><Eraser size={20} /></IconButton></div>
          </div>
          <div className="mt-4">
            <div role="group" aria-label="Cevabın" className="flex flex-wrap gap-x-3 gap-y-2">{OPTIONS.map((o, i) => { const c = CHOICES[i]; return <label key={c} className="flex cursor-pointer items-center gap-1.5 font-semibold tabular-nums"><Bubble letter={c} size={34} filled={choice === c || (!!choice && c === ANSWER)} tone={choice ? (c === ANSWER ? 'ok' : c === choice ? 'bad' : undefined) : undefined} aria-label={`${c}: ${o}`} onClick={() => setChoice(c)} />{o}</label>; })}</div>
          </div>
        </div>
      </div>
      <div aria-live="polite" className="relative">{right && <Burst />}{choice && <div key={choice} className={cx('rise mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 pl-5', right ? 'bg-[#e3f3ec]' : 'bg-[#fbe9e6]')}><p className="min-w-52 flex-1"><b className="font-semibold">{right ? 'Doğru, 1 net.' : 'Yanlış, 0,25 net gitti.'}</b> Çeyreği 18 olan sayı 72’dir, yarısı 36 eder.</p><LinkButton href="/kutuphane" small>Tam test çöz</LinkButton></div>}</div>
    </section>
  );
}
