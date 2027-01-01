import { create } from 'zustand';
import type { Shape } from '@bisoru/core';
import { api, ApiError } from '@/lib/api';

export type Tool = 'hand' | 'pen' | 'hl' | 'eraser' | 'line' | 'arrow' | 'rect' | 'ellipse' | 'text' | 'crop';
export type ShapeTool = 'line' | 'arrow' | 'rect' | 'ellipse';
export const isShape = (t: Tool): t is ShapeTool => ['line', 'arrow', 'rect', 'ellipse'].includes(t);
export const pickTool = (tool: Tool) => useSolve.setState(isShape(tool) ? { tool, shape: tool } : { tool });
type Styled = 'pen' | 'hl' | 'shape' | 'text';
export const styleOf = (t: Tool): Styled | null => (t === 'pen' || t === 'hl' || t === 'text' ? t : isShape(t) ? 'shape' : null);
export const COLORS = ['#0F172A', '#2563EB', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6'];
export const WIDTHS: Record<Styled | 'eraser', number[]> = { pen: [1, 2, 3.5, 6], hl: [8, 12, 18, 26], shape: [1, 2, 3.5, 6], text: [10, 13, 18, 26], eraser: [6, 12, 24] };

/** Göz yormayan sayfa tonları. Yalnızca görünümü değiştirir, çizim renkleri aynı saklanır. */
export type Paper = 'white' | 'cream' | 'night';
export const PAPERS: Record<Paper, string> = { white: 'Beyaz', cream: 'Krem', night: 'Gece' };
const savedPaper = (): Paper => { try { const p = localStorage.getItem('bisoru:kagit'); return p && p in PAPERS ? (p as Paper) : 'white'; } catch { return 'white'; } };
export const setPaper = (paper: Paper) => { useSolve.setState({ paper }); try { localStorage.setItem('bisoru:kagit', paper); } catch { /* özel pencere */ } };

interface Edit { page: number; before: Shape[]; after: Shape[] }
interface State {
  tool: Tool; shape: ShapeTool; paper: Paper; color: Record<Styled, string>; width: Record<Styled | 'eraser', number>;
  shapes: Record<number, Shape[]>; undo: Edit[]; redo: Edit[]; penSeen: boolean; drawing: boolean; save: 'saved' | 'saving' | 'error';
}
export const useSolve = create<State>(() => ({
  tool: 'hand', shape: 'line', paper: savedPaper(), color: { pen: '#2563EB', hl: '#F59E0B', shape: '#0F172A', text: '#0F172A' }, width: { pen: 2, hl: 12, shape: 2, text: 13, eraser: 12 },
  shapes: {}, undo: [], redo: [], penSeen: false, drawing: false, save: 'saved',
}));
const { getState: get, setState: set } = useSolve;
const NONE: Shape[] = [];
export const shapesOf = (page: number) => get().shapes[page] ?? NONE;

/**
 * Kayıt sırası. Her değişiklik önce bu cihaza yazılır, sonra sunucuya gider.
 * Bağlantı koparsa cihazdaki kopya bir sonraki açılışta yeniden gönderilir.
 */
class SaveQueue {
  private jobs = new Map<string, { path: string; body: unknown; rev: number }>();
  private timer?: ReturnType<typeof setTimeout>;
  private running?: Promise<void>;
  private fails = 0;
  prefix = '';

  open(prefix: string) { this.prefix = prefix; this.jobs.clear(); clearTimeout(this.timer); this.fails = 0; set({ save: 'saved' }); }

  put(path: string, body: unknown, delay = 700) {
    this.jobs.set(path, { path, body, rev: (this.jobs.get(path)?.rev ?? 0) + 1 });
    try { localStorage.setItem(this.prefix + path, JSON.stringify(body)); } catch { /* depolama dolu, sunucu kaydı sürer */ }
    set({ save: 'saving' });
    this.schedule(delay);
  }
  pending<T>(path: string): T | null {
    try { return JSON.parse(localStorage.getItem(this.prefix + path) ?? 'null'); } catch { return null; }
  }
  pendingPaths() { return Object.keys(localStorage).filter((k) => k.startsWith(this.prefix)).map((k) => k.slice(this.prefix.length)); }
  private schedule(delay: number) { clearTimeout(this.timer); this.timer = setTimeout(() => void this.flush(), delay); }

  /** Kuyruğu boşaltır. Kaydedilemeyen iş kalırsa false döner. */
  async flush(): Promise<boolean> {
    clearTimeout(this.timer);
    await this.running;
    if (!this.jobs.size) return true;
    const prefix = this.prefix;
    this.running = (async () => {
      for (const job of [...this.jobs.values()]) {
        const { rev } = job;
        try { await api('PUT', job.path, job.body); }
        catch (e) {
          // Geçersiz istek yinelenince de geçmez, diğer hatalar yeniden denenir.
          if (!(e instanceof ApiError) || ![400, 404, 409].includes(e.status)) { this.fails++; break; }
        }
        this.fails = 0;
        if (this.prefix !== prefix) return;
        if (this.jobs.get(job.path)?.rev === rev) { this.jobs.delete(job.path); localStorage.removeItem(prefix + job.path); }
      }
    })();
    await this.running;
    this.running = undefined;
    const clean = !this.jobs.size;
    set({ save: clean ? 'saved' : this.fails ? 'error' : 'saving' });
    if (!clean) this.schedule(this.fails ? Math.min(30_000, 2000 * 2 ** this.fails) : 300);
    return clean;
  }
  /** Sekme kapanırken son kez dener. Büyük gövdeler yerel kopyadan sonra gönderilir. */
  leave() {
    for (const j of this.jobs.values()) {
      const body = JSON.stringify(j.body);
      if (body.length < 60_000) void fetch(`/api${j.path}`, { method: 'PUT', body, keepalive: true, headers: { 'content-type': 'application/json' } }).catch(() => {});
    }
  }
}
export const queue = new SaveQueue();
export const notePath = (id: string, page: number) => `/solve/${id}/annotations/${page}`;

let resourceId = '';
export function openDocument(id: string, userId: string, saved: { page: number; shapes: Shape[] }[]) {
  resourceId = id;
  queue.open(`bisoru:${userId}:${id}:`);
  const shapes: Record<number, Shape[]> = Object.fromEntries(saved.map((a) => [a.page, a.shapes]));
  for (const p of queue.pendingPaths()) {
    const page = Number(p.match(/annotations\/(\d+)$/)?.[1]);
    const local = page && queue.pending<{ shapes: Shape[] }>(p);
    if (local) { shapes[page] = local.shapes; queue.put(p, local); }
  }
  set({ shapes, undo: [], redo: [], tool: 'hand' });
}

/** Geçmişe yazmadan gösterir. Silgi sürüklenirken kullanılır. */
export const preview = (page: number, next: Shape[]) => set((s) => ({ shapes: { ...s.shapes, [page]: next } }));
export function commit(page: number, next: Shape[], before = shapesOf(page)) {
  set((s) => ({ shapes: { ...s.shapes, [page]: next }, undo: [...s.undo.slice(-199), { page, before, after: next }], redo: [] }));
  queue.put(notePath(resourceId, page), { shapes: next });
}
export const addShape = (page: number, shape: Shape) => commit(page, [...shapesOf(page), shape]);
/** Değişen sayfayı döndürür, görünüm oraya gidebilir. */
export function step(dir: 'undo' | 'redo') {
  const s = get();
  const edit = s[dir].at(-1);
  if (!edit) return null;
  const next = dir === 'undo' ? edit.before : edit.after;
  const other = dir === 'undo' ? 'redo' : 'undo';
  set({ shapes: { ...s.shapes, [edit.page]: next }, [dir]: s[dir].slice(0, -1), [other]: [...s[other], edit] } as Partial<State>);
  queue.put(notePath(resourceId, edit.page), { shapes: next });
  return edit.page;
}
export const newId = () => Math.random().toString(36).slice(2, 11) + Date.now().toString(36);
