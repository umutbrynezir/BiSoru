'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { ArrowSquareOut, NotePencil } from '@phosphor-icons/react';
import { CHOICES, REVIEW_INTERVALS, type Choice } from '@bisoru/core';
import { api, useApi } from '@/lib/api';
import { date } from '@/lib/format';
import type { Mistake } from '@/lib/types';
import { drawPage, isCancel, openPdf } from '@/solve/pdf';
import { Bubble, Button, cx, Dialog, Empty, LinkButton, LoadError, Select, Skeleton, toast, toastError } from '@/ui';
import { Banner } from '@/ui/banner';
import { AiButton } from './tutor';
import { Private } from './shell';

export const Mistakes = () => <Private reason="Yanlış ve boş bıraktığın sorular bu defterde birikir."><Notebook /></Private>;
function Help({ m }: { m: Mistake }) {
  return <AiButton mistakeId={m.id} pdf={{ resourceId: m.resourceId, page: m.page, number: m.number }}
    context={`${m.subject} · ${m.topic ?? 'Soru'} · ${m.number}. soru · ${m.lastChoice ? 'Seçimim ' + m.lastChoice : 'Boş bıraktım'}`} />;
}
function Notebook() {
  const params = useSearchParams();
  const learned = params.get('durum') === 'ogrenilen', subject = params.get('ders') ?? '', topic = params.get('konu') ?? '';
  // Filtreler adreste durur: yenileyince veya soruya gidip dönünce kaybolmaz.
  const filter = (next: { durum?: string; ders?: string; konu?: string }) => {
    const q = new URLSearchParams(Object.entries(next).filter(([, v]) => v)).toString();
    window.history.replaceState(null, '', `/yanlislar${q && `?${q}`}`);
  };
  const durum = learned ? 'ogrenilen' : '';
  const { data, error, mutate } = useApi<{ items: Mistake[] }>(`/mistakes${learned ? '?learned=1' : ''}`);
  const [note, setNote] = useState<Mistake | null>(null);
  const [test, setTest] = useState<Mistake[] | null>(null);
  const all = data?.items ?? [];
  const subjects = [...new Set(all.map((m) => m.subject))], topics = [...new Set(all.filter((m) => !subject || m.subject === subject).map((m) => m.topic).filter((t): t is string => !!t))];
  const list = all.filter((m) => (!subject || m.subject === subject) && (!topic || m.topic === topic));
  const due = list.filter((m) => m.due);
  const started = useRef(false);
  // Ana sayfadaki "Tekrara başla" düğmesi listeyi atlayıp doğrudan tura götürür.
  useEffect(() => {
    if (!data || started.current || new URLSearchParams(location.search).get('basla') !== '1') return;
    started.current = true;
    window.history.replaceState(null, '', '/yanlislar');
    const now = data.items.filter((m) => m.due);
    if (now.length) setTest(now);
  }, [data]);
  const repeated = all.filter((m) => m.wrongCount > 1);
  if (test) return <Review items={test} onClose={() => { setTest(null); void mutate(); }} />;
  const setDone = (m: Mistake, v: boolean): Promise<unknown> => api('PATCH', `/mistakes/${m.id}`, { learned: v }).then(() => { toast(v ? 'Öğrenildi olarak işaretlendi' : 'Deftere geri alındı', false, v ? { label: 'Geri al', run: () => void setDone(m, false) } : undefined); return mutate(); }).catch(toastError);
  return (
    <div className="grid gap-6">
      <Banner art="yanlislar" title="Yanlış defteri" text={<>Doğru bildiğin soru {REVIEW_INTERVALS.slice(1).join(', ')} gün aralıklarla yeniden gelir. Son tekrarı da bilirsen öğrenildi sayılır.</>} />
      <div className="flex flex-wrap gap-3"><div className="flex rounded-full bg-sunken p-1">{([[false, 'Çalışılacak'], [true, 'Öğrenilen']] as const).map(([v, l]) => <button key={l} type="button" aria-pressed={learned === v} onClick={() => { filter({ durum: v ? 'ogrenilen' : '' }); }} className={cx('min-h-9 rounded-full px-4 text-sm font-semibold', learned === v ? 'bg-surface text-link shadow-sm' : 'text-muted')}>{l}</button>)}</div>
        {subjects.length > 1 && <Select aria-label="Ders" className="!w-auto" value={subject} onChange={(e) => { filter({ durum, ders: e.target.value }); }} options={subjects} empty="Bütün dersler" />}
        {topics.length > 1 && <Select aria-label="Konu" className="!w-auto max-w-56" value={topic} onChange={(e) => filter({ durum, ders: subject, konu: e.target.value })} options={topics} empty="Bütün konular" />}</div>
      {error ? <LoadError error={error} retry={() => mutate()} /> : !data ? <Skeleton /> : !list.length ? <Empty title={learned ? 'Henüz öğrenildi işaretlediğin soru yok' : 'Defterin boş'}>{!learned && <><p>Cevap anahtarı olan bir testi bitirdiğinde yanlışların buraya eklenir.</p><LinkButton href="/kutuphane" variant="secondary">Bir test seç</LinkButton></>}</Empty> : <>
        {!learned && <div className="flex flex-wrap items-center gap-3"><Button disabled={!due.length} onClick={() => setTest(due)}>{due.length ? `Bugünün ${due.length} tekrarını çöz` : 'Bugünlük tekrar bitti'}</Button><Button variant="secondary" onClick={() => setTest([...list].sort(() => Math.random() - 0.5))}>{list.length} sorudan karışık test</Button></div>}
        {!learned && repeated.length > 0 && <p className="text-muted">{repeated.length} soruyu birden çok kez yanlış yaptın. En sık: {[...repeated].sort((a, b) => b.wrongCount - a.wrongCount).slice(0, 3).map((m) => `${m.topic ?? m.subject} (${m.wrongCount} kez)`).join(', ')}.</p>}
        {!learned && <AiButton label="Yanlışlarımı analiz et" tasks={['coach', 'plan', 'quiz', 'cards']} context={'Tekrar edilecek sorular ve hata sayıları\n' + list.slice(0, 80).map(m => `${m.subject} ${m.topic ?? ''} · ${m.wrongCount} hata`).join('\n')} />}
        <ul>{list.map((m) => <li key={m.id} className="-mx-4 grid gap-2 rounded-3xl p-4 hover:bg-sunken xl:grid-cols-[1fr_auto] xl:items-center">
          <div className="min-w-0"><p className="font-semibold">{m.topic ?? m.subject}</p><p className="text-sm text-muted">{m.resource.title}, soru {m.number}. {m.lastChoice ? `Cevabın ${m.lastChoice}` : 'Boş'}. {learned ? '' : m.due ? 'Tekrar zamanı geldi.' : `Tekrar: ${date(m.dueAt)}.`}</p>{m.note && <p className="mt-1 text-sm whitespace-pre-wrap">{m.note}</p>}</div>
          <div className="flex flex-wrap gap-1"><Help m={m} /><Button small variant="ghost" onClick={() => setNote(m)}><NotePencil size={18} />Not</Button><LinkButton small variant="ghost" href={`/coz/${m.resourceId}${m.page ? `?sayfa=${m.page}` : ''}`}><ArrowSquareOut size={18} />PDF’te aç</LinkButton><Button small variant="secondary" onClick={() => setDone(m, !learned)}>{learned ? 'Geri al' : 'Öğrendim'}</Button></div></li>)}</ul></>}
      {note && <NoteDialog m={note} onClose={() => setNote(null)} onSaved={() => { setNote(null); void mutate(); }} />}
    </div>
  );
}
function NoteDialog({ m, onClose, onSaved }: { m: Mistake; onClose: () => void; onSaved: () => void }) {
  const [text, setText] = useState(m.note);
  return <Dialog title={`Soru ${m.number} notu`} onClose={onClose}><form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); api('PATCH', `/mistakes/${m.id}`, { note: text }).then(() => { toast('Not kaydedildi'); onSaved(); }).catch(toastError); }}><textarea aria-label="Not" autoFocus rows={5} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} className="rounded-2xl border border-edge/60 bg-surface p-3" placeholder="Neyi kaçırdın?" /><Button type="submit">Kaydet</Button></form></Dialog>;
}

