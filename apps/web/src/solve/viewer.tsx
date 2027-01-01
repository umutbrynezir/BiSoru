'use client';
import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type Ref } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { PageView, type Crop } from './page-view';
import { useSolve } from './store';

const GAP = 20;
/** Yüzen araç çubuğu son sorunun üstünü örtmesin. */
const BOTTOM = 96;
export const MIN_ZOOM = 0.3, MAX_ZOOM = 5;
export interface ViewerApi { goTo(page: number): void; zoom(factor: number): void; fit(): void }
interface Size { w: number; h: number }

export function Viewer({ pdf, start, onPage, onZoom, onCrop, ref }: { pdf: PDFDocumentProxy; start: number; onPage: (n: number) => void; onZoom: (z: number) => void; onCrop: (c: Crop) => void; ref: Ref<ViewerApi> }) {
  const box = useRef<HTMLDivElement>(null);
  const [sizes, setSizes] = useState<Size[] | null>(null);
  const [scale, setScale] = useState(1);
  const [view, setView] = useState({ top: 0, height: 800 });
  const anchor = useRef<{ page: number; fy: number; fx: number; dy: number; dx: number } | null>(null);
  const live = useRef({ scale: 1, tops: [0] as number[], sizes: [] as Size[] });

  // Yer tutucular ilk sayfanın ölçüsüyle başlar, gerçek ölçü sayfa görünür olunca gelir.
  useEffect(() => {
    let on = true;
    pdf.getPage(1).then((p) => {
      if (!on || !box.current) return;
      const v = p.getViewport({ scale: 1 });
      const s = Math.min(1.6, Math.max(MIN_ZOOM, (box.current.clientWidth - (box.current.clientWidth < 600 ? 12 : 48)) / v.width));
      anchor.current = { page: start, fy: 0, fx: 0.5, dy: GAP / 2, dx: box.current.clientWidth / 2 };
      setScale(s);
      setSizes(Array.from({ length: pdf.numPages }, () => ({ w: v.width, h: v.height })));
    });
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pdf]);

  const { tops, total, widest } = useMemo(() => {
    let y = GAP, widest = 0;
    const tops = (sizes ?? []).map((s) => { const t = y; y += s.h * scale + GAP; widest = Math.max(widest, s.w * scale); return t; });
    return { tops, total: y + BOTTOM, widest };
  }, [sizes, scale]);
  live.current = { scale, tops, sizes: sizes ?? [] };

  const pageAt = (y: number) => { const t = live.current.tops; let lo = 0, hi = t.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (t[m] <= y) lo = m; else hi = m - 1; } return lo + 1; };
  const hold = useCallback((dx: number, dy: number) => {
    const el = box.current, { tops, sizes, scale } = live.current;
    if (!el || !sizes.length) return;
    const page = pageAt(el.scrollTop + dy), s = sizes[page - 1];
    const left = Math.max(0, (Math.max(el.clientWidth, el.scrollWidth) - s.w * scale) / 2);
    anchor.current = { page, fy: (el.scrollTop + dy - tops[page - 1]) / (s.h * scale), fx: (el.scrollLeft + dx - left) / (s.w * scale), dy, dx };
  }, []);
  const zoomTo = useCallback((next: number, dx?: number, dy?: number) => {
    const el = box.current;
    if (!el) return;
    const s = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, next));
    if (s === live.current.scale) return;
    hold(dx ?? el.clientWidth / 2, dy ?? el.clientHeight / 2);
    live.current.scale = s;
    setScale(s);
  }, [hold]);

  useLayoutEffect(() => {
    const a = anchor.current, el = box.current;
    if (!a || !el || !sizes) return;
    anchor.current = null;
    const s = sizes[a.page - 1];
    el.scrollTop = tops[a.page - 1] + a.fy * s.h * scale - a.dy;
    el.scrollLeft = Math.max(0, (Math.max(el.clientWidth, el.scrollWidth) - s.w * scale) / 2) + a.fx * s.w * scale - a.dx;
    setView({ top: el.scrollTop, height: el.clientHeight });
  }, [scale, sizes, tops]);
  useEffect(() => onZoom(scale), [scale, onZoom]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let raf = 0;
    const read = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => setView({ top: el.scrollTop, height: el.clientHeight })); };
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomTo(live.current.scale * Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.005), e.clientX - r.left, e.clientY - r.top);
    };
    // İki parmak kaydırır ve yakınlaştırır. Kalem kullanılıyorsa tek parmak da kaydırır.
    let last: { x: number; y: number; d: number; n: number } | null = null;
    const measure = (t: TouchList) => {
      const r = el.getBoundingClientRect(), a = t[0], b = t[1] ?? t[0];
      return { x: (a.clientX + b.clientX) / 2 - r.left, y: (a.clientY + b.clientY) / 2 - r.top, d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), n: t.length };
    };
    const isPen = (e: TouchEvent) => [...e.touches].some((t) => (t as Touch & { touchType?: string }).touchType === 'stylus');
    const touch = (e: TouchEvent) => {
      const { tool, penSeen } = useSolve.getState();
      if (!e.touches.length || isPen(e) || (e.touches.length < 2 && (tool === 'hand' || !penSeen))) { last = null; return; }
      const now = measure(e.touches);
      if (e.type === 'touchmove' && last && last.n === now.n) {
        if (e.cancelable) e.preventDefault();
        el.scrollLeft -= now.x - last.x; el.scrollTop -= now.y - last.y;
        if (now.n > 1 && last.d > 0 && Math.abs(now.d / last.d - 1) > 0.004) zoomTo(live.current.scale * (now.d / last.d), now.x, now.y);
      }
      last = now;
    };
    const ro = new ResizeObserver(read);
    ro.observe(el);
    el.addEventListener('scroll', read, { passive: true });
    el.addEventListener('wheel', wheel, { passive: false });
    for (const t of ['touchstart', 'touchmove', 'touchend', 'touchcancel'] as const) el.addEventListener(t, touch, { passive: false });
    return () => { cancelAnimationFrame(raf); ro.disconnect(); el.removeEventListener('scroll', read); el.removeEventListener('wheel', wheel); for (const t of ['touchstart', 'touchmove', 'touchend', 'touchcancel'] as const) el.removeEventListener(t, touch); };
  }, [zoomTo]);

  const first = sizes ? Math.max(1, pageAt(view.top) - 1) : 1;
  const end = sizes ? Math.min(sizes.length, pageAt(view.top + view.height) + 1) : 0;
  const current = sizes ? pageAt(view.top + view.height * 0.4) : start;
  useEffect(() => { if (sizes) onPage(current); }, [current, sizes, onPage]);

  useEffect(() => {
    if (!sizes) return;
    let on = true;
    void Promise.all(Array.from({ length: end - first + 1 }, async (_, i) => { const v = (await pdf.getPage(first + i)).getViewport({ scale: 1 }); return [first + i - 1, { w: v.width, h: v.height }] as const; })).then((real) => {
      if (!on || real.every(([i, s]) => Math.abs(sizes[i].w - s.w) < 0.5 && Math.abs(sizes[i].h - s.h) < 0.5)) return;
      hold(box.current!.clientWidth / 2, 0);
      setSizes((old) => { const next = [...old!]; for (const [i, s] of real) next[i] = s; return next; });
    }).catch(() => {});
    return () => { on = false; };
  }, [pdf, sizes, first, end, hold]);

  useImperativeHandle(ref, () => ({
    goTo(n) { const el = box.current, t = live.current.tops[Math.min(Math.max(1, n), live.current.tops.length) - 1]; if (el && t !== undefined) el.scrollTo({ top: t - GAP / 2 }); },
    zoom(f) { zoomTo(live.current.scale * f); },
    fit() { const el = box.current, s = live.current.sizes[0]; if (el && s) zoomTo((el.clientWidth - (el.clientWidth < 600 ? 12 : 48)) / s.w); },
  }), [zoomTo]);

  return (
    <div ref={box} tabIndex={0} aria-label="PDF sayfaları" className="relative h-full overflow-auto overscroll-contain bg-bg outline-none [overflow-anchor:none] [touch-action:pan-x_pan-y]">
      {sizes ? (
        <div className="relative mx-auto" style={{ height: total, width: Math.max(widest, 1), minWidth: '100%' }}>
          {Array.from({ length: Math.max(0, end - first + 1) }, (_, i) => first + i).map((n) => {
            const s = sizes[n - 1], w = s.w * scale;
            return <div key={n} className="absolute" style={{ top: tops[n - 1], left: `max(0px, calc(50% - ${w / 2}px))` }}><PageView pdf={pdf} n={n} width={w} height={s.h * scale} scale={scale} onCrop={onCrop} /></div>;
          })}
        </div>
      ) : <p className="p-8 text-center text-muted">PDF açılıyor</p>}
    </div>
  );
}
