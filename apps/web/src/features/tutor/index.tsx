'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen, CalendarDots, Cards, CircleNotch, Copy, Exam, ImageSquare, LockKey,
  Notebook, PaperPlaneRight, Sparkle, StopCircle, X, type Icon,
} from '@phosphor-icons/react';
import {FigureSelect} from '../question-figure';
import { type FigureMode,AI_TASKS, checkEquation, type AiTask, type TutorReply, type TutorTurn } from '@bisoru/core';
import { api, useApi, useMe } from '@/lib/api';
import { Button, cx, Dialog, IconButton, LinkButton, toast } from '@/ui';
import { RichText } from '@/ui/rich-text';
import { PdfPreview, photo, type Material, type PdfQuestion } from './material';
import { Deck, Practice } from './practice';

type Source = {
  tasks: AiTask[];
  context?: string;
  pdf?: PdfQuestion;
  image?: string;
  mistakeId?: string;
  answer?: string | null;
  onUse?: (text: string) => void;
};
const tools: Partial<Record<AiTask, [Icon, string, string]>> = {
  solve: [Exam, 'Bir soru yaz veya fotoğrafını ekle…', '3x + 5 = 26 denkleminde x nasıl bulunur?'],
  explain: [BookOpen, 'Hangi konuyu öğrenmek istiyorsun?', 'Fotosentezi bir örnekle anlat.'],
  quiz: [Notebook, 'Üç soruluk mini testin konusunu yaz…', 'TYT Türkçe, yazım kuralları'],
  plan: [CalendarDots, 'Hedefini ve günlük çalışma süreni yaz…', 'TYT matematik için günde 60 dakikam var.'],
  cards: [Cards, 'Tekrar etmek istediğin konuyu yaz…', 'Hücre organelleri ve görevleri'],
  summary: [Copy, 'Notlarını buraya yapıştır veya bir görsel ekle…', 'Mitoz ve mayozun farklarını özetle.'],
};
const verbs: Partial<Record<AiTask, string>> = {
  solve: 'Çözümü göster', explain: 'Konuyu anlat', plan: 'Plan oluştur', quiz: 'Test oluştur', similar: 'Soru üret',
  cards: 'Kartları hazırla', hint: 'İpucu ver', summary: 'Özetle', coach: 'Analiz et', diagnose: 'Hatamı incele',
  resources: 'Kaynak öner', draft: 'Metni düzenle',
};
const defaultTasks: AiTask[] = ['solve', 'hint', 'diagnose', 'explain', 'similar', 'quiz', 'cards'];
export function AiButton({ label = 'Yapay zekâ ile çöz', tasks = defaultTasks, ...source }: Partial<Source> & { label?: string }) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-9 w-fit items-center justify-center gap-2 rounded-full border border-link/10 bg-tint px-3.5 py-1.5 text-sm font-semibold text-link transition-colors hover:border-link/40">
      <Sparkle size={17} weight="fill" />{label}
    </button>
    {open && <Dialog wide title="BiSoru AI" onClose={() => setOpen(false)}>
      <Tutor tasks={tasks} {...source} onUse={source.onUse && (text => { source.onUse?.(text); setOpen(false); })} />
    </Dialog>}
  </>;
}

