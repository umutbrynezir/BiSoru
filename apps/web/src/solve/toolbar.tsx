'use client';
import { ArrowClockwise, ArrowCounterClockwise, ArrowUpRight, Circle, CornersIn, CornersOut, Crop, Eraser, FrameCorners, Hand, Highlighter, LineSegment, Minus, PencilSimple, Plus, Rectangle, SlidersHorizontal, TextT, type Icon } from '@phosphor-icons/react';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { cx, IconButton } from '@/ui';
import { COLORS, isShape, PAPERS, pickTool, setPaper, step, styleOf, useSolve, WIDTHS, type Paper, type Tool } from './store';
import type { ViewerApi } from './viewer';

/** Sıra, 1-0 arası klavye kısayollarını belirler. */
export const TOOLS: [Tool, string, Icon][] = [
  ['hand', 'Kaydır', Hand], ['pen', 'Kalem', PencilSimple], ['hl', 'Fosforlu kalem', Highlighter], ['eraser', 'Silgi', Eraser], ['text', 'Metin notu', TextT],
  ['line', 'Çizgi', LineSegment], ['arrow', 'Ok', ArrowUpRight], ['rect', 'Dikdörtgen', Rectangle], ['ellipse', 'Elips', Circle], ['crop', 'Soruyu kırp, AI’a veya foruma sor', Crop],
];
const COLOR_NAMES = ['Lacivert', 'Mavi', 'Kırmızı', 'Yeşil', 'Turuncu', 'Mor'];
const hint = (name: string, i: number) => `${name} (${(i + 1) % 10})`;
const Sep = () => <span className="mx-1 h-6 w-px shrink-0 bg-line" />;

/** Araçlar sayfanın altında yüzer. Dört şekil tek düğmede durur, seçenekler yalnızca gerektiğinde açılır. */
export function Toolbar({ onStep, wide }: { onStep: (page: number) => void; wide?: boolean }) {
  const tool = useSolve((s) => s.tool), shape = useSolve((s) => s.shape);
  const color = useSolve((s) => s.color), width = useSolve((s) => s.width);
  const drawing = useSolve((s) => s.drawing);
  const canUndo = useSolve((s) => s.undo.length > 0), canRedo = useSolve((s) => s.redo.length > 0);
  const style = styleOf(tool), sizes = tool === 'eraser' ? 'eraser' : style;
  const go = (dir: 'undo' | 'redo') => { const p = step(dir); if (p) onStep(p); };
  const main = TOOLS.map((t, i) => [...t, i] as const).filter(([t]) => !isShape(t) || t === shape);
  return (
    <div className={cx('pointer-events-none z-10 flex flex-col items-center gap-2 transition-opacity duration-150 max-lg:order-last max-lg:bg-surface max-lg:pb-[env(safe-area-inset-bottom)] lg:absolute lg:bottom-5 lg:left-0', wide ? 'lg:right-3' : 'lg:right-[22rem]', drawing && 'lg:opacity-15')}>
      {sizes && (
        <div className="pointer-events-auto flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full bg-surface px-2 py-1 [scrollbar-width:none] lg:shadow-lift lg:ring-1 lg:ring-line" role="group" aria-label="Araç ayarları">
          {isShape(tool) && <>{TOOLS.map(([t, name, I], i) => isShape(t) && <button key={t} type="button" aria-label={hint(name, i)} title={hint(name, i)} aria-pressed={tool === t} onClick={() => pickTool(t)} className={cx('inline-flex size-9 shrink-0 items-center justify-center rounded-full', tool === t ? 'bg-tint text-link' : 'text-muted hover:bg-sunken')}><I size={18} /></button>)}<Sep /></>}
          {style && COLORS.map((c, i) => (
            <button key={c} type="button" aria-label={COLOR_NAMES[i]} title={COLOR_NAMES[i]} aria-pressed={color[style] === c} onClick={() => useSolve.setState((s) => ({ color: { ...s.color, [style]: c } }))} className="inline-flex size-9 shrink-0 items-center justify-center">
              <span className={cx('size-6 rounded-full border border-white/40 transition-transform', color[style] === c && 'scale-90 ring-2 ring-link ring-offset-2 ring-offset-surface')} style={{ background: c }} />
            </button>))}
          {style && <label className="relative inline-flex size-9 shrink-0 cursor-pointer items-center justify-center" title="Başka renk"><span className="size-6 rounded-full bg-[conic-gradient(#ef4444,#f59e0b,#10b981,#2563eb,#8b5cf6,#ef4444)]" /><input type="color" aria-label="Başka renk seç" value={color[style]} onChange={(e) => useSolve.setState((s) => ({ color: { ...s.color, [style]: e.target.value } }))} className="absolute inset-0 cursor-pointer opacity-0" /></label>}
          {style && <Sep />}
          {WIDTHS[sizes].map((w, i) => (
            <button key={w} type="button" aria-label={`${sizes === 'text' ? 'Yazı boyutu' : 'Kalınlık'} ${i + 1}`} aria-pressed={width[sizes] === w} onClick={() => useSolve.setState((s) => ({ width: { ...s.width, [sizes]: w } }))}
              className={cx('inline-flex size-9 shrink-0 items-center justify-center rounded-full', width[sizes] === w ? 'bg-tint text-link' : 'text-muted hover:bg-sunken')}>
              {sizes === 'text' ? <span className="font-bold" style={{ fontSize: 10 + i * 4 }}>A</span> : <span className="rounded-full bg-current" style={{ width: 4 + i * 4, height: 4 + i * 4 }} />}
            </button>))}
        </div>
      )}
      <div className="pointer-events-auto flex max-w-full items-center justify-center gap-0.5 bg-surface p-1.5 max-lg:w-full max-md:justify-between md:max-lg:gap-2 lg:rounded-full lg:shadow-lift lg:ring-1 lg:ring-line" role="toolbar" aria-label="PDF araçları">
        {main.map(([t, name, I, i]) => <IconButton key={isShape(t) ? 'shape' : t} label={hint(isShape(t) ? `Şekil: ${name}` : name, i)} active={tool === t} onClick={() => pickTool(t)} className="max-lg:size-9 lg:size-11"><I size={21} weight={tool === t ? 'fill' : 'regular'} /></IconButton>)}
        <Sep />
        <IconButton label="Geri al (Ctrl+Z)" disabled={!canUndo} onClick={() => go('undo')} className="max-lg:size-9 lg:size-11"><ArrowCounterClockwise size={21} /></IconButton>
        <IconButton label="İleri al (Ctrl+Y)" disabled={!canRedo} onClick={() => go('redo')} className="max-lg:size-9 lg:size-11"><ArrowClockwise size={21} /></IconButton>
      </div>
    </div>
  );
}

