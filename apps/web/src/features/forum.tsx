'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft, At, CaretDown, CaretUp, ChatCircleDots, CheckCircle, Image as ImageIcon,
  LinkSimple, NotePencil, PaperPlaneTilt, Sigma, X,
} from '@phosphor-icons/react';
import { FORUM_CATEGORIES } from '@bisoru/core';
import { api, ApiError, useApi, useMe } from '@/lib/api';
import { ago } from '@/lib/format';
import type { Author, CommentRow, ThreadDetail, ThreadRow } from '@/lib/types';
import { Button, Check, cx, Dialog, Field, IconButton, LinkButton, LoadError, Select, Skeleton, toast, toastError } from '@/ui';
import { RichText } from '@/ui/rich-text';
import { AiButton } from './tutor';
import { AuthorName, CategoryName, Follow, isCategory, refreshFeed } from './forum-shared';
import styles from './forum.module.css';

const By = ({ a, at, official = false }: { a: Author | null; at: string; official?: boolean }) =>
  <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
    <AuthorName author={a} official={official} detail />· <time suppressHydrationWarning dateTime={at}>{ago(at)}</time>
  </span>;
const Back = () => <Link href="/forum" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-link"><ArrowLeft />Foruma dön</Link>;

function Editor({ body, setBody, reply, focus, error }: {
  body: string; setBody: (s: string) => void; reply?: boolean; focus?: boolean; error?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  function insert(mention: boolean) {
    const el = ref.current!;
    const { selectionStart: start, selectionEnd: end } = el;
    const value = body.slice(start, end) || (mention ? 'kullanici_adi' : 'x^2');
    const next = body.slice(0, start) + (mention ? '@' + value : '$' + value + '$') + body.slice(end);
    if (next.length > 10000) return;
    setBody(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + 1, start + 1 + value.length);
    });
  }
  return <div className="grid gap-3">
    <div className="rounded-2xl border border-edge/50 bg-surface focus-within:ring-2 focus-within:ring-link">
      <div className="flex flex-wrap items-center gap-x-3 border-b border-line px-3 text-[0.8rem] font-semibold text-muted">
        <button type="button" className="inline-flex min-h-10 items-center gap-1 hover:text-link" onClick={() => insert(false)}><Sigma size={17} />Formül</button>
        <button type="button" className="inline-flex min-h-10 items-center gap-1 hover:text-link" onClick={() => insert(true)}><At size={17} />Etiketle</button>
        <span className="ml-auto text-xs font-normal tabular-nums">{body.length} / 10.000</span>
      </div>
      <textarea ref={ref} aria-label={reply ? 'Yanıtın' : 'Metin'} autoFocus={focus} rows={reply ? 3 : 7} value={body} onChange={e => setBody(e.target.value)}
        placeholder={reply ? 'Çözümünü veya fikrini paylaş…' : 'Neyi denedin? Hangi adımda takıldın?'}
        maxLength={10000} minLength={2} required className="block w-full resize-y px-4 py-3 focus-visible:outline-none" />
    </div>
    {error && <p role="alert" className="text-sm text-bad-ink">{error}</p>}
    {(/[$@]/.test(body) || (!reply && body.trim())) && <section className="min-w-0 overflow-x-auto rounded-2xl bg-sunken p-4">
      <h3 className="mb-2 text-sm font-semibold text-muted">Önizleme</h3>
      <RichText text={body} />
    </section>}
  </div>;
}

export function NewThread({ category }: { category?: string }) {
  const { me, loading, error } = useMe();
  const initial = isCategory(category) ? category : 'soru-cozum';
  const next = encodeURIComponent('/forum/yeni?kategori=' + initial);
  if (loading) return <Skeleton />;
  if (error) return <LoadError error={error} retry={() => location.reload()} />;
  return <div className="mx-auto max-w-3xl">
    <Back />
    {me ? <Compose key={me.id + initial} initial={initial} userId={me.id} /> :
      <div className={cx(styles.panel, 'grid justify-items-start gap-5 p-6 sm:p-10')}>
        <NotePencil size={48} weight="duotone" className="text-link" />
        <h1>Konu aç</h1>
        <p className="text-muted">Sorunu paylaşmak ve gelen yanıtları takip etmek için giriş yap.</p>
        <div className="flex flex-wrap gap-2">
          <LinkButton href={`/giris?devam=${next}`}>Giriş Yap</LinkButton>
          <LinkButton href={`/kayit?devam=${next}`} variant="secondary">Kayıt Ol</LinkButton>
        </div>
      </div>}
  </div>;
}

