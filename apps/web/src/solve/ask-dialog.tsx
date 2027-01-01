'use client';
import { useEffect, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { FORUM_CATEGORIES } from '@bisoru/core';
import { api, ApiError } from '@/lib/api';
import type { LinkedThread, Resource } from '@/lib/types';
import { Button, Check, Dialog, Field, Select, toast } from '@/ui';
import type { Crop } from './page-view';
import { Tutor } from '@/features/tutor';
import { drawPage } from './pdf';

const CATEGORY: Record<string, string> = { Matematik: 'matematik', Geometri: 'matematik', Türkçe: 'turkce-edebiyat', Edebiyat: 'turkce-edebiyat', Fizik: 'fen', Kimya: 'fen', Biyoloji: 'fen', Tarih: 'sosyal', Coğrafya: 'sosyal', Felsefe: 'sosyal', 'Din Kültürü': 'sosyal', 'Yabancı Dil': 'yabanci-dil' };

export function AskDialog({ pdf, crop, resource, subject, question, onClose, onSent }: { pdf: PDFDocumentProxy; crop: Crop; resource: Resource; subject: string; question: number | null; onClose: () => void; onSent: (t: LinkedThread) => void }) {
  const [image, setImage] = useState<{ blob: Blob; url: string } | null>(null);
  const [ai, setAi] = useState(false);
  const [number, setNumber] = useState(question ? String(question) : '');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState(CATEGORY[subject] ?? 'soru-cozum');
  const [rights, setRights] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let url = '';
    const ctl = new AbortController();
    drawPage(pdf, crop.page, Math.min(3, 1800 / Math.max(crop.w, crop.h)), ctl.signal, crop)
      .then((c) => new Promise<Blob | null>((r) => c.toBlob(r, 'image/png')))
      .then((blob) => { if (blob && !ctl.signal.aborted) { url = URL.createObjectURL(blob); setImage({ blob, url }); } })
      .catch(() => { if (!ctl.signal.aborted) setError(new ApiError('Bölüm kırpılamadı. Yeniden seçmeyi dene.', 0)); });
    return () => { ctl.abort(); if (url) URL.revokeObjectURL(url); };
  }, [pdf, crop]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!image) return;
    setBusy(true); setError(null);
    const f = new FormData();
    for (const [k, v] of Object.entries({ category, title, body, resourceId: resource.id, page: String(crop.page), rights: String(rights), ...(number && { questionNumber: number }) })) f.set(k, v);
    f.set('file', image.blob, 'soru.png');
    try {
      const { id } = await api<{ id: string }>('POST', '/forum/threads', f);
      toast('Sorun forumda. Yanıtlar bu PDF’in Forum sekmesinde görünecek.');
      onSent({ id, title, page: crop.page, questionNumber: number ? Number(number) : null, solved: false, replies: 0, mine: true });
    } catch (x) { setError(x as ApiError); } finally { setBusy(false); }
  }
  const err = (f: string) => error?.field === f && error.message;
  return (
    <Dialog wide={ai} title={ai ? 'BiSoru AI' : 'Soruyu paylaş'} onClose={onClose}>
      <div className="mb-4 flex gap-2">
        <Button small variant={ai ? 'secondary' : 'primary'} onClick={() => setAi(false)}>Foruma sor</Button>
        <Button small variant={ai ? 'primary' : 'secondary'} disabled={!image} onClick={() => setAi(true)}>Yapay zekâ ile çöz</Button>
      </div>
      {ai && image ? <Tutor tasks={['solve', 'hint', 'explain', 'similar', 'quiz']} image={image.url} context={subject + ' · Seçilen soru'} /> :
      <form onSubmit={submit} className="grid gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <div className="flex min-h-24 items-center justify-center overflow-hidden rounded-2xl bg-white ring-1 ring-line">{image ? <img src={image.url} alt="Kırpılan soru" className="max-h-56 w-auto" /> : <span className="text-sm text-[#4a5a73]">Kırpılıyor</span>}</div>
        <Field label="Başlık" error={err('title')}>{(p) => <input {...p} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Hangi adımda takıldın?" maxLength={160} />}</Field>
        <Field label="Açıklama" error={err('body')} hint="Formül için $x^2$ yazabilirsin.">{(p) => <textarea {...p} value={body} onChange={(e) => setBody(e.target.value)} rows={3} className={`${p.className} py-2`} />}</Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Kategori">{(p) => <Select {...p} value={category} onChange={(e) => setCategory(e.target.value)} options={FORUM_CATEGORIES} />}</Field>
          <Field label="Soru numarası">{(p) => <input {...p} inputMode="numeric" value={number} onChange={(e) => setNumber(e.target.value.replace(/\D/g, '').slice(0, 3))} />}</Field>
        </div>
        <Check checked={rights} onChange={(e) => setRights(e.target.checked)}>Bu soru bölümünü paylaşmaya hakkım var. Yayınevinin izin vermediği içerikleri paylaşmıyorum.</Check>
        {error && !['title', 'body'].includes(error.field ?? '') && <p role="alert" className="text-sm text-bad-ink">{error.message}</p>}
        <Button type="submit" busy={busy} disabled={!image || !rights}>Foruma gönder</Button>
      </form>}
    </Dialog>
  );
}