type ViewProps = { zoom: number; view: RefObject<ViewerApi | null> };
const Zoom = ({ zoom, view }: ViewProps) => <><IconButton label="Uzaklaştır (-)" onClick={() => view.current?.zoom(1 / 1.2)}><Minus size={18} /></IconButton><span className="w-11 shrink-0 text-center text-sm font-semibold tabular-nums">%{Math.round(zoom * 100)}</span><IconButton label="Yakınlaştır (+)" onClick={() => view.current?.zoom(1.2)}><Plus size={18} /></IconButton></>;
export const ViewControls = (p: ViewProps) => <div className="hidden items-center rounded-full bg-sunken lg:flex"><Zoom {...p} /></div>;

const SWATCH: Record<Paper, string> = { white: 'bg-white', cream: 'bg-[#f9f2e1]', night: 'bg-[#1a1a1a]' };
export function ViewMenu(p: ViewProps) {
  const paper = useSolve((s) => s.paper);
  const [open, setOpen] = useState(false), [full, setFull] = useState(false), [canFull, setCanFull] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { setCanFull(document.fullscreenEnabled); const f = () => setFull(!!document.fullscreenElement); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, []);
  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); ref.current?.querySelector('button')?.focus(); } };
    document.addEventListener('pointerdown', out); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', out); document.removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <IconButton label="Görünüm ayarları" aria-expanded={open} onClick={() => setOpen(!open)} className={open ? 'bg-sunken' : ''}><SlidersHorizontal size={20} /></IconButton>
      {open && <div className="rise fixed top-16 right-3 z-30 grid w-72 gap-4 rounded-[1.75rem] bg-surface p-5 shadow-lift ring-1 ring-line sm:absolute sm:top-12 sm:right-0">
        <fieldset><legend className="mb-2 text-sm font-semibold">Sayfa tonu</legend><div className="grid grid-cols-3 gap-2">{(Object.keys(PAPERS) as Paper[]).map((k) => <button key={k} type="button" aria-pressed={paper === k} onClick={() => setPaper(k)} className="grid gap-1.5 text-sm font-semibold"><span className={cx('h-14 rounded-2xl', SWATCH[k], paper === k ? 'ring-2 ring-link ring-offset-2 ring-offset-surface' : 'ring-1 ring-edge/40')} />{PAPERS[k]}</button>)}</div></fieldset>
        <div className="flex items-center justify-between rounded-full bg-sunken lg:hidden"><Zoom {...p} /></div>
        <div className="grid gap-1"><button type="button" onClick={() => p.view.current?.fit()} className="flex min-h-11 items-center gap-3 rounded-2xl px-3 text-left font-medium hover:bg-sunken"><FrameCorners size={20} />Genişliğe sığdır</button>
          {canFull && <button type="button" onClick={() => void (full ? document.exitFullscreen() : document.documentElement.requestFullscreen())} className="flex min-h-11 items-center gap-3 rounded-2xl px-3 text-left font-medium hover:bg-sunken">{full ? <CornersIn size={20} /> : <CornersOut size={20} />}{full ? 'Tam ekrandan çık' : 'Tam ekran'}</button>}</div>
      </div>}
    </div>
  );
}
