'use client';
import { memo, useEffect, useRef, useState, type PointerEvent as RPointer } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { Arrow, Ellipse, Layer, Line, Rect, Stage, Text } from 'react-konva';
import { hitShape, type Shape } from '@bisoru/core';
import { cx } from '@/ui';
import { drawPage, isCancel } from './pdf';
import { addShape, commit, newId, preview, shapesOf, styleOf, useSolve } from './store';

function Drawn({ s }: { s: Shape }) {
  if (s.t === 'text') return <Text x={s.x} y={s.y} text={s.text} fontSize={s.s} fill={s.c} lineHeight={1.3} fontFamily="Instrument Sans Variable, sans-serif" />;
  if ('p' in s) {
    const points = s.p.length === 2 ? [...s.p, s.p[0] + 0.01, s.p[1]] : s.p;
    return <Line points={points} stroke={s.c} strokeWidth={s.w} opacity={s.t === 'hl' ? 0.35 : 1} lineCap={s.t === 'hl' ? 'butt' : 'round'} lineJoin="round" tension={0.35} />;
  }
  const { x1, y1, x2, y2 } = s, st = { stroke: s.c, strokeWidth: s.w };
  if (s.t === 'line') return <Line points={[x1, y1, x2, y2]} lineCap="round" {...st} />;
  if (s.t === 'arrow') return <Arrow points={[x1, y1, x2, y2]} fill={s.c} pointerLength={6 + s.w * 2} pointerWidth={6 + s.w * 2} {...st} />;
  if (s.t === 'rect') return <Rect x={Math.min(x1, x2)} y={Math.min(y1, y2)} width={Math.abs(x2 - x1)} height={Math.abs(y2 - y1)} {...st} />;
  return <Ellipse x={(x1 + x2) / 2} y={(y1 + y2) / 2} radiusX={Math.abs(x2 - x1) / 2} radiusY={Math.abs(y2 - y1) / 2} {...st} />;
}
const Saved = memo(({ shapes }: { shapes: Shape[] }) => <>{shapes.map((s) => <Drawn key={s.id} s={s} />)}</>);
Saved.displayName = 'Saved';

const EMPTY: Shape[] = [];
const round = (n: number) => Math.round(n * 10) / 10;
export interface Crop { page: number; x: number; y: number; w: number; h: number }