function Compose({ initial, userId }: { initial: string; userId: string }) {
  const router = useRouter();
  const [category, setCategory] = useState(initial), [title, setTitle] = useState(''), [body, setBody] = useState('');
  const [file, setFile] = useState<File | null>(null), [rights, setRights] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState<ApiError | null>(null);
  const [ready, setReady] = useState(false);
  const draft = `bisoru:forum:${userId}:${initial}`;
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(draft) || 'null');
      if (isCategory(saved?.category) && typeof saved.title === 'string' && typeof saved.body === 'string') {
        setCategory(saved.category); setTitle(saved.title); setBody(saved.body);
      }
    } catch { /* Tarayıcı depolamayı kapatmış olabilir. */ }
    setReady(true);
  }, [draft]);
  useEffect(() => {
    if (!ready || busy) return;
    try {
      if (!title && !body) sessionStorage.removeItem(draft);
      else sessionStorage.setItem(draft, JSON.stringify({ title, body, category }));
    } catch { /* Yazmaya devam edilebilir. */ }
  }, [draft, ready, busy, title, body, category]);
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  function attach(image: File | null) {
    setRights(false); setError(null); setFile(null);
    if (image && (image.size > 5 * 1024 * 1024 || !['image/png', 'image/jpeg', 'image/webp'].includes(image.type))) {
      setError(new ApiError('En fazla 5 MB boyutunda PNG, JPEG veya WebP seç.', 400)); return;
    }
    setFile(image);
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(null);
    const f = new FormData();
    for (const [k, v] of Object.entries({ category, title, body, rights: String(rights) })) f.set(k, v);
    if (file) f.set('file', file);
    try {
      const { id } = await api<{ id: string }>('POST', '/forum/threads', f);
      try { sessionStorage.removeItem(draft); } catch { /* Depolama kapalı. */ }
      void refreshFeed();
      router.replace(`/forum/${id}`);
    } catch (x) { setError(x as ApiError); setBusy(false); }
  }
  return <form onSubmit={submit} className={cx(styles.panel, 'grid gap-5 p-5 sm:p-8')}>
    <h1 className="text-3xl font-semibold">Konu aç</h1>
    <Field label="Kategori">{p => <Select {...p} value={category} onChange={e => setCategory(e.target.value)} options={FORUM_CATEGORIES} />}</Field>
    <Field label="Başlık" error={error?.field === 'title' && error.message}>{p =>
      <input {...p} name="title" autoComplete="off" value={title} onChange={e => setTitle(e.target.value)} maxLength={160} minLength={5} required placeholder="Sorunu tek cümleyle özetle" />}
    </Field>
    <Editor body={body} setBody={setBody} error={error?.field === 'body' ? error.message : undefined} />
    {body.trim() && body.length <= 6500 && <AiButton label="AI ile yazımı düzenle" tasks={['draft']} context={body} onUse={setBody} />}
    <label className="flex cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-dashed border-edge/60 p-4 text-sm focus-within:ring-2 focus-within:ring-link hover:bg-sunken">
      <ImageIcon size={23} weight="duotone" className="text-link" />
      <span className="font-semibold">{file ? 'Görseli değiştir' : 'Görsel ekle'}</span>
      <span className="text-xs text-muted">PNG, JPEG veya WebP · En fazla 5 MB</span>
      <input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" onChange={e => { attach(e.target.files?.[0] ?? null); e.target.value = ''; }} />
    </label>
    {url && <>
      <div className="flex items-start justify-between gap-2">
        <img src={url} alt="Seçilen görsel" className="max-h-64 min-w-0 rounded-xl border border-line object-contain" />
        <IconButton label="Görseli kaldır" onClick={() => attach(null)}><X size={20} /></IconButton>
      </div>
      <Check checked={rights} onChange={e => setRights(e.target.checked)}>Bu görseli paylaşmaya hakkım var.</Check>
    </>}
    {error && !['title', 'body'].includes(error.field ?? '') && <p role="alert" className="text-bad-ink">{error.message}</p>}
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-xs text-muted">Metin taslağın bu sekme kapanana kadar saklanır.</span>
      <Button type="submit" busy={busy} disabled={!!file && !rights}><PaperPlaneTilt size={18} />Konuyu yayımla</Button>
    </div>
  </form>;
}

