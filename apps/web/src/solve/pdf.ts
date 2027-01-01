import type { PDFDocumentProxy } from 'pdfjs-dist';

let lib: Promise<typeof import('pdfjs-dist')> | undefined;
const load = () => (lib ??= import('pdfjs-dist').then((m) => { m.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs'; return m; }));

/** Dosyayı Range istekleriyle parça parça okur. Büyük PDF'in tamamı inmeden ilk sayfa açılır. */
export async function openPdf(resourceId: string) {
  const { getDocument } = await load();
  return getDocument({ url: `/api/resources/${resourceId}/file`, rangeChunkSize: 65_536, disableAutoFetch: true, disableStream: true, cMapUrl: '/pdfjs/cmaps/', standardFontDataUrl: '/pdfjs/standard_fonts/', wasmUrl: '/pdfjs/wasm/', iccUrl: '/pdfjs/iccs/' });
}

const MAX_PIXELS = 16_000_000;
/** `area` verilirse sayfanın yalnızca o bölümünü çizer (PDF biriminde). */
export async function drawPage(pdf: PDFDocumentProxy, n: number, scale: number, signal?: AbortSignal, area?: { x: number; y: number; w: number; h: number }) {
  const page = await pdf.getPage(n);
  signal?.throwIfAborted();
  const base = page.getViewport({ scale: 1 });
  const w = area?.w ?? base.width, h = area?.h ?? base.height;
  const s = Math.min(scale, Math.sqrt(MAX_PIXELS / (w * h)));
  const viewport = page.getViewport({ scale: s, offsetX: -(area?.x ?? 0) * s, offsetY: -(area?.y ?? 0) * s });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * s));
  canvas.height = Math.max(1, Math.round(h * s));
  const task = page.render({ canvas, viewport });
  const abort = () => task.cancel();
  signal?.addEventListener('abort', abort);
  try { await task.promise; } finally { signal?.removeEventListener('abort', abort); }
  return canvas;
}
export const isCancel = (e: unknown) => e instanceof Error && (e.name === 'AbortError' || e.name === 'RenderingCancelledException');
