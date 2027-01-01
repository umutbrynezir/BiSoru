/** Koordinatlar PDF sayfa birimindedir, bu yüzden yakınlaştırmadan ve ekrandan bağımsızdır. */
export type Shape =
  | { id: string; t: 'pen' | 'hl'; c: string; w: number; p: number[] }
  | { id: string; t: 'line' | 'arrow' | 'rect' | 'ellipse'; c: string; w: number; x1: number; y1: number; x2: number; y2: number }
  | { id: string; t: 'text'; c: string; s: number; x: number; y: number; text: string };

export function segmentDistance(px: number, py: number, x1: number, y1: number, x2: number, y2: number) {
  const dx = x2 - x1, dy = y2 - y1;
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len)) : 0;
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

/** Silgi dairesi şekle değiyor mu? */
export function hitShape(s: Shape, x: number, y: number, radius: number): boolean {
  if (s.t === 'text') {
    const lines = s.text.split('\n');
    const w = Math.max(...lines.map((l) => l.length)) * s.s * 0.55;
    return x >= s.x - radius && x <= s.x + w + radius && y >= s.y - radius && y <= s.y + lines.length * s.s * 1.3 + radius;
  }
  const r = radius + s.w / 2;
  if ('p' in s) {
    if (s.p.length === 2) return Math.hypot(x - s.p[0], y - s.p[1]) <= r;
    for (let i = 0; i + 3 < s.p.length; i += 2)
      if (segmentDistance(x, y, s.p[i], s.p[i + 1], s.p[i + 2], s.p[i + 3]) <= r) return true;
    return false;
  }
  const { x1, y1, x2, y2 } = s;
  if (s.t === 'line' || s.t === 'arrow') return segmentDistance(x, y, x1, y1, x2, y2) <= r;
  if (s.t === 'rect')
    return [[x1, y1, x2, y1], [x2, y1, x2, y2], [x2, y2, x1, y2], [x1, y2, x1, y1]].some(([a, b, c, d]) => segmentDistance(x, y, a, b, c, d) <= r);
  const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2, rx = Math.abs(x2 - x1) / 2, ry = Math.abs(y2 - y1) / 2;
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2, b = ((i + 1) / 48) * Math.PI * 2;
    if (segmentDistance(x, y, cx + rx * Math.cos(a), cy + ry * Math.sin(a), cx + rx * Math.cos(b), cy + ry * Math.sin(b)) <= r) return true;
  }
  return false;
}