function Votes({ type, id, score, my, own }: { type: 'thread' | 'comment'; id: string; score: number; my: number; own: boolean }) {
  const { me } = useMe();
  const [s, setS] = useState({ score, my });
  useEffect(() => setS({ score, my }), [score, my]);
  const [pending, setPending] = useState(false);
  const vote = (v: 1 | -1) => {
    if (!me) { toast('Oy vermek için giriş yap', true); return; }
    setPending(true);
    const value = s.my === v ? 0 : v, old = s;
    setS({ score: s.score + value - s.my, my: value });
    api<{ score: number }>('POST', '/forum/vote', { type, id, value }).then((r) => setS({ score: r.score, my: value })).then(() => refreshFeed()).catch((e) => { setS(old); toastError(e); }).finally(() => setPending(false));
  };
  return <div className="inline-flex items-center rounded-full bg-sunken text-sm"><IconButton label="Yararlı" disabled={own || pending} aria-pressed={s.my === 1} onClick={() => vote(1)} className={s.my === 1 ? 'text-link' : ''}><CaretUp size={20} weight={s.my === 1 ? 'fill' : 'bold'} /></IconButton><span className="font-bold tabular-nums" aria-label={`${s.score} oy`}>{s.score}</span><IconButton label="Yararlı değil" disabled={own || pending} aria-pressed={s.my === -1} onClick={() => vote(-1)} className={s.my === -1 ? 'text-bad-ink' : ''}><CaretDown size={20} weight={s.my === -1 ? 'fill' : 'bold'} /></IconButton></div>;
}

function Related({ thread }: { thread: ThreadDetail }) {
  const { data } = useApi<{ items: ThreadRow[] }>(`/forum/threads?category=${thread.category}`);
  const { data: popular } = useApi<{ items: ThreadRow[] }>(data && data.items.length < 2 ? '/forum/threads?sort=top' : null);
  const similar = data?.items.filter(item => item.id !== thread.id) ?? [];
  const topics = (similar.length ? similar : popular?.items.filter(item => item.id !== thread.id) ?? []).slice(0, 4);
  if (!topics.length) return null;
  return <aside className={cx(styles.panel, 'min-w-0 px-5 py-6')}>
    <h2 className="mb-2 text-lg font-semibold">{similar.length ? 'Aynı kategoride' : 'Diğer konular'}</h2>
    <ul className="divide-y divide-line">
      {topics.map(item => <li key={item.id}><Link href={`/forum/${item.id}`} className="grid justify-items-start gap-2 py-4 text-sm font-semibold [overflow-wrap:anywhere] hover:text-link">
        <CategoryName category={item.category} tag />{item.title}
      </Link></li>)}
    </ul>
    <LinkButton className="mt-2 w-full" href={`/forum/yeni?kategori=${thread.category}`} variant="secondary" small><NotePencil size={18} />Konu aç</LinkButton>
  </aside>;
}

function CopyLink() {
  return <Button variant="ghost" small onClick={async () => {
    try {
      await navigator.clipboard.writeText(location.origin + location.pathname);
      toast('Konu bağlantısı kopyalandı');
    } catch { toast('Bağlantı kopyalanamadı. Adres çubuğundan kopyalayabilirsin.', true); }
  }}><LinkSimple size={18} />Paylaş</Button>;
}

