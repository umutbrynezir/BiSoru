'use client';
import { useEffect, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { ArrowLeft, ArrowRight, CircleNotch } from '@phosphor-icons/react';
import { drawPage, openPdf } from '@/solve/pdf';
import { Button, IconButton } from '@/ui';

export type PdfQuestion = { resourceId: string; page: number | null; number: number };
export type Material = { image: string; text?: string };

function encode(canvas: HTMLCanvasElement): string {
  const image = canvas.toDataURL('image/jpeg', 0.88);
  if (!image.startsWith('data:image/jpeg') || image.length > 2800000) throw new Error('Görsel çok büyük. Yalnızca soruyu kırpıp tekrar dene.');
  return image;
}
export async function photo(blob: Blob): Promise<Material> {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(blob.type) || blob.size > 12 * 1024 * 1024) {
    throw new Error('En fazla 12 MB boyutunda JPEG, PNG veya WebP görseli seç.');
  }
  const pic = await createImageBitmap(blob);
  try {
    const scale = Math.min(1, 1600 / Math.max(pic.width, pic.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(pic.width * scale); canvas.height = Math.round(pic.height * scale);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = 'white'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(pic, 0, 0, canvas.width, canvas.height);
    return { image: encode(canvas) };
  } finally { pic.close(); }
}

// Tek sütunlu, numaralı PDF'lerde soruyu satır konumlarından ayır. Belirsizse öğrenci sayfayı görür.
async function fromPage(doc: PDFDocumentProxy, page: number, number: number, full: boolean, signal: AbortSignal) {
  const pdfPage = await doc.getPage(page);
  const view = pdfPage.getViewport({ scale: 1 });
  const { items } = await pdfPage.getTextContent();
  const parts = items.flatMap(item => {
    if (!('str' in item) || !item.str.trim()) return [];
    const [x, y] = view.convertToViewportPoint(item.transform[4], item.transform[5]);
    return [{ x, y, value: item.str.trim() }];
  });
  const starts = parts.filter(p => p.x < view.width * 0.2 && /^\d{1,3}\s*[.)]/.test(p.value));
  const start = starts.find(p => parseInt(p.value) === number);
  const next = starts.find(p => p.y > (start?.y ?? 0) + 18);
  const top = Math.max(0, (start?.y ?? 0) - 25);
  const bottom = next ? next.y - 21 : view.height;
  const area = !full && start && bottom - top > 60 ? { x: 0, y: top, w: view.width, h: bottom - top } : undefined;
  const text = area ? parts.filter(p => p.y >= top && p.y < bottom).map(p => p.value).join(' ').slice(0, 2000) : undefined;
  const canvas = await drawPage(doc, page, Math.min(3, 1600 / Math.max(view.width, area?.h ?? view.height)), signal, area);
  return { image: encode(canvas), text };
}

export function PdfPreview({ source, onReady }: { source: PdfQuestion; onReady: (material: Material | null) => void }) {
  const [page, setPage] = useState(source.page || 1);
  const [full, setFull] = useState(false);
  const [doc, setDoc] = useState<PDFDocumentProxy>();
  const [preview, setPreview] = useState<Material>();
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    const task = openPdf(source.resourceId);
    task.then(t => t.promise).then(pdf => {
      if (!active) return;
      setPage(n => Math.min(n, pdf.numPages)); setDoc(pdf);
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; void task.then(t => t.destroy()).catch(() => {}); };
  }, [source.resourceId]);
  useEffect(() => {
    if (!doc) return;
    const ctl = new AbortController();
    setError(false); setPreview(undefined); onReady(null);
    fromPage(doc, page, source.number, full, ctl.signal).then(data => {
      if (!ctl.signal.aborted) { setPreview(data); onReady(data); }
    }).catch(() => { if (!ctl.signal.aborted) setError(true); });
    return () => ctl.abort();
  }, [doc, source.number, page, full, onReady]);
  return <div className="grid min-w-0 gap-2">
    <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
      <span className="mr-auto">Soru {source.number}</span>
      <IconButton label="Önceki sayfa" disabled={page <= 1} onClick={() => setPage(page - 1)}><ArrowLeft /></IconButton>
      <span>Sayfa {page}{doc && ' / ' + doc.numPages}</span>
      <IconButton label="Sonraki sayfa" disabled={!doc || page >= doc.numPages} onClick={() => setPage(page + 1)}><ArrowRight /></IconButton>
    </div>
    {error ? <p role="alert" className="text-sm text-bad-ink">PDF okunamadı. Soruyu yaz veya bir görsel ekle.</p> :
      preview ? <div className="max-h-60 overflow-y-auto rounded-2xl bg-white ring-1 ring-line">
        <img className="w-full" src={preview.image} alt="Modele gönderilecek soru" />
      </div> : <CircleNotch size={24} className="animate-spin text-link" aria-label="PDF hazırlanıyor" />}
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
      Doğru sorunun göründüğünü kontrol et.
      {(preview?.text || full) && <Button small variant="ghost" onClick={() => setFull(!full)}>{full ? 'Soruyu ayır' : 'Tam sayfa'}</Button>}
    </div>
  </div>;
}
