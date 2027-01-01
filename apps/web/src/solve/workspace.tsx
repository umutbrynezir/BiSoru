'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { ArrowLeft, BookmarkSimple, CaretDown, CaretUp, CheckCircle, CloudCheck, CloudSlash, CloudArrowUp, CornersIn, CornersOut, Keyboard, Pause, Play } from '@phosphor-icons/react';
import { formatDuration } from '@bisoru/core';
import { api, ApiError } from '@/lib/api';
import type { KeyRow, LinkedThread, ResourceDetail, SolveData } from '@/lib/types';
import { Button, Check, cx, Dialog, Empty, IconButton, LinkButton, LoadError, toast, toastError, Toasts } from '@/ui';
import { AiButton } from '@/features/tutor';
import { AskDialog } from './ask-dialog';
import { finish, mark, openAttempt, tick, toggleRun, useAttempt } from './attempt';
import { KeyDialog } from './key-dialog';
import { isChoice, OpticForm } from './optic';
import type { Crop } from './page-view';
import { openPdf } from './pdf';
import { openDocument, pickTool, queue, step, useSolve } from './store';
import { QuickAnswer, ShortcutDialog } from './quick-answer';
import { Toolbar, TOOLS, ViewControls, ViewMenu } from './toolbar';
import { Viewer, type ViewerApi } from './viewer';

export default function Workspace({ id, userId, startPage }: { id: string; userId: string; startPage: number | null }) {
  const [data, setData] = useState<SolveData | null>(null);
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    let on = true, task: Awaited<ReturnType<typeof openPdf>> | undefined;
    setError(null);
    (async () => {
      const [d, t] = await Promise.all([api<SolveData>('GET', `/solve/${id}`), openPdf(id)]);
      task = t;
      const doc = await t.promise;
      if (!on) return;
      openDocument(id, userId, d.annotations);
      openAttempt(d.attempt, d.resource.questionCount);
      setData(d); setPdf(doc);
    })().catch((e) => { if (on) setError(e instanceof ApiError ? e : new Error('PDF açılamadı. Bağlantını kontrol edip yeniden dene.')); });
    return () => { on = false; void queue.flush(); void task?.destroy(); };
  }, [id, userId, round]);
  if (error) return <main className="mx-auto max-w-lg p-6 pt-24"><LoadError error={error} retry={() => setRound((r) => r + 1)} /><LinkButton href="/coz" variant="ghost" className="mt-4">PDF’lerime dön</LinkButton></main>;
  if (!data || !pdf) return <main className="flex h-dvh items-center justify-center text-muted" role="status">PDF ve notların açılıyor…</main>;
  return <Desk key={`${id}-${round}`} data={data} setData={setData} pdf={pdf} startPage={startPage} />;
}

function Clock() {
  const id = useAttempt((s) => s.id), running = useAttempt((s) => s.running), limit = useAttempt((s) => s.limitSec), sec = useAttempt((s) => Math.floor(s.elapsed));
  if (!id) return null;
  const left = limit ? limit - sec : null;
  return (
    <span className="flex items-center">
      <span role="timer" aria-label={left === null ? 'Geçen süre' : 'Kalan süre'} className={cx('figure text-xl', left !== null && left < 300 && 'text-bad-ink')}>{formatDuration(left ?? sec)}</span>
      <IconButton label={running ? 'Süreyi duraklat' : 'Süreyi başlat'} onClick={toggleRun}>{running ? <Pause size={18} weight="fill" /> : <Play size={18} weight="fill" />}</IconButton>
    </span>
  );
}
function SaveState() {
  const save = useSolve((s) => s.save);
  const [I, text] = save === 'saved' ? [CloudCheck, 'Kaydedildi'] : save === 'saving' ? [CloudArrowUp, 'Kaydediliyor'] : [CloudSlash, 'Bu cihazda kayıtlı. Bağlantı gelince gönderilecek'];
  return <span role="status" title={text} className={cx('inline-flex items-center gap-1.5 text-sm', save === 'error' ? 'text-bad-ink' : 'text-muted')}><I size={20} /><span className="max-lg:sr-only">{text}</span></span>;
}