export function Thread({ id }: { id: string }) {
  const { data: t, error, mutate } = useApi<ThreadDetail>(`/forum/threads/${id}`, { refreshInterval: 30_000 });
  const { me } = useMe();
  const router = useRouter();
  const [order, setOrder] = useState('score');
  const [report, setReport] = useState<{ type: 'thread' | 'comment'; id: string } | null>(null);
  const [remove, setRemove] = useState<{ type: 'threads' | 'comments'; id: string } | null>(null);
  const loaded = !!t;
  useEffect(() => { if (loaded && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'center' }); }, [loaded]);
  if (error && !t) return <LoadError error={error} retry={() => mutate()} />;
  if (!t) return <Skeleton />;
  const live = t.comments.filter(c => !c.removed).length;
  const roots = t.comments.filter(c => !c.parentId).sort((a, b) =>
    Number(b.id === t.acceptedCommentId) - Number(a.id === t.acceptedCommentId) ||
    (order === 'score' ? b.score - a.score : (order === 'new' ? -1 : 1) * a.createdAt.localeCompare(b.createdAt)));
  const refresh = () => { void mutate(); void refreshFeed(); };
  const actions = (type: 'thread' | 'comment', target: string, mine: boolean): ReactNode => <>
    {me && !mine && <Button small variant="ghost" onClick={() => setReport({ type, id: target })}>Şikâyet et</Button>}
    {(mine || t.canModerate) && <Button small variant="ghost" onClick={() => setRemove({ type: type === 'thread' ? 'threads' : 'comments', id: target })}>Sil</Button>}
  </>;
  return <div className={styles.forum}>
    <Back />
    <div className={cx(styles.columns, styles.detail)}>
      <div className="grid min-w-0 gap-7">
        <article className={cx(styles.panel, 'grid gap-5 p-5 sm:p-8')}>
          <div className="flex flex-wrap items-center gap-3">
            <Link href={`/forum?category=${t.category}`}><CategoryName category={t.category} tag /></Link>
            {t.acceptedCommentId && <a href={'#' + t.acceptedCommentId} className="inline-flex items-center gap-1 text-sm font-semibold text-ok-ink hover:underline"><CheckCircle size={18} weight="fill" />Çözüme git</a>}
          </div>
          <h1 className="text-2xl leading-tight font-[650] [overflow-wrap:anywhere] sm:text-[2rem]">{t.title}</h1>
          <By a={t.author} at={t.createdAt} official={t.official} />
          <div className="overflow-x-auto leading-relaxed sm:text-[1.06rem]"><RichText text={t.body} /></div>
          {t.image && <a href={t.image} target="_blank" rel="noreferrer"><img src={t.image} alt="Konuya eklenen görsel" className="max-h-[32rem] rounded-2xl bg-white ring-1 ring-line" /></a>}
          {t.source && <Link href={`/coz/${t.source.id}${t.source.page ? `?sayfa=${t.source.page}` : ''}`} className="w-fit rounded-2xl bg-tint px-4 py-2 text-sm font-semibold text-link hover:underline">PDF’te aç · {t.source.title}{t.source.questionNumber && `, soru ${t.source.questionNumber}`}</Link>}
          <div className="flex flex-wrap items-center gap-y-2 border-t border-line pt-4">
            <Votes type="thread" id={t.id} score={t.score} my={t.myVote} own={t.mine} />
            <Follow id={t.id} following={t.following} /><CopyLink />
            <AiButton label="AI ile incele" tasks={['summary', 'solve', 'hint', 'explain', 'similar']} image={t.image ?? undefined}
              context={[t.title, t.body, ...t.comments.filter(c => !c.removed).slice(0, 10).map(c => 'Yanıt · ' + c.body.slice(0, 650))].join('\n')} />
            <div className="ml-auto flex">{actions('thread', t.id, t.mine)}</div>
          </div>
        </article>
        <section className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="inline-flex items-center gap-2 font-semibold"><ChatCircleDots weight="duotone" size={24} className="text-link" />{live} yanıt</h2>
            {roots.length > 1 && <select aria-label="Yanıt sıralaması" className="min-h-10 rounded-xl border border-line bg-surface pr-10 pl-3 text-sm" value={order} onChange={e => setOrder(e.target.value)}>
              <option value="score">En çok oy alan</option><option value="new">En yeni</option><option value="old">En eski</option>
            </select>}
          </div>
          {me ? <Reply threadId={id} onDone={refresh} /> :
            <div className={cx(styles.panel, 'flex flex-wrap items-center justify-between gap-3 p-5 text-sm')}>
              <p>{live ? 'Sen de çözümünü paylaş.' : 'İlk yanıtı sen yaz.'}</p>
              <LinkButton small href={`/giris?devam=/forum/${id}`}>Giriş yap ve yanıtla</LinkButton>
            </div>}
          <ul className="grid gap-4">{roots.map(c => <Node key={c.id} c={c} all={t.comments} t={t} depth={0} refresh={refresh} actions={actions} />)}</ul>
        </section>
      </div>
      <Related thread={t} />
    </div>
    {report && <ReportDialog {...report} onClose={() => setReport(null)} />}
    {remove && <Dialog title={remove.type === 'threads' ? 'Konuyu sil' : 'Yanıtı sil'} onClose={() => setRemove(null)}>
      <p>{remove.type === 'threads' ? 'Konu ve altındaki yanıtlar artık görünmez.' : 'Yanıtın metni artık görünmez.'}</p>
      <div className="mt-5 flex gap-2">
        <Button variant="danger" onClick={() => api('DELETE', `/forum/${remove.type}/${remove.id}`).then(() => {
          setRemove(null);
          if (remove.type === 'threads') { void refreshFeed(); router.replace('/forum'); } else refresh();
        }).catch(toastError)}>Sil</Button>
        <Button variant="ghost" onClick={() => setRemove(null)}>Vazgeç</Button>
      </div>
    </Dialog>}
  </div>;
}
function Node({ c, all, t, depth, refresh, actions }: { c: CommentRow; all: CommentRow[]; t: ThreadDetail; depth: number; refresh: () => void; actions: (type: 'comment', id: string, mine: boolean) => ReactNode }) {
  const { me } = useMe();
  const [open, setOpen] = useState(false);
  const kids = all.filter((x) => x.parentId === c.id), best = t.acceptedCommentId === c.id;
  if (c.removed && !kids.length) return null;
  return (
    <li id={c.id} className={cx('scroll-mt-24', !depth && styles.panel, !depth && 'p-4 sm:p-6', best && 'rounded-2xl p-4 ring-2 ring-ok/50')}>
      {c.removed ? <p className="text-muted italic">Bu yanıt kaldırıldı.</p> : <div className="grid min-w-0 gap-3">{best && <p className="inline-flex items-center gap-1 text-sm font-semibold text-ok-ink"><CheckCircle size={18} weight="fill" />En iyi cevap</p>}<By a={c.author} at={c.createdAt} /><div className="overflow-x-auto"><RichText text={c.body} /></div>
        <div className="flex flex-wrap items-center gap-y-2"><Votes type="comment" id={c.id} score={c.score} my={c.myVote} own={c.mine} />{me && <Button small variant="ghost" onClick={() => setOpen(!open)}>Yanıtla</Button>}{t.mine && <Button small variant="ghost" onClick={() => api('POST', `/forum/threads/${t.id}/accept`, { commentId: best ? null : c.id }).then(refresh).catch(toastError)}>{best ? 'Seçimi kaldır' : 'En iyi cevap seç'}</Button>}{actions('comment', c.id, c.mine)}</div>
        {open && <Reply threadId={t.id} parentId={c.id} onDone={() => { setOpen(false); refresh(); }} />}</div>}
      {kids.length > 0 && <ul className={cx('mt-5 grid gap-5', depth < 3 && 'border-l-2 border-line pl-2 sm:pl-7')}>{kids.map((k) => <Node key={k.id} c={k} all={all} t={t} depth={depth + 1} refresh={refresh} actions={actions} />)}</ul>}
    </li>
  );
}
function Reply({ threadId, parentId = null, onDone }: { threadId: string; parentId?: string | null; onDone: () => void }) {
  const [body, setBody] = useState(''), [busy, setBusy] = useState(false);
  return <form className="grid gap-3" onSubmit={async e => {
    e.preventDefault();
    setBusy(true);
    try {
      await api('POST', `/forum/threads/${threadId}/comments`, { body, parentId });
      setBody(''); onDone(); toast('Yanıtın yayımlandı');
    } catch (err) { toastError(err); } finally { setBusy(false); }
  }}>
    <Editor body={body} setBody={setBody} reply focus={!!parentId} />
    {body.trim() && body.length <= 6500 && <AiButton label="AI ile yazımı düzenle" tasks={['draft']} context={body} onUse={setBody} />}
    <Button type="submit" small busy={busy} disabled={body.trim().length < 2} className="justify-self-end"><PaperPlaneTilt size={16} />Yanıtla</Button>
  </form>;
}
function ReportDialog({ type, id, onClose }: { type: string; id: string; onClose: () => void }) {
  const [reason, setReason] = useState(''), [error, setError] = useState('');
  return <Dialog title="Şikâyet et" onClose={onClose}><form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); api('POST', '/forum/report', { type, id, reason }).then(() => { toast('Şikâyetin moderatörlere iletildi'); onClose(); }).catch((x) => setError(x.message)); }}><Field label="Neden" error={error}>{(p) => <textarea {...p} rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} className={`${p.className} py-2`} placeholder="Örnek: telifli kitap sayfası paylaşılmış" />}</Field><Button type="submit">Gönder</Button></form></Dialog>;
}
