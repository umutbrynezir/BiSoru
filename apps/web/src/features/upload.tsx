'use client';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { create } from 'zustand';
import { FilePdf } from '@phosphor-icons/react';
import { DIFFICULTIES, EXAMS, RESOURCE_KINDS, SUBJECTS } from '@bisoru/core';
import { ApiError, mutate, upload, useMe } from '@/lib/api';
import { size } from '@/lib/format';
import type { Resource } from '@/lib/types';
import { Button, Check, cx, Dialog, Field, Select, toast } from '@/ui';

/** Giriş yapmadan seçilen dosya, giriş sonrası kaldığı yerden devam eder. */
const usePending = create<{ file: File | null }>(() => ({ file: null }));

export function UploadZone({ compact, onPublish }: { compact?: boolean; onPublish?: () => void }) {
  const { me, loading } = useMe();
  const router = useRouter(), path = usePathname();
  const file = usePending((s) => s.file);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const take = (f?: File) => {
    if (!f) return;
    if (f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')) { toast('Yalnızca PDF yükleyebilirsin', true); return; }
    if (f.size > 100 * 1024 * 1024) { toast('Dosya çok büyük. En fazla 100 MB yükleyebilirsin.', true); return; }
    usePending.setState({ file: f });
    if (!me && !loading) { toast('Dosyan hazır. Kaydetmek için giriş yap.'); router.push('/giris?devam=/coz'); }
  };
  useEffect(() => { if (file && !me && !loading && path !== '/coz') usePending.setState({ file: null }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  return (
    <>
      <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]); }}
        className={cx('flex flex-wrap items-center gap-4 rounded-3xl p-4 text-ink transition-shadow sm:pl-5', compact ? 'border-2 border-dashed border-edge/40 bg-surface sm:p-6' : 'bg-surface', over && 'ring-4 ring-[#8db4ff]')}>
        <FilePdf size={36} className="shrink-0 text-link" />
        <div className="min-w-36 flex-1"><p className="font-semibold">PDF’ini buraya bırak</p><p className="text-sm text-muted">En fazla 100 MB. {onPublish ? 'Onayladığında kütüphanede yayımlanır.' : 'Özel tut veya toplulukla paylaş.'}</p></div>
        <Button onClick={() => input.current?.click()}>PDF seç</Button>
        <input ref={input} type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => { take(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
      {file && me && <UploadDialog onPublish={onPublish} file={file} exam={me.examType} onClose={() => usePending.setState({ file: null })} />}
    </>
  );
}

function UploadDialog({ file, exam, onClose, onPublish }: { onPublish?: () => void; file: File; exam: string; onClose: () => void }) {
  const router = useRouter();
  const [f, setF] = useState({ title: file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim().slice(0, 140), exam, subject: 'Karma', kind: 'SORU_BANKASI', difficulty: 'ORTA', topic: '', publisher: '', year: '' });
  const [share,setShare]=useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const bind = (k: keyof typeof f) => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) });
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null); setProgress(0);
    const form = new FormData();
    for (const [k, v] of Object.entries(f)) if (v) form.set(k, v);
    form.set('file', file);
    if (share) form.set('share','true');
    if (onPublish || share) {
      const fields = new FormData(e.currentTarget);
      form.set('license', String(fields.get('license') ?? ''));
      form.set('confirm', String(fields.get('confirm') === 'on'));
    }
    try {
      const r = await upload<Resource>(onPublish ? '/admin/resources' : '/resources', form, setProgress);
      onClose();
      void mutate(key=>typeof key==='string' && key.startsWith('/resources'));
      if (share) toast('PDF kütüphanene eklendi ve onaya gönderildi');
      if (onPublish) { toast('PDF kütüphanede yayımlandı'); onPublish(); }
      else router.push('/coz/' + r.id);
    }
    catch (x) { setError(x as ApiError); setProgress(null); }
  }
  return (
    <Dialog title={onPublish ? 'Kütüphaneye PDF ekle' : 'PDF yükle'} onClose={() => { if (progress === null) onClose(); }}>
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Ad" error={error?.field === 'title' && error.message} hint={size(file.size)}>{(p) => <input {...p} {...bind('title')} maxLength={140} />}</Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Sınav">{(p) => <Select {...p} {...bind('exam')} options={EXAMS} />}</Field>
          <Field label="Ders">{(p) => <Select {...p} {...bind('subject')} options={SUBJECTS} />}</Field>
        </div>
        <details className="rounded-2xl bg-sunken px-4 py-2"><summary className="min-h-9 content-center text-sm font-semibold">Ayrıntılar (isteğe bağlı)</summary>
          <div className="grid grid-cols-2 gap-4 py-3">
            <Field label="Tür">{(p) => <Select {...p} {...bind('kind')} options={RESOURCE_KINDS} />}</Field>
            <Field label="Zorluk">{(p) => <Select {...p} {...bind('difficulty')} options={DIFFICULTIES} />}</Field>
            <Field label="Konu">{(p) => <input {...p} {...bind('topic')} maxLength={80} />}</Field>
            <Field label="Yayıncı">{(p) => <input {...p} {...bind('publisher')} maxLength={80} />}</Field>
            <Field label="Yayın yılı" error={error?.field === 'year' && 'Geçerli bir yıl yaz.'}>{(p) => <input {...p} {...bind('year')} inputMode="numeric" maxLength={4} />}</Field>
          </div></details>
        {!onPublish && <Check checked={share} onChange={e=>setShare(e.target.checked)}>Toplulukla paylaş. Yönetici onayından sonra kullanıcı adım ve PDF herkes tarafından görülebilir.</Check>}
        {(onPublish || share) && <div className="grid gap-1">
          <Field label="Yayın izni veya lisans">{(p) => <input {...p} name="license" required minLength={10} maxLength={300} placeholder="Örn. Kendi hazırladığım ders notları" />}</Field>
          <Check name="confirm" required>Bu PDF’yi herkesle paylaşma hakkım olduğunu onaylıyorum.</Check>
        </div>}
        {error && !['title', 'year'].includes(error.field ?? '') && <p role="alert" className="text-sm text-bad-ink">{error.message}</p>}
        {progress !== null && <div><div role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-label="Yükleme" className="h-2 overflow-hidden rounded-full bg-sunken"><div className="h-full bg-primary transition-[width]" style={{ width: `${progress * 100}%` }} /></div><p className="mt-1 text-sm text-muted">{progress < 1 ? `%${Math.round(progress * 100)} yüklendi` : 'Dosya kontrol ediliyor'}</p></div>}
        <Button type="submit" busy={progress !== null}>{onPublish ? 'Yükle ve yayımla' : share?'Yükle ve onaya gönder':'Kütüphaneme ekle'}</Button>
      </form>
    </Dialog>
  );
}