export function PageView({ pdf, n, width, height, scale, onCrop }: { pdf: PDFDocumentProxy; n: number; width: number; height: number; scale: number; onCrop: (c: Crop) => void }) {
  const holder = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const shapes = useSolve((s) => s.shapes[n]) ?? EMPTY;
  const tool = useSolve((s) => s.tool);
  const paper = useSolve((s) => s.paper);
  const [draft, setDraft] = useState<Shape | null>(null);
  const [crop, setCrop] = useState<Omit<Crop, 'page'> | null>(null);
  const [editing, setEditing] = useState<{ x: number; y: number; s: number; c: string; text: string; old?: Shape } | null>(null);
  const gesture = useRef<{ id: number; x: number; y: number; before: Shape[]; draft: Shape | null; crop: Omit<Crop, 'page'> | null } | null>(null);
  const drawn = useRef(false);

  useEffect(() => {
    const ctl = new AbortController();
    // Yakınlaştırma sürerken eski görüntü büyütülür, yenisi hazır olunca yer değiştirir.
    const t = setTimeout(() => {
      drawPage(pdf, n, scale * Math.min(window.devicePixelRatio || 1, 2.5), ctl.signal).then((c) => {
        if (ctl.signal.aborted) return;
        c.className = 'block size-full';
        holder.current?.replaceChildren(c);
        drawn.current = true;
        setState('ready');
      }).catch((e) => { if (!isCancel(e) && !ctl.signal.aborted) setState('error'); });
    }, drawn.current ? 160 : 0);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [pdf, n, scale]);

  const at = (e: { clientX: number; clientY: number }, el: Element) => { const r = el.getBoundingClientRect(); return [round((e.clientX - r.left) / scale), round((e.clientY - r.top) / scale)] as const; };
  const erase = (x: number, y: number) => {
    const now = shapesOf(n), left = now.filter((s) => !hitShape(s, x, y, useSolve.getState().width.eraser / 2));
    if (left.length !== now.length) preview(n, left);
  };

  function down(e: RPointer<HTMLDivElement>) {
    if (e.button !== 0 || tool === 'hand') return;
    const st = useSolve.getState();
    if (e.pointerType === 'pen' && !st.penSeen) useSolve.setState({ penSeen: true });
    if (gesture.current) { cancel(); return; }
    // Kalem kullanılıyorsa avuç içi ve parmak çizim yapmaz, sayfayı kaydırır.
    if (e.pointerType === 'touch' && (st.penSeen || !e.isPrimary)) return;
    const [x, y] = at(e, e.currentTarget);
    if (tool === 'text') {
      e.preventDefault();
      if (editing) return;
      const old = [...shapes].reverse().find((s) => s.t === 'text' && hitShape(s, x, y, 2));
      setEditing(old?.t === 'text' ? { x: old.x, y: old.y, s: old.s, c: old.c, text: old.text, old } : { x, y, s: st.width.text, c: st.color.text, text: '' });
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    useSolve.setState({ drawing: true });
    const g = (gesture.current = { id: e.pointerId, x, y, before: shapesOf(n), draft: null as Shape | null, crop: null });
    if (tool === 'eraser') { erase(x, y); return; }
    const style = styleOf(tool);
    if (!style) return;
    const base = { id: newId(), c: st.color[style], w: st.width[style] };
    g.draft = tool === 'pen' || tool === 'hl' ? { ...base, t: tool, p: [x, y] } : { ...base, t: tool as 'line', x1: x, y1: y, x2: x, y2: y };
    setDraft(g.draft);
  }
  function move(e: RPointer<HTMLDivElement>) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    const el = e.currentTarget;
    const [x, y] = at(e, el);
    if (tool === 'eraser') { erase(x, y); return; }
    if (tool === 'crop') { g.crop = { x: Math.max(0, Math.min(g.x, x)), y: Math.max(0, Math.min(g.y, y)), w: Math.abs(x - g.x), h: Math.abs(y - g.y) }; setCrop(g.crop); return; }
    const d = g.draft;
    if (!d) return;
    if ('p' in d) {
      const p = [...d.p];
      const events = e.nativeEvent.getCoalescedEvents?.() ?? [];
      for (const ev of events.length ? events : [e.nativeEvent]) {
        const [a, b] = at(ev, el);
        if (Math.hypot(a - p[p.length - 2], b - p[p.length - 1]) >= 0.8 && p.length < 19_998) p.push(a, b);
      }
      g.draft = { ...d, p };
    } else if ('x1' in d) {
      let x2 = x, y2 = y;
      if (e.shiftKey && (d.t === 'rect' || d.t === 'ellipse')) { const m = Math.max(Math.abs(x - d.x1), Math.abs(y - d.y1)); x2 = d.x1 + m * Math.sign(x - d.x1 || 1); y2 = d.y1 + m * Math.sign(y - d.y1 || 1); }
      g.draft = { ...d, x2, y2 };
    }
    setDraft(g.draft);
  }
  function up(e: RPointer<HTMLDivElement>) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    gesture.current = null;
    useSolve.setState({ drawing: false });
    setDraft(null); setCrop(null);
    if (tool === 'eraser') { const now = shapesOf(n); if (now !== g.before) commit(n, now, g.before); return; }
    if (tool === 'crop') {
      if (g.crop && g.crop.w > 20 && g.crop.h > 20) onCrop({ page: n, x: g.crop.x, y: g.crop.y, w: Math.min(g.crop.w, width / scale - g.crop.x), h: Math.min(g.crop.h, height / scale - g.crop.y) });
      return;
    }
    const d = g.draft;
    if (d && ('p' in d || ('x1' in d && Math.hypot(d.x2 - d.x1, d.y2 - d.y1) > 3))) addShape(n, d);
  }
  function cancel() {
    const g = gesture.current;
    gesture.current = null;
    useSolve.setState({ drawing: false });
    setDraft(null); setCrop(null);
    if (g && shapesOf(n) !== g.before) preview(n, g.before);
  }
  function finishText() {
    if (!editing) return;
    const { old, text, x, y, s, c } = editing;
    setEditing(null);
    const clean = text.trim();
    if (old?.t === 'text' && old.text === clean) return;
    const rest = old ? shapesOf(n).filter((q) => q.id !== old.id) : shapesOf(n);
    if (clean || old) commit(n, clean ? [...rest, { id: old?.id ?? newId(), t: 'text', x, y, s, c, text: clean }] : rest);
  }

  return (
    <div data-page={n} className={cx('relative overflow-hidden rounded-md bg-white shadow-[0_1px_3px_rgb(15_23_42/0.12),0_12px_32px_-16px_rgb(15_23_42/0.25)] transition-[filter] duration-200', paper === 'night' && '[filter:invert(0.9)_hue-rotate(180deg)]')} style={{ width, height }}>
      <div ref={holder} className="absolute inset-0" />
      {state !== 'ready' && <p className="absolute inset-0 flex items-center justify-center text-sm text-[#4a5a73]">{state === 'error' ? 'Bu sayfa çizilemedi.' : `Sayfa ${n} açılıyor`}</p>}
      {(shapes.length > 0 || draft) && <div className="pointer-events-none absolute inset-0"><Stage width={width} height={height} scaleX={scale} scaleY={scale} listening={false}>
        <Layer listening={false}><Saved shapes={editing?.old ? shapes.filter((s) => s.id !== editing.old!.id) : shapes} /></Layer>
        <Layer listening={false}>{draft && <Drawn s={draft} />}</Layer>
      </Stage></div>}
      {paper === 'cream' && <div className="pointer-events-none absolute inset-0 bg-[#f9f2e1] mix-blend-multiply" />}
      <div onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel} data-surface
        className={cx('absolute inset-0', tool === 'hand' ? '' : tool === 'text' ? 'cursor-text touch-none' : 'cursor-crosshair touch-none')} />
      {crop && <div className="pointer-events-none absolute border-2 border-dashed border-[#2563eb] bg-[#2563eb]/10" style={{ left: crop.x * scale, top: crop.y * scale, width: crop.w * scale, height: crop.h * scale }} />}
      {editing && <textarea autoFocus aria-label="Sayfaya not" value={editing.text} onChange={(e) => setEditing({ ...editing, text: e.target.value })} onBlur={finishText}
        onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Escape') e.currentTarget.blur(); }} rows={Math.max(2, editing.text.split('\n').length)}
        className="absolute resize-none rounded border border-[#2563eb] bg-white/95 p-0 outline-none" placeholder="Notunu yaz"
        style={{ left: editing.x * scale, top: editing.y * scale, fontSize: Math.max(editing.s * scale, 12), lineHeight: 1.3, color: editing.c, width: Math.min(260 * Math.max(scale, 0.8), Math.max(120, width - editing.x * scale)) }} />}
    </div>
  );
}