function Review({ items, onClose }: { items: Mistake[]; onClose: () => void }) {
  const [i, setI] = useState(0), [picked, setPicked] = useState<Choice | null>(null), [right, setRight] = useState(0);
  const [result, setResult] = useState<{ correct: boolean; answer: Choice; dueAt: string; learned: boolean } | null>(null);
  const m = items[i];
  if (!m) return <div className="grid justify-items-start gap-4 py-10"><h1>Tekrar bitti</h1><p className="text-lg text-muted">{items.length} sorudan {right} tanesini doğru yaptın.</p><Button onClick={onClose}>Deftere dön</Button></div>;
  const pick = (choice: Choice) => { setPicked(choice); api<NonNullable<typeof result>>('POST', `/mistakes/${m.id}/review`, { choice }).then((r) => { setResult(r); if (r.correct) setRight((n) => n + 1); }).catch((e) => { setPicked(null); toastError(e); }); };
  const next = () => { setI(i + 1); setPicked(null); setResult(null); };
  return (
    <div className="grid gap-5">
      <div className="flex items-center justify-between gap-4"><h1 className="text-xl">Soru {m.number}, {m.topic ?? m.subject}</h1><span className="shrink-0 font-semibold tabular-nums">{i + 1} / {items.length}</span></div>
      <div aria-hidden className="h-1 overflow-hidden rounded-full bg-ink/10"><div className="h-full rounded-full bg-link transition-[width] duration-500 ease-out" style={{ width: `${((i + (result ? 1 : 0)) / items.length) * 100}%` }} /></div>
      <div className="sticky top-18 z-10 flex flex-wrap items-center gap-3 rounded-[1.75rem] bg-surface p-3 shadow-lift ring-1 ring-line sm:p-4">
        <div role="group" aria-label="Cevabın" className="flex gap-2">{CHOICES.slice(0, m.resource.choiceCount).map((c) => <Bubble key={c} letter={c} size={40} filled={picked === c || (!!result && c === result.answer)} tone={result ? (c === result.answer ? 'ok' : c === picked ? 'bad' : undefined) : undefined} disabled={!!picked} onClick={() => pick(c)} />)}</div>
        <p aria-live="polite" className="min-w-40 flex-1">{result && <><b className={cx('font-semibold', result.correct ? 'text-ok-ink' : 'text-bad-ink')}>{result.correct ? 'Doğru.' : `Yanlış, cevap ${result.answer}.`}</b> {result.learned ? 'Öğrenildi olarak işaretlendi.' : `${date(result.dueAt)} günü yeniden gelecek.`}</>}</p>
        {result && <Help m={{ ...m, lastChoice: picked }} />}
        {result ? <Button onClick={next}>{i + 1 < items.length ? 'Sonraki soru' : 'Bitir'}</Button> : <Button variant="ghost" onClick={next}>Atla</Button>}<Button variant="ghost" onClick={onClose}>Çık</Button>
      </div>
      {m.note && result && <p className="rounded-3xl bg-sunken p-5 whitespace-pre-wrap">Notun: {m.note}</p>}
      <PageImage resourceId={m.resourceId} page={m.page} number={m.number} />
    </div>
  );
}