function ReplyPanel({ reply, onUse }: { reply: TutorReply; onUse?: (text: string) => void }) {
  return <section className="grid min-w-0 gap-3 rounded-2xl border border-link/15 bg-surface p-4 sm:p-5">
    <div className="flex items-center justify-between gap-1">
      <h3 className="inline-flex items-center gap-2 font-semibold text-link"><Sparkle weight="fill" size={19} />BiSoru AI</h3>
      {!reply.cards && !reply.exercises && <div className="flex items-center gap-1">
        {onUse && <Button small variant="secondary" onClick={() => onUse(reply.text)}>Taslağa aktar</Button>}
        <IconButton label="Yanıtı kopyala" onClick={() => navigator.clipboard?.writeText(reply.text).then(() => toast('Yanıt kopyalandı')).catch(() => toast('Kopyalanamadı', true)) ?? toast('Kopyalanamadı', true)}><Copy size={18} /></IconButton>
      </div>}
    </div>
    <div className="overflow-x-auto text-[0.98rem] leading-relaxed [overflow-wrap:anywhere]"><RichText text={reply.text.replace(/\*\*([^*\n]+)\*\*/g, '$1').replace(/^(\s*)[*-]\s+/gm, '$1• ').replace(/^#{1,4}\s+/gm, '')} /></div>
    {reply.exercises && <Practice items={reply.exercises} />}
    {reply.cards && <Deck items={reply.cards} />}
  </section>;
}

export function Tutor({ tasks, context = '', pdf, image, mistakeId, answer, onUse, hub = false }: Source & { hub?: boolean }) {
  const { me, loading } = useMe();
  const status = useApi<{ installed: boolean; cloud: boolean; model: string }>(me ? '/ai/status' : null, { revalidateOnFocus: true, refreshInterval: 60000 });
  const [visual,setVisual]=useState<FigureMode>('auto');
  const [task, setTask] = useState(tasks[0]), [level, setLevel] = useState('Orta');
  const [prompt, setPrompt] = useState(''), [follow, setFollow] = useState('');
  const [material, setMaterial] = useState<Material | null>(null);
  const [attached, setAttached] = useState(!!(pdf || image));
  const [pending, setPending] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [turns, setTurns] = useState<{ prompt: string; reply: TutorReply }[]>([]);
  const controller = useRef<AbortController | null>(null);
  const output = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const onReady = useCallback((m: Material | null) => { setMaterial(m); setTurns([]); }, []);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (!image || !attached) return;
    const ctl = new AbortController();
    setPending(true);
    fetch(image, { signal: ctl.signal }).then(r => r.blob()).then(photo).then(data => {
      if (!ctl.signal.aborted) setMaterial(data);
    }).catch(() => { if (!ctl.signal.aborted) setError('Görsel okunamadı. Metinle devam edebilirsin.'); })
      .finally(() => { if (!ctl.signal.aborted) setPending(false); });
    return () => ctl.abort();
  }, [image, attached]);
  const tool = tools[task];
  function reset() { setTurns([]); setError(''); setFollow(''); }
  async function upload(file?: File) {
    if (!file || busy || pending) return;
    setPending(true); reset(); setMaterial(null); setAttached(false);
    try { setMaterial(await photo(file)); }
    catch { setError('Görsel açılamadı. 12 MB’tan küçük bir PNG, JPEG veya WebP seç.'); }
    finally { setPending(false); }
  }
  const scroll = () => requestAnimationFrame(() => output.current?.scrollIntoView({ block: 'start' }));
  async function ask(again = false) {
    if (controller.current || !me) return;
    const ctl = new AbortController();
    controller.current = ctl;
    setBusy(true); setError('');
    const question = (again ? follow : prompt).trim();
    if (!again) setTurns([]);
    scroll();
    const history: TutorTurn[] = again ? turns.slice(-2).flatMap(turn => [
      { role: 'user' as const, text: turn.prompt.slice(0, 1800) },
      { role: 'assistant' as const, text: (turn.reply.cards || turn.reply.exercises ? JSON.stringify(turn.reply) : turn.reply.text).slice(0, 1800) },
    ]) : [];
    const details = [
      pdf ? 'Yalnız ' + pdf.number + '. soruya odaklan.' : '',
      answer && (task === 'solve' || task === 'diagnose') ? 'Cevap anahtarı ' + answer : '',
      material?.text, context,
    ].filter(Boolean).join('\n').slice(0, 6500);
    try {
      const reply = await api<TutorReply>('POST', '/ai/ask', {
        task: again ? 'chat' : task, visual,level, context: details, prompt: question,
        history, image: material?.image, mistakeId, cloud: status.data?.cloud ?? false,
      }, { signal: ctl.signal });
      if (ctl.signal.aborted) return;
      if (reply.exercises) reply.exercises = reply.exercises.map(checkEquation);
      setTurns(old => [...old, { prompt: question || AI_TASKS[task], reply }]);
      setFollow('');
    } catch (e) {
      if (!ctl.signal.aborted) setError(e instanceof Error ? e.message : 'Yanıt alınamadı.');
    } finally {
      controller.current = null;
      setBusy(false); scroll();
    }
  }
  const canSend = !!(prompt.trim() || material || context.trim()) &&
    (!attached || !!material) && (!pdf || !!material || !!prompt.trim() || !['solve', 'hint', 'diagnose'].includes(task)) && !pending && status.data?.installed !== false;
  if (loading) return <div role="status" aria-label="Yükleniyor" className={hub ? 'min-h-[30rem]' : undefined}><CircleNotch className="animate-spin" /></div>;
  if (!me && !hub) return <div className="grid justify-items-start gap-4">
    <p>Yapay zekâ ile çalışmak için giriş yap.</p>
    <LinkButton href={'/giris?devam=' + encodeURIComponent(location.pathname + location.search)}>Giriş yap</LinkButton>
  </div>;
  return <div className="grid min-w-0 gap-4">
    <fieldset disabled={busy} className="grid min-w-0 gap-4 disabled:opacity-70">
      <legend className="sr-only">Çalışma biçimi</legend>
      {tasks.length > 1 && <div className={hub ? 'grid grid-cols-2 gap-2.5 sm:grid-cols-3' : 'flex flex-wrap gap-2'}>
        {tasks.map(t => {
          const Glyph = tools[t]?.[0] ?? Sparkle;
          return <button type="button" key={t} aria-pressed={task === t} onClick={() => { reset(); setTask(t); }}
            className={cx('inline-flex items-center gap-2 border text-sm font-semibold transition-colors',
              hub ? 'min-h-14 rounded-2xl px-3 text-left sm:px-4' : 'min-h-9 rounded-full px-3',
              task === t ? 'border-link/35 bg-tint text-link' : 'border-line bg-surface text-muted hover:border-link/35 hover:text-link')}>
            {hub && <Glyph size={22} weight="duotone" className="shrink-0" />}{AI_TASKS[t]}
          </button>;
        })}
      </div>}
      {context && <details className="rounded-2xl bg-sunken px-4 py-3 text-sm text-muted">
        <summary className="font-semibold">{pdf ? 'Soru bilgileri' : 'Kullanılacak bilgiler'}</summary>
        <p className="mt-2 max-h-32 overflow-y-auto whitespace-pre-wrap [overflow-wrap:anywhere]">{context.slice(0, 6500)}</p>
      </details>}
      {attached && pdf && <PdfPreview source={pdf} onReady={onReady} />}
      {material && !(attached && pdf) && <img src={material.image} alt="Seçilen görsel" className="max-h-64 justify-self-center rounded-xl bg-white object-contain" />}
      {attached || material ? <button type="button" disabled={pending} className="inline-flex w-fit items-center gap-1 text-sm font-semibold text-link" onClick={() => { reset(); setAttached(false); setMaterial(null); }}><X />Görseli kaldır</button> :
        (pdf || image) && <button type="button" className="w-fit text-sm font-semibold text-link" onClick={() => { reset(); setAttached(true); }}>Görseli geri getir</button>}
      <div className="rounded-[1.3rem] border border-edge/45 bg-surface p-3 focus-within:border-link focus-within:ring-2 focus-within:ring-link/10">
        <textarea ref={field} aria-label="Asistana yaz" value={prompt} maxLength={3000} rows={hub ? 5 : 2}
          placeholder={attached || context ? 'Eklemek istediğin bir ayrıntı varsa yaz…' : tool?.[1] || 'Sorunu yaz…'}
          onChange={e => setPrompt(e.target.value)}
          onPaste={e => { if (e.clipboardData.files[0]) { e.preventDefault(); void upload(e.clipboardData.files[0]); } }}
          onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && canSend) void ask(); }}
          className="block w-full resize-y px-1 py-2 placeholder:text-muted/80 focus-visible:outline-none" />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <input ref={input} hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={e => { void upload(e.target.files?.[0]); e.target.value = ''; }} />
          <IconButton label="Görsel ekle" disabled={pending} onClick={() => input.current?.click()} className="bg-sunken text-muted"><ImageSquare size={22} weight="duotone" /></IconButton>
          {(task==='quiz'||task==='similar')&&<FigureSelect mode={visual} set={setVisual}/>}
          <select aria-label="Anlatım seviyesi" className="min-h-10 rounded-full bg-sunken pr-9 pl-3 text-sm font-semibold" value={level} onChange={e => setLevel(e.target.value)}>
            {['Temel', 'Orta', 'İleri'].map(v => <option key={v}>{v}</option>)}
          </select>
          {me ? <Button small disabled={!canSend} className="ml-auto min-h-10 max-[380px]:w-full" onClick={() => ask()}><PaperPlaneRight weight="fill" size={17} />{verbs[task] || 'Gönder'}</Button> :
            <LinkButton small className="ml-auto" href="/giris?devam=/asistan">Giriş yap</LinkButton>}
        </div>
      </div>
      {hub && tool && !prompt && !material && <button type="button" onClick={() => { setPrompt(tool[2]); field.current?.focus(); }} className="w-fit text-left text-sm text-muted hover:text-link">
        <span className="font-semibold text-link">Örnek</span> · {tool[2]}
      </button>}
    </fieldset>
    {status.data?.installed === false && <p role="alert" className="text-sm text-bad-ink">Seçilen model hazır değil. Yönetim panelinden model ayarlarını kontrol et.</p>}
    <p className="flex items-start gap-2 text-xs leading-relaxed text-muted">
      <LockKey size={16} className="shrink-0" />{status.data?.cloud ? 'Sorun, eklerin ve ilgili çalışma bilgilerin OpenAI’a gönderilir.' : 'İstek dosyanı yüklediğinde soru ve eklerin Google Colab’da işlenir.'} Kişisel bilgi ekleme. Yapay zekâ hata yapabilir, sonuçları kontrol et.
    </p>
    <div className="grid min-w-0 gap-4">
      {turns.map((turn, i) => <div key={i} ref={!busy && i === turns.length - 1 ? output : undefined} className="grid min-w-0 scroll-mt-24 gap-3">
        {i > 0 && <p className="max-w-[90%] justify-self-end rounded-2xl bg-tint px-4 py-2 text-sm font-medium [overflow-wrap:anywhere]">{turn.prompt}</p>}
        <ReplyPanel reply={turn.reply} onUse={i === 0 ? onUse : undefined} />
      </div>)}
      {busy && <div ref={output} role="status" className="flex scroll-mt-24 flex-wrap items-center gap-2 rounded-2xl bg-tint p-4 text-sm font-semibold text-link">
        <CircleNotch size={20} className="animate-spin" /><span>Yanıt hazırlanıyor…<span className="mt-1 block text-xs font-normal">{status.data?.cloud?'OpenAI yanıtı bekleniyor.':'Colab görev kartındaki adımları izle.'}</span></span>
        <Button className="ml-auto" small variant="ghost" onClick={() => controller.current?.abort()}><StopCircle />Durdur</Button>
      </div>}
      {error && <p role="alert" className="rounded-2xl bg-bad/10 p-4 text-sm text-bad-ink">{error}</p>}
      {!!turns.length && !busy && <form onSubmit={e => { e.preventDefault(); if (follow.trim()) void ask(true); }} className="flex min-w-0 items-center gap-2">
        <input aria-label="Takip sorusu" className="min-h-11 min-w-0 flex-1 rounded-full border border-edge/45 bg-surface px-4" placeholder="Bir adımı tekrar sor…" value={follow} maxLength={1500} onChange={e => setFollow(e.target.value)} />
        <IconButton type="submit" active label="Takip sorusunu gönder" disabled={!follow.trim()}><PaperPlaneRight size={20} /></IconButton>
      </form>}
    </div>
  </div>;
}
