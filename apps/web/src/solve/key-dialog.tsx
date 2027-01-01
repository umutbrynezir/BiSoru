'use client';
import { useState } from 'react';
import { parseAnswerKey, SUBJECTS } from '@bisoru/core';
import { Plus, Trash } from '@phosphor-icons/react';
import { api, ApiError } from '@/lib/api';
import type { KeyRow, Resource } from '@/lib/types';
import { Button, Dialog, Field, IconButton, Select, toast } from '@/ui';

interface Section { subject: string; topic: string; from: string; to: string }
function toSections(rows: KeyRow[], fallback: Resource): Section[] {
  const out: Section[] = [];
  for (const r of rows) {
    const last = out.at(-1), topic = r.topic ?? '';
    if (last && last.subject === r.subject && last.topic === topic) last.to = String(r.number);
    else out.push({ subject: r.subject, topic, from: String(r.number), to: String(r.number) });
  }
  return out.length === 1 && out[0].subject === fallback.subject && out[0].topic === (fallback.topic ?? '') ? [] : out;
}

export function KeyDialog({ resource, rows = [], onClose, onSaved }: { resource: Resource; rows?: KeyRow[]; onClose: () => void; onSaved: () => void }) {
  const [count, setCount] = useState(resource.questionCount ? String(resource.questionCount) : '');
  const [choices, setChoices] = useState(String(resource.choiceCount));
  const [key, setKey] = useState(rows.some((r) => r.answer) ? rows.map((r) => r.answer ?? 'X').join('').replace(/(.{5})/g, '$1 ').trim() : '');
  const [sections, setSections] = useState<Section[]>(() => toSections(rows, resource));
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const parsed = parseAnswerKey(key);
  const err = (f: string) => error?.field?.split('.')[0] === f && error.message;
  const edit = (i: number, change: Partial<Section>) => setSections((s) => s.map((x, k) => (k === i ? { ...x, ...change } : x)));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      await api('PUT', `/resources/${resource.id}/key`, { questionCount: Number(count) || Math.max(0, ...parsed.keys()), choiceCount: Number(choices), key, sections: sections.map((s) => ({ ...s, from: Number(s.from), to: Number(s.to) })) });
      toast('Test bilgileri kaydedildi');
      onSaved();
    } catch (x) { setError(x as ApiError); } finally { setBusy(false); }
  }
  return (
    <Dialog title="Test bilgileri" onClose={onClose} wide>
      <form onSubmit={submit} className="grid gap-5">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Soru sayısı" error={err('questionCount')}>{(p) => <input {...p} inputMode="numeric" value={count} onChange={(e) => setCount(e.target.value.replace(/\D/g, ''))} placeholder={parsed.size ? String(Math.max(...parsed.keys())) : '40'} />}</Field>
          <Field label="Seçenek sayısı">{(p) => <Select {...p} value={choices} onChange={(e) => setChoices(e.target.value)} options={{ 5: '5 (A-E)', 4: '4 (A-D)' }} />}</Field>
        </div>
        <Field label="Cevap anahtarı (isteğe bağlı)" error={err('key')} hint={parsed.size ? `${parsed.size} cevap okundu.` : 'ABCDE veya 1-A 2-B biçiminde yapıştır. İptal soru için X yaz. Testi bitirdikten sonra da ekleyebilirsin.'}>
          {(p) => <textarea {...p} rows={3} value={key} onChange={(e) => setKey(e.target.value)} className={`${p.className} py-2 tracking-widest uppercase`} autoCapitalize="characters" spellCheck={false} />}
        </Field>
        <fieldset className="grid gap-3">
          <legend className="mb-1 text-sm font-semibold">Ders ve konu bölümleri (isteğe bağlı)</legend>
          <p className="text-sm text-muted">Bölüm eklersen sonuçlar ve eksik analizi ders ders ayrılır. Eklemezsen hepsi {resource.subject} sayılır.</p>
          {sections.map((s, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2 sm:grid-cols-[1.2fr_1.4fr_4.5rem_4.5rem_auto]">
              <Select aria-label="Ders" value={s.subject} onChange={(e) => edit(i, { subject: e.target.value })} options={SUBJECTS} />
              <input aria-label="Konu" placeholder="Konu" value={s.topic} onChange={(e) => edit(i, { topic: e.target.value })} className="min-h-11 min-w-0 rounded-2xl border border-edge/60 bg-surface px-3" />
              <div className="max-sm:order-last max-sm:col-span-2 max-sm:flex max-sm:gap-2 sm:contents">
                <input aria-label="İlk soru" placeholder="İlk" inputMode="numeric" value={s.from} onChange={(e) => edit(i, { from: e.target.value.replace(/\D/g, '') })} className="min-h-11 w-full rounded-2xl border border-edge/60 bg-surface px-3" />
                <input aria-label="Son soru" placeholder="Son" inputMode="numeric" value={s.to} onChange={(e) => edit(i, { to: e.target.value.replace(/\D/g, '') })} className="min-h-11 w-full rounded-2xl border border-edge/60 bg-surface px-3" />
              </div>
              <IconButton label="Bölümü sil" onClick={() => setSections((x) => x.filter((_, k) => k !== i))}><Trash size={20} /></IconButton>
            </div>))}
          {err('sections') && <p className="text-sm text-bad-ink">{err('sections')}</p>}
          <Button variant="secondary" small className="justify-self-start" onClick={() => setSections((s) => [...s, { subject: resource.subject, topic: '', from: String(Number(s.at(-1)?.to ?? 0) + 1), to: count }])}><Plus size={16} />Bölüm ekle</Button>
        </fieldset>
        {error && !['questionCount', 'key', 'sections'].includes(error.field?.split('.')[0] ?? '') && <p role="alert" className="text-sm text-bad-ink">{error.message}</p>}
        <Button type="submit" busy={busy}>Kaydet</Button>
      </form>
    </Dialog>
  );
}