/** Aynı kaynaktaki ardışık sorularda PDF yeniden açılmaz. */
function PageImage({ resourceId, page, number }: { resourceId: string; page: number | null; number: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [pdf, setPdf] = useState<{ id: string; doc: PDFDocumentProxy } | null>(null);
  const [failed, setFailed] = useState(false);
  const [n, setN] = useState(page ?? 1);
  useEffect(() => setN(page ?? 1), [page, number, resourceId]);
  useEffect(() => {
    let on = true; setFailed(false);
    const task = openPdf(resourceId);
    task.then((t) => t.promise).then((doc) => { if (on) setPdf({ id: resourceId, doc }); }).catch(() => { if (on) setFailed(true); });
    return () => { on = false; void task.then((t) => t.destroy()).catch(() => {}); };
  }, [resourceId]);
  const doc = useMemo(() => (pdf?.id === resourceId ? pdf.doc : null), [pdf, resourceId]);
  useEffect(() => {
    if (!doc || !box.current) return;
    const ctl = new AbortController(), el = box.current;
    doc.getPage(n).then((p) => drawPage(doc, n, (el.clientWidth / p.getViewport({ scale: 1 }).width) * Math.min(2.5, devicePixelRatio), ctl.signal)).then((c) => { if (!ctl.signal.aborted) { c.className = 'block w-full'; el.replaceChildren(c); } }).catch((e) => { if (!isCancel(e) && !ctl.signal.aborted) setFailed(true); });
    return () => ctl.abort();
  }, [doc, n]);
  return <div className="mx-auto w-full max-w-3xl">
    {!page && <p className="mb-2 text-sm text-muted">Bu sorunun sayfası kayıtlı değil. Sayfalar arasında gezerek bul.</p>}
    <div className="mb-2 flex items-center gap-2 text-sm"><Button small variant="secondary" disabled={n <= 1} onClick={() => setN(n - 1)}>Önceki sayfa</Button><span className="tabular-nums">Sayfa {n}</span><Button small variant="secondary" disabled={!doc || n >= doc.numPages} onClick={() => setN(n + 1)}>Sonraki sayfa</Button></div>
    {failed ? <LoadError error={new Error('PDF açılamadı.')} /> : <div ref={box} className="min-h-96 overflow-hidden rounded-2xl bg-white ring-1 ring-black/10" />}</div>;
}