function Desk({ data, setData, pdf, startPage }: { data: SolveData; setData: (d: SolveData) => void; pdf: PDFDocumentProxy; startPage: number | null }) {
  const router = useRouter();
  const { resource } = data;
  const start = Math.min(startPage ?? data.workspace.lastPage, pdf.numPages);
  const viewer = useRef<ViewerApi>(null);
  const [page, setPage] = useState(start);
  const pageRef = useRef(start);
  const [zoom, setZoom] = useState(1);
  const [tab, setTab] = useState<'optic' | 'forum' | 'marks' | 'ai'>('optic');
  const [sheet, setSheet] = useState(false);
  const [bookmarks, setBookmarks] = useState(data.workspace.bookmarks);
  const [threads, setThreads] = useState<LinkedThread[]>(data.threads);
  const [crop, setCrop] = useState<Crop | null>(null);
  const [setup, setSetup] = useState<KeyRow[] | null>(null);
  const [ending, setEnding] = useState(false);
  /** Odak modu: yalnızca sayfa, araçlar, süre ve etkin soru kalır. */
  const [focus, setFocus] = useState(false), [keys, setKeys] = useState(false);
  const attemptId = useAttempt((s) => s.id);
  const done = useAttempt((s) => Object.values(s.answers).filter((a) => a.choice).length), total = useAttempt((s) => s.total);

  const savePlace = useCallback((lastPage: number, marks: number[]) => queue.put(`/solve/${resource.id}/workspace`, { lastPage, bookmarks: marks }, 900), [resource.id]);
  const onPage = useCallback((n: number) => { if (pageRef.current === n) return; pageRef.current = n; setPage(n); }, []);
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } savePlace(page, bookmarks); }, [page, bookmarks, savePlace]);

  const end = useCallback(async (includeBlank: boolean) => {
    try { const id = await finish(includeBlank); if (id) router.push(`/sonuc/${id}`); } catch (e) { toastError(e); }
  }, [router]);

  useEffect(() => {
    let over = false;
    const t = setInterval(() => {
      tick(!document.hidden);
      const s = useAttempt.getState();
      if (!over && s.id && s.limitSec && s.elapsed >= s.limitSec) { over = true; toast('Süre doldu'); void end(true); }
    }, 1000);
    const leave = () => { if (document.hidden) queue.leave(); };
    const warn = (e: BeforeUnloadEvent) => { queue.leave(); if (useSolve.getState().save === 'error') e.preventDefault(); };
    document.addEventListener('visibilitychange', leave);
    window.addEventListener('beforeunload', warn);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', leave); window.removeEventListener('beforeunload', warn); };
  }, [end]);

  const jump = useCallback((n: number) => {
    useAttempt.setState({ active: n });
    const p = data.questions.find((q) => q.number === n)?.page ?? useAttempt.getState().answers[n]?.page;
    if (p && p !== pageRef.current) viewer.current?.goTo(p);
  }, [data.questions]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select, dialog')) return;
      const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
      if (mod && (k === 'z' || k === 'y')) { e.preventDefault(); const p = step(k === 'y' || e.shiftKey ? 'redo' : 'undo'); if (p && Math.abs(p - pageRef.current) > 0) viewer.current?.goTo(p); return; }
      if (mod || e.altKey) return;
      const { active, total } = useAttempt.getState();
      if (isChoice(e.key.toUpperCase(), resource.choiceCount)) mark(active, { choice: e.key.toUpperCase() as 'A' }, pageRef.current);
      else if (/^\d$/.test(k)) pickTool(TOOLS[(Number(k) + 9) % 10][0]);
      else if (k === 'j' || k === 'k') jump(Math.min(total, Math.max(1, active + (k === 'j' ? 1 : -1))));
      else if (k === 'm') mark(active, { flag: true }, pageRef.current);
      else if (k === 'f') setFocus((v) => !v);
      else if (k === '?') setKeys(true);
      else if (k === 'escape') setFocus(false);
      else if (k === '+' || k === '=') viewer.current?.zoom(1.2);
      else if (k === '-') viewer.current?.zoom(1 / 1.2);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [jump, resource.choiceCount]);

  const openSetup = () => api<ResourceDetail>('GET', `/resources/${resource.id}`).then((r) => setSetup(r.questions ?? [])).catch(toastError);
  const afterSetup = async () => {
    setSetup(null);
    try { await queue.flush(); const d = await api<SolveData>('GET', `/solve/${resource.id}`); openAttempt(d.attempt, d.resource.questionCount); setData(d); } catch (e) { toastError(e); }
  };
  const marked = bookmarks.includes(page);
  // Etkin soru kırpılan sayfada değilse numara önerilmez, yanlış soruya bağlanmasın.
  const active = attemptId ? useAttempt.getState().active : null;
  const activePage = data.questions.find((q) => q.number === active)?.page;
  const activeQuestion = active && crop && (!activePage || activePage === crop.page) ? active : null;

  return (
    <div className="flex h-dvh flex-col bg-bg">
      <header className="flex min-h-16 items-center gap-0.5 px-1.5 sm:gap-2 sm:px-4">
        <Link href="/coz" aria-label="Çalışmalarıma dön" className="inline-flex size-10 shrink-0 items-center justify-center rounded-full hover:bg-sunken"><ArrowLeft size={20} /></Link>
        <h1 className="min-w-0 flex-1 truncate text-lg max-sm:sr-only">{resource.title}</h1>
        <SaveState />
        <PageJump page={page} count={pdf.numPages} go={(n) => viewer.current?.goTo(n)} />
        {focus && attemptId ? <div className="rise mx-auto hidden rounded-full bg-surface p-1 shadow-lift lg:block"><QuickAnswer choices={resource.choiceCount} page={() => pageRef.current} onJump={jump} /></div> : <ViewControls zoom={zoom} view={viewer} />}
        <ViewMenu zoom={zoom} view={viewer} />
        <IconButton label={marked ? 'Sayfa işaretini kaldır' : 'Sayfayı işaretle'} aria-pressed={marked} onClick={() => setBookmarks((b) => (marked ? b.filter((x) => x !== page) : [...b, page].sort((a, c) => a - c)))} className={cx('max-sm:hidden', marked && 'text-link')}><BookmarkSimple size={20} weight={marked ? 'fill' : 'regular'} /></IconButton>
        <IconButton label="Klavye kısayolları (?)" onClick={() => setKeys(true)} className="max-lg:hidden"><Keyboard size={20} /></IconButton>
        <IconButton label={focus ? 'Odak modundan çık (F)' : 'Odak modu (F)'} active={focus} onClick={() => setFocus(!focus)} className="max-lg:hidden">{focus ? <CornersIn size={20} /> : <CornersOut size={20} />}</IconButton>
        <span className="ml-auto" /><Clock />
        {attemptId && <Button small onClick={() => setEnding(true)}>Bitir</Button>}
      </header>
      <div className="relative flex min-h-0 flex-1 flex-col">
        <Toolbar wide={focus} onStep={(p) => { if (p !== pageRef.current) viewer.current?.goTo(p); }} />
        <div className="relative flex min-h-0 flex-1">
          <div className="min-w-0 flex-1"><Viewer ref={viewer} pdf={pdf} start={start} onPage={onPage} onZoom={setZoom} onCrop={setCrop} /></div>
          <aside aria-label="Optik form ve forum" className={cx('flex flex-col overflow-hidden bg-surface lg:mr-4 lg:mb-4 lg:w-[21rem] lg:rounded-[1.75rem] lg:shadow-lift', 'max-lg:absolute max-lg:inset-x-0 max-lg:bottom-0 max-lg:rounded-t-[1.75rem] max-lg:shadow-[0_-8px_24px_rgb(15_23_42/0.12)]', sheet ? 'max-lg:h-[62%]' : 'max-lg:h-14', focus && 'lg:hidden')}>
            <div className="flex min-h-14 items-center justify-between gap-2 pr-2 pl-2 lg:hidden">
              {attemptId && !sheet ? <QuickAnswer choices={resource.choiceCount} page={() => pageRef.current} onJump={jump} /> : <span className="pl-4 font-semibold">{attemptId ? <>Optik form <span className="tabular-nums">{done}/{total}</span></> : 'Optik form'}</span>}
              <IconButton label={sheet ? 'Optik formu kapat' : 'Optik formu aç'} aria-expanded={sheet} onClick={() => setSheet((s) => !s)}>{sheet ? <CaretDown size={20} /> : <CaretUp size={20} />}</IconButton>
            </div>
            <div className={cx('flex min-h-0 flex-1 flex-col', !sheet && 'max-lg:hidden')}>
              <div role="tablist" className="mx-3 my-2 flex rounded-full bg-sunken p-1 lg:mt-3">
                {([['optic', attemptId ? `Optik ${done}/${total}` : 'Optik'], ['ai', 'AI'], ['forum', `Forum ${threads.length || ''}`], ['marks', `İşaretler ${bookmarks.length || ''}`]] as const).map(([v, l]) => (
                  <button key={v} role="tab" type="button" aria-selected={tab === v} onClick={() => setTab(v)} className={cx('min-h-9 flex-1 rounded-full text-sm font-semibold tabular-nums', tab === v ? 'bg-surface text-ink shadow-lift' : 'text-muted hover:text-ink')}>{l}</button>))}
              </div>
              <div role="tabpanel" className="min-h-0 flex-1 overflow-y-auto">
                {tab === 'optic' && <OpticForm data={data} threads={threads} page={() => pageRef.current} onJump={jump} onSetup={openSetup} />}
                {tab === 'ai' && <section className="grid gap-4 p-5">
                  <h2>BiSoru AI</h2>
                  <p className="text-sm text-muted">Soruyu ve şıkları birlikte seç. Seçimini kontrol ettikten sonra ipucu veya adım adım çözüm isteyebilirsin.</p>
                  <Button onClick={() => { useSolve.setState({ tool: 'crop' }); setSheet(false); toast('Soruyu sürükleyerek seç, ardından Yapay zekâ ile çöz seçeneğine dokun.'); }}>Soruyu seç</Button>
                  <AiButton label="Konu çalış" tasks={['explain', 'quiz', 'cards']} context={resource.subject} />
                </section>}
                {tab === 'forum' && <div className="grid gap-3 p-4">
                  {!threads.length && <Empty title="Bu kaynaktan sorulmuş soru yok"><p>Takıldığın soruyu kırp, foruma gönder. Yanıtlar burada görünür.</p></Empty>}
                  <Button variant="secondary" onClick={() => { useSolve.setState({ tool: 'crop' }); setSheet(false); toast('Sormak istediğin bölümü sayfada sürükleyerek seç'); }}>Bir soru kırp</Button>
                  {threads.map((t) => <a key={t.id} href={`/forum/${t.id}`} target="_blank" rel="noreferrer" className="rounded-2xl bg-sunken p-4 hover:bg-tint"><b className="font-semibold">{t.title}</b><span className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-muted">{t.questionNumber && <span>Soru {t.questionNumber}</span>}<span>{t.replies} yanıt</span>{t.solved && <span className="inline-flex items-center gap-1 font-semibold text-ok-ink"><CheckCircle size={16} weight="fill" />Çözüldü</span>}</span></a>)}
                </div>}
                {tab === 'marks' && <div className="grid gap-3 p-4"><Button variant="secondary" onClick={() => setBookmarks((b) => (marked ? b.filter((x) => x !== page) : [...b, page].sort((a, c) => a - c)))}>{marked ? `Sayfa ${page} işaretini kaldır` : `Sayfa ${page} için işaret koy`}</Button>{bookmarks.length ? <ul className="grid gap-1">{bookmarks.map((b) => <li key={b}><button type="button" onClick={() => { viewer.current?.goTo(b); setSheet(false); }} className={cx('flex min-h-11 w-full items-center gap-2 rounded-2xl px-4 text-left font-semibold hover:bg-sunken', b === page && 'bg-tint text-link')}><BookmarkSimple size={18} weight="fill" />Sayfa {b}</button></li>)}</ul> : <Empty title="İşaretli sayfa yok"><p>Dönmek istediğin sayfaları işaretle, buradan tek dokunuşla aç.</p></Empty>}</div>}
              </div>
            </div>
          </aside>
        </div>
      </div>
      {crop && <AskDialog pdf={pdf} crop={crop} resource={resource} question={activeQuestion} subject={data.questions.find((q) => q.number === activeQuestion)?.subject ?? resource.subject} onClose={() => setCrop(null)} onSent={(t) => { setThreads((x) => [t, ...x]); setCrop(null); setTab('forum'); useSolve.setState({ tool: 'hand' }); }} />}
      {setup && <KeyDialog resource={resource} rows={setup} onClose={() => setSetup(null)} onSaved={afterSetup} />}
      {keys && <ShortcutDialog onClose={() => setKeys(false)} />}
      {ending && <EndDialog onClose={() => setEnding(false)} onEnd={end} />}
      <Toasts />
    </div>
  );
}

function PageJump({ page, count, go }: { page: number; count: number; go: (n: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const apply = () => { const n = Number(draft); if (draft && n >= 1 && n <= count) go(n); setDraft(null); };
  return <form onSubmit={(e) => { e.preventDefault(); apply(); (document.activeElement as HTMLElement).blur(); }} className="flex items-center gap-1 text-sm font-semibold tabular-nums"><input aria-label="Sayfaya git" inputMode="numeric" value={draft ?? page} onFocus={(e) => { setDraft(String(page)); const el = e.currentTarget; requestAnimationFrame(() => el.select()); }} onChange={(e) => setDraft(e.target.value.replace(/\D/g, '').slice(0, 4))} onBlur={() => setDraft(null)} className="h-9 w-12 rounded-full bg-sunken text-center" /><span className="text-muted">/ {count}</span></form>;
}

function EndDialog({ onClose, onEnd }: { onClose: () => void; onEnd: (includeBlank: boolean) => Promise<void> }) {
  const { answers, total } = useAttempt.getState();
  const [includeBlank, setIncludeBlank] = useState(true);
  const [busy, setBusy] = useState(false);
  const list = Object.values(answers), left = total - list.filter((a) => a.choice).length, flags = list.filter((a) => a.flagged).length;
  return (
    <Dialog title="Testi bitir" onClose={onClose}>
      <p>{left ? `${left} soru boş.` : 'Bütün soruları işaretledin.'} {flags > 0 && `${flags} soruda emin değilsin.`}</p>
      <Check checked={includeBlank} onChange={(e) => setIncludeBlank(e.target.checked)}>Boş bıraktıklarımı da yanlış defterime ekle</Check>
      <div className="mt-4 flex flex-wrap gap-2"><Button busy={busy} onClick={async () => { setBusy(true); await onEnd(includeBlank); setBusy(false); }}>Bitir ve sonucu gör</Button><Button variant="ghost" onClick={onClose}>Teste dön</Button></div>
    </Dialog>
  );
}
