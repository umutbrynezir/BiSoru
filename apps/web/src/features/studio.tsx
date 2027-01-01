'use client';
import Link from 'next/link';
import { useEffect, useState, useRef } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  CheckCircle,
  FilePdf,
  ArrowsClockwise,
  Plus,
  Sparkle,
  Trash,
  SpinnerGap,
  ArrowDown,
  ArrowUp,
} from '@phosphor-icons/react';
import { FigureSettings, FigureEditor, SceneChoices, TopicChoices } from './question-figure';
import {
  EXAMS,
  studioSubjects as suggested,
  illustratedTask,
  quantitativeTheme,
  scenes,
  triangleTask,
  hasTriangle,
  type Scene,
  hasRole,
  DIFFICULTIES,
  SUBJECTS,
  topics,
  isLesson,
  chooseFigure,
  type Figure,
  type FigureMode,
} from '@bisoru/core';
import { api, demoMode, mutate, useApi, useMe } from '@/lib/api';
import { Button, Check, cx, Field, IconButton, LinkButton, Select, Skeleton, toast } from '@/ui';
import { Private } from './shell';

type Question = {
  sources?: { url: string; title: string; checked: string }[];
  edited?: boolean;
  figure?: Figure;
  question: string;
  choices: string[];
  answer: string;
  explanation: string;
};
type Evidence = {
  program: null | { page: number; url: string; matches: number; excerpt: string; pages: number };
  years: number[];
  total: number;
  matched: number;
  checked: string | null;
  patterns: [string, number][];
  books: { type: string; year: number; page: number; count: number; pages: number; url: string }[];
};

const blank = (): Question => ({ question: '', choices: ['', '', '', '', ''], answer: 'A', explanation: '' });
const letters = 'ABCDE';
const card = 'rounded-3xl border border-line bg-surface p-5 sm:p-6';
const control = 'w-full rounded-xl border border-edge/50 bg-surface p-3 text-sm focus:outline-link';
const start = {
  exam: 'TYT',
  subject: 'Matematik',
  topic: 'Denklemler',
  year: 2027,
  from: 1999,
  legacy: true,
  difficulty: 'ORTA',
  style: 'Karışık',
};
export const Studio = () => (
  <Private reason="Testini kütüphanene kaydetmek için giriş yap.">
    <Builder />
  </Private>
);

function Builder() {
  const [f, set] = useState(start);
  const [layout, setLayout] = useState(-1);
  const [scene, setScene] = useState<Scene>();
  const [visual, setVisual] = useState<FigureMode>('auto');
  const [notes, note] = useState('');
  const [count, amount] = useState(3);
  const [title, name] = useState('');
  const [items, update] = useState<Question[]>([]);
  const [busy, wait] = useState('');
  const [error, fail] = useState('');
  const [saved, done] = useState('');
  const [report, show] = useState<Evidence>();
  const [researchError, warn] = useState('');
  const [revision, refresh] = useState(0);
  const controller = useRef<AbortController | null>(null);
  const { me } = useMe();
  const draftKey = 'bisoru:studio:' + me!.id;
  const [draftReady, markReady] = useState('');
  useEffect(() => {
    try {
      const draft = JSON.parse(sessionStorage.getItem(draftKey) ?? 'null');
      if (draft && suggested[draft.f.subject] && Array.isArray(draft.items) && draft.items.length <= 30) {
        set(draft.f);
        setVisual(draft.visual ?? 'auto');
        if (Number.isInteger(draft.layout) && draft.layout >= -1 && draft.layout < 6) setLayout(draft.layout);
        if (scenes.includes(draft.scene)) setScene(draft.scene);
        note(draft.notes);
        name(draft.title);
        update(draft.items);
      }
    } catch {
      /* Tarayıcıda depolama kapalı olabilir. */
    }
    markReady(draftKey);
  }, [draftKey]);
  useEffect(() => {
    if (draftReady !== draftKey) return;
    try {
      if (saved || !items.length) sessionStorage.removeItem(draftKey);
      else sessionStorage.setItem(draftKey, JSON.stringify({ f, items, title, notes, visual, layout, scene }));
    } catch {
      /* Tarayıcıda depolama kapalı olabilir. */
    }
  }, [draftReady, draftKey, saved, f, items, title, notes, visual, layout, scene]);
  const status = useApi<{ installed: boolean; cloud: boolean; model: string }>('/ai/status', { revalidateOnFocus: true });
  const ready = !!status.data?.installed;
  const heading = title.trim() || f.exam + ' ' + f.subject + ' · ' + f.topic;
  useEffect(() => {
    show(undefined);
    warn('');
    if (f.topic.trim().length < 2) return;
    const stop = new AbortController();
    const timer = setTimeout(() => {
      api<Evidence>('POST', '/studio/research', f, { signal: stop.signal })
        .then((d) => {
          if (!stop.signal.aborted) show(d);
        })
        .catch((e) => {
          if (!stop.signal.aborted) warn(e.message);
        });
    }, 350);
    return () => {
      clearTimeout(timer);
      stop.abort();
    };
  }, [f, revision]);
  useEffect(() => () => controller.current?.abort(), []);
  const subjectList = SUBJECTS.filter(
    (s) =>
      s !== 'Karma' &&
      (f.exam === 'YDT' ? s === 'Yabancı Dil' : s !== 'Yabancı Dil' && s !== (f.exam === 'TYT' ? 'Edebiyat' : 'Türkçe')),
  );
  const patch = (i: number, q: Partial<Question>) =>
    update((old) =>
      old.map((item, j) => (j === i ? { ...item, ...q, edited: !!item.sources || item.edited, sources: undefined } : item)),
    );
  function reorder(i: number, j: number) {
    const copy = items.slice();
    [copy[i], copy[j]] = [copy[j], copy[i]];
    update(copy);
  }
  const topicHint = (f.subject === 'Matematik' || f.subject === 'Geometri') && hasTriangle(notes) ? f.topic + ' ' + notes : f.topic;
  const autoKind = chooseFigure('auto', topicHint, f.subject);
  function replaceGeometry(index: number, selected: Scene) {
    const others = items.filter((_, i) => i !== index).map((q) => JSON.stringify(q.figure));
    for (let j = 0; j < 30; j++) {
      const q = triangleTask(selected, 1 + (j % 5), 2 + ((Math.floor(j / 5) + index) % 6), Math.floor(Math.random() * 5));
      if (!others.includes(JSON.stringify(q.figure))) {
        patch(index, { ...q, sources: undefined });
        return;
      }
    }
  }
  async function generate(index?: number) {
    if (controller.current || !ready) return;
    const stop = new AbortController();
    controller.current = stop;
    const current = items.slice();
    fail('');
    done('');
    const target = index === undefined ? Math.min(30, current.length + count) : current.length;
    try {
      do {
        const mode = (visual === 'auto' || visual === 'visual' || visual === 'table') && autoKind === 'triangle' ? 'triangle' : visual;
        const size = index !== undefined ? 1 : Math.min(3, target - current.length);
        wait(index !== undefined ? index + 1 + '. soru yenileniyor' : current.length + 1 + ' / ' + target + ' · Sorular hazırlanıyor');
        const r = await api<{ items: Question[] }>(
          'POST',
          '/studio/generate',
          {
            ...f,
            visual: mode,
            layout: mode === 'auto' || mode === 'visual' ? layout : undefined,
            scene: mode === 'triangle' ? scene : undefined,
            previousFigures: current.flatMap((q) => (q.figure ? [q.figure] : [])),
            count: size,
            notes,
            cloud: !!status.data?.cloud,
            previous: current.map((q) =>
              (q.figure?.kind === 'illustration' && q.figure.copy
                ? q.figure.copy + (/^(Görseldeki sorunun|Choose the correct answer to)/.test(q.question) ? '' : ' ' + q.question)
                : q.question
              ).slice(0, 150),
            ),
          },
          { signal: stop.signal },
        );
        if (stop.signal.aborted) break;
        if (index !== undefined) current[index] = r.items[0];
        else current.push(...r.items);
        update(current.slice());
      } while (current.length < target);
    } catch (e) {
      if (!stop.signal.aborted) fail((e as Error).message);
    } finally {
      controller.current = null;
      wait('');
    }
  }
  async function save() {
    const invalid = items.findIndex(
      (q) =>
        q.question.trim().length < 6 ||
        q.explanation.trim().length < 3 ||
        q.choices.some((c) => !c.trim()) ||
        new Set(q.choices.map((c) => c.toLocaleLowerCase('tr').trim())).size !== 5,
    );
    if (invalid >= 0) {
      fail(invalid + 1 + '. sorunun metnini, beş farklı seçeneğini ve açıklamasını kontrol et.');
      return;
    }
    wait('PDF hazırlanıyor');
    fail('');
    try {
      const r = await api<{ id: string }>('POST', '/studio/save', { ...f, title: heading, items });
      done(r.id);
      void mutate((k) => typeof k === 'string' && k.startsWith('/resources'));
      toast('Test kütüphanene eklendi');
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait('');
    }
  }
  function clear() {
    if (!saved && items.length && !confirm('Kaydedilmemiş sorular silinsin mi?')) return;
    update([]);
    done('');
    fail('');
    name('');
  }
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/kutuphane" className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-link">
            <ArrowLeft />
            Kütüphane
          </Link>
          <h1>Soru Atölyesi</h1>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-2 text-sm">
          <span className="flex min-w-0 items-center gap-2 font-semibold">
            <Sparkle weight="fill" className="shrink-0 text-link" />
            <span className="break-all">{status.data?.model ?? 'BiSoru AI'}</span>
          </span>
          {(demoMode || hasRole(me?.role, 'ADMIN')) && (
            <Link
              href="/yonetim/api#model"
              target="_blank"
              rel="noopener"
              className="flex items-center gap-1 font-semibold text-link hover:underline"
            >
              Modeli değiştir <ArrowUpRight aria-hidden />
            </Link>
          )}
        </div>
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
        <section className={card}>
          <h2 className="mb-5">Test ayarları</h2>
          <fieldset disabled={!!busy || !!saved} className="grid min-w-0 gap-4">
            <div className="flex rounded-2xl bg-sunken p-1">
              {EXAMS.map((exam) => (
                <button
                  key={exam}
                  type="button"
                  aria-pressed={exam === f.exam}
                  onClick={() => {
                    const subject = exam === 'YDT' ? 'Yabancı Dil' : 'Matematik';
                    setVisual('auto');
                    setLayout(-1);
                    setScene(undefined);
                    set({ ...f, exam, subject, topic: suggested[subject][0] });
                  }}
                  className={cx(
                    'flex-1 rounded-xl py-2.5 font-semibold',
                    f.exam === exam ? 'bg-surface text-link shadow-sm' : 'text-muted',
                  )}
                >
                  {exam}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Ders">
                {(p) => (
                  <Select
                    {...p}
                    value={f.subject}
                    options={subjectList}
                    onChange={(e) => {
                      setVisual('auto');
                      setLayout(-1);
                      setScene(undefined);
                      set({ ...f, subject: e.target.value, topic: suggested[e.target.value][0] });
                    }}
                  />
                )}
              </Field>
              <Field label="Müfredat yılı">
                {(p) => (
                  <Select
                    {...p}
                    value={String(f.year)}
                    options={['2027', '2026', '2025', '2024', '2023', '2022']}
                    onChange={(e) => set({ ...f, year: +e.target.value, from: Math.min(+e.target.value, f.from) })}
                  />
                )}
              </Field>
            </div>
            <Field label={f.exam === 'YDT' ? 'İngilizce konusu' : 'Konu veya kazanım'}>
              {(p) => (
                <input
                  {...p}
                  maxLength={80}
                  placeholder="Örn. Birinci dereceden denklemler"
                  value={f.topic}
                  onChange={(e) => {
                    set({ ...f, topic: e.target.value });
                    if (visual !== 'text' && visual !== 'visual') setVisual('auto');
                    setLayout(-1);
                    setScene(undefined);
                  }}
                />
              )}
            </Field>
            <div className="-mt-1 flex flex-wrap gap-1.5">
              {suggested[f.subject].map((t) => (
                <button
                  key={t}
                  className={cx(
                    'rounded-full px-3 py-1.5 text-xs font-semibold',
                    t === f.topic ? 'bg-tint text-link' : 'bg-sunken text-muted',
                  )}
                  onClick={() => {
                    if (visual !== 'text' && visual !== 'visual') setVisual('auto');
                    setLayout(-1);
                    setScene(undefined);
                    set({ ...f, topic: t });
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Zorluk">
                {(p) => (
                  <Select
                    {...p}
                    value={f.difficulty}
                    options={DIFFICULTIES}
                    onChange={(e) => set({ ...f, difficulty: e.target.value })}
                  />
                )}
              </Field>
              <Field label="Soru tarzı">
                {(p) => (
                  <Select
                    {...p}
                    value={f.style}
                    options={['Karışık', 'Bilgi', 'Yorum', 'Yeni nesil', 'İşlem', 'Paragraf']}
                    onChange={(e) => set({ ...f, style: e.target.value })}
                  />
                )}
              </Field>
            </div>
            <FigureSettings
              layout={layout}
              onLayout={setLayout}
              mode={visual === 'table' && autoKind === 'triangle' ? 'auto' : visual}
              scene={scene}
              onScene={setScene}
              set={(mode) => {
                setVisual(mode);
                setLayout(-1);
                setScene(undefined);
                if (mode === 'triangle' && autoKind !== 'triangle') set({ ...f, topic: 'Dik üçgen problemleri' });
                if (isLesson(mode) && chooseFigure('auto', f.topic, f.subject) !== mode) set({ ...f, topic: topics[mode] });
              }}
              subject={f.subject}
              topic={topicHint}
              english={f.exam === 'YDT'}
            />
            <div>
              <p className="mb-2 text-sm font-semibold">Eklenecek soru sayısı</p>
              <div className="flex gap-1.5">
                {[1, 3, 5, 6, 10, 20, 30].map((n) => (
                  <button
                    key={n}
                    onClick={() => amount(n)}
                    aria-pressed={n === count}
                    className={cx(
                      'min-h-10 flex-1 rounded-xl border text-sm font-semibold',
                      n === count ? 'border-primary bg-tint text-link' : 'border-line hover:bg-sunken',
                    )}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <details className="rounded-2xl bg-sunken p-4">
              <summary className="text-sm font-semibold">Araştırma aralığı ve ek tercihler</summary>
              <div className="mt-4 grid gap-3">
                <Field label="İlk sınav yılı">
                  {(p) => (
                    <Select
                      {...p}
                      value={String(f.from)}
                      options={Array.from({ length: Math.min(f.year, 2026) - 1998 }, (_, i) => String(1999 + i))}
                      onChange={(e) => set({ ...f, from: +e.target.value })}
                    />
                  )}
                </Field>
                <Check checked={f.legacy} onChange={(e) => set({ ...f, legacy: e.target.checked })}>
                  2018 öncesi ÖSS ve ilgili YGS veya LYS belgelerini de tara.
                </Check>
                <Field label="Üretim notu">
                  {(p) => (
                    <textarea
                      {...p}
                      maxLength={400}
                      rows={3}
                      placeholder="Örn. Günlük hayattan örnekler kullan."
                      value={notes}
                      onChange={(e) => note(e.target.value)}
                    />
                  )}
                </Field>
              </div>
            </details>
          </fieldset>
        </section>
        <div className="grid gap-4">
          <Sources
            data={report}
            error={researchError}
            retry={() => refresh(revision + 1)}
            year={f.year}
            valid={f.topic.trim().length >= 2}
          />
          <div className={card}>
            <p className="mb-4 text-sm text-muted">
              {status.data?.cloud
                ? 'Konu, ek tercihlerin, müfredat kesiti ve önceki soru başlangıçları OpenAI’a gönderilir. Geçersiz yanıtlar için ek istek yapılabilir.'
                : 'Qwen3.5-9B Google Colab’da çalışır. İstek ve yanıt dosyalarını ekrandaki adımlarla aktar.'}{' '}
              Bilgi sorularında MEB ve TDV kaynakları taranır. Üretim sırasında bu sayfayı açık tut.
            </p>
            {status.data?.installed === false && (
              <p className="mb-3 text-sm text-bad-ink">Model hazır değil. Soruları elle ekleyebilirsin.</p>
            )}
            {busy && (
              <div className="mb-3 grid gap-2">
                <p role="status" className="flex items-center gap-2 text-sm font-semibold">
                  <SpinnerGap className="animate-spin" />
                  {busy}
                </p>
                {controller.current && (
                  <Button small variant="secondary" onClick={() => controller.current?.abort()}>
                    Durdur ve taslağı koru
                  </Button>
                )}
              </div>
            )}
            {!saved && (
              <Button className="w-full" disabled={!ready || !!busy || !report || items.length >= 30} onClick={() => generate()}>
                <Sparkle size={20} weight="fill" />
                {items.length
                  ? 'AI ile ' + Math.min(count, 30 - items.length) + ' soru daha ekle'
                  : 'AI ile ' + count + ' soru oluştur'}
              </Button>
            )}
            {error && (
              <p role="alert" className="mt-3 text-sm text-bad-ink">
                {error}
              </p>
            )}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2>Test taslağı · {items.length} / 30</h2>
        <div className="flex gap-2">
          {!!items.length && (
            <Button variant="secondary" disabled={!!busy} onClick={clear}>
              Yeni test
            </Button>
          )}
          {!saved && (
            <Button variant="secondary" disabled={!!busy || items.length >= 30} onClick={() => update([...items, blank()])}>
              <Plus />
              Elle soru ekle
            </Button>
          )}
        </div>
      </div>
      {!items.length ? (
        <p className="rounded-3xl border-2 border-dashed border-edge/40 p-7 text-center text-muted">
          Oluşturulan soruları burada düzenleyebilir, sıralayabilir ve doğru şıkları kontrol edebilirsin.
        </p>
      ) : saved ? (
        <section className={card}>
          <h2 className="flex items-center gap-2">
            <CheckCircle className="text-ok-ink" />
            Test kütüphanende
          </h2>
          <p className="mt-2 text-muted">
            {heading} · {items.length} soru · Sadece sen görebilirsin.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <LinkButton href={'/coz/' + saved}>Testi çöz</LinkButton>
            <LinkButton variant="secondary" href={'/kaynak/' + saved}>
              Toplulukla paylaş
            </LinkButton>
            <a
              className="inline-flex items-center gap-2 px-3 font-semibold text-link"
              href={'/api/resources/' + saved + '/file'}
              download={heading + '.pdf'}
            >
              <FilePdf size={21} />
              PDF indir
            </a>
          </div>
        </section>
      ) : (
        <fieldset disabled={!!busy} className="grid min-w-0 gap-4">
          <Field label="PDF başlığı">
            {(p) => <input {...p} maxLength={100} value={title} onChange={(e) => name(e.target.value)} placeholder={heading} />}
          </Field>
          <p className="text-sm text-muted">
            AI hata yapabilir. Metinleri ve cevapları kontrol et. Açıklamalar ve cevap anahtarı testi bitirince görünür.
          </p>
          {items.map((q, i) => (
            <article className={card} key={i}>
              <div className="mb-4 flex flex-wrap items-center gap-1">
                <h3 className="mr-auto font-semibold">{i + 1}. soru</h3>
                <IconButton label="Yukarı taşı" disabled={!i} onClick={() => reorder(i, i - 1)}>
                  <ArrowUp />
                </IconButton>
                <IconButton label="Aşağı taşı" disabled={i === items.length - 1} onClick={() => reorder(i, i + 1)}>
                  <ArrowDown />
                </IconButton>
                <IconButton label="Soruyu sil" onClick={() => update(items.filter((_, j) => j !== i))}>
                  <Trash />
                </IconButton>
                <Button small variant="secondary" disabled={!ready || !report} onClick={() => generate(i)}>
                  <ArrowsClockwise />
                  Yeniden üret
                </Button>
              </div>
              <textarea
                aria-label={i + 1 + '. soru metni'}
                value={q.question}
                rows={3}
                maxLength={1100}
                className={control}
                placeholder="Soru metni"
                onChange={(e) => patch(i, { question: e.target.value })}
              />
              {q.sources?.length ? (
                <aside className="mt-3 grid gap-1.5 rounded-xl border border-line bg-sunken p-3 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-ok">
                    <CheckCircle size={16} weight="fill" />
                    Kaynakla karşılaştırıldı
                  </div>
                  {q.sources.map(
                    (s) =>
                      /^https:\/\/(ogmmateryal\.eba\.gov\.tr|islamansiklopedisi\.org\.tr)\//.test(s.url) && (
                        <a
                          className="flex flex-wrap items-center gap-1 text-link hover:underline"
                          key={s.url}
                          href={s.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {s.title} <ArrowUpRight />{' '}
                          <span className="text-muted">· {new Date(s.checked).toLocaleDateString('tr-TR')}</span>
                        </a>
                      ),
                  )}
                </aside>
              ) : q.edited ? (
                <p className="mt-2 text-xs text-muted">Soru düzenlendi. Önceki kaynak kontrolü geçerli değil.</p>
              ) : null}
              {(q.figure?.kind === 'triangle' ||
                (q.figure?.kind === 'table' && (hasTriangle(q.figure.title) || autoKind === 'triangle'))) && (
                <details
                  className="my-3 rounded-2xl border border-line bg-sunken/50 p-3"
                  open={q.figure.kind === 'table' || undefined}
                >
                  <summary className="cursor-pointer text-sm font-semibold text-link">
                    {q.figure.kind === 'table' ? 'Tabloyu dik üçgen sorusuyla değiştir' : 'Alternatif çizimler · 6 seçenek'}
                  </summary>
                  <p className="my-2 text-xs text-muted">Seçtiğin çizim bu sorunun metnini, şıklarını ve çözümünü yeniler.</p>
                  <SceneChoices
                    active={q.figure.kind === 'triangle' ? (q.figure.scene ?? 'classic') : undefined}
                    select={(s) => replaceGeometry(i, s)}
                  />
                </details>
              )}
              {q.figure?.kind === 'illustration' && (
                <details className="my-3 rounded-2xl border border-line bg-sunken/50 p-3">
                  <summary className="cursor-pointer text-sm font-semibold text-link">Alternatif görseller · 6 seçenek</summary>
                  <p className="my-2 text-xs text-muted">
                    {quantitativeTheme(q.figure.theme)
                      ? 'Görsel değişince soru, şıklar ve çözüm yeniden hesaplanır.'
                      : 'Düzeni değiştirdiğinde soru metni aynı kalır.'}
                  </p>
                  <TopicChoices
                    topic={q.figure.topic}
                    theme={q.figure.theme}
                    active={q.figure.variant}
                    copy={q.figure.copy}
                    seed={q.figure.seed}
                    select={(slot) => {
                      if (q.figure?.kind !== 'illustration') return;
                      const figure = { ...q.figure, variant: slot === -1 ? (q.figure.variant + 1) % 6 : slot };
                      if (figure.variant === q.figure.variant) return;
                      if (quantitativeTheme(figure.theme)) patch(i, illustratedTask(figure, Math.floor(Math.random() * 5)));
                      else update((old) => old.map((it, j) => (j === i ? { ...it, figure } : it)));
                    }}
                  />
                </details>
              )}
              <FigureEditor figure={q.figure} set={(figure) => patch(i, { figure })} />
              <div className="my-3 grid gap-2 md:grid-cols-2">
                {q.choices.map((c, j) => (
                  <label className="flex items-center gap-2" key={j}>
                    <span
                      className={cx(
                        'grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold',
                        q.answer === letters[j] ? 'bg-mint text-ok-ink' : 'bg-sunken',
                      )}
                    >
                      {letters[j]}
                    </span>
                    <input
                      className={control}
                      maxLength={220}
                      value={c}
                      onChange={(e) => patch(i, { choices: q.choices.map((v, n) => (n === j ? e.target.value : v)) })}
                    />
                  </label>
                ))}
                <Field label="Doğru seçenek">
                  {(p) => (
                    <Select
                      {...p}
                      options={letters.split('')}
                      value={q.answer}
                      onChange={(e) => patch(i, { answer: e.target.value })}
                    />
                  )}
                </Field>
              </div>
              <Field label="Açıklamalı çözüm">
                {(p) => (
                  <textarea
                    {...p}
                    rows={3}
                    value={q.explanation}
                    maxLength={1200}
                    className={p.className + ' py-3'}
                    onChange={(e) => patch(i, { explanation: e.target.value })}
                  />
                )}
              </Field>
            </article>
          ))}
          {error && <p className="text-sm text-bad-ink">{error}</p>}
          <Button disabled={!report || !!busy} onClick={save}>
            <FilePdf size={20} />
            PDF oluştur ve kütüphaneme ekle
          </Button>
        </fieldset>
      )}
    </div>
  );
}
function Sources({
  data,
  error,
  retry,
  year,
  valid,
}: {
  data?: Evidence;
  error: string;
  retry: () => void;
  year: number;
  valid: boolean;
}) {
  if (!valid) return <p className={card}>Araştırma için bir konu yaz.</p>;
  if (error)
    return (
      <section className={card}>
        <p className="mb-3">{error}</p>
        <Button onClick={retry}>Yeniden dene</Button>
      </section>
    );
  if (!data) return <Skeleton rows={5} />;
  const p = data.program;
  return (
    <section className="grid overflow-hidden rounded-3xl border border-line bg-surface">
      <div className="night !shadow-none p-6">
        <h2 className="flex items-center gap-2">
          <BookOpen size={25} weight="duotone" />
          Kaynak analizi
        </h2>
        <dl className="mt-6 grid grid-cols-3 gap-2">
          {[
            ['Yıl', data.years.length],
            ['ÖSYM belgesi', data.books.length],
            ['Eşleşen sayfa', data.matched],
          ].map(([label, n]) => (
            <div key={label}>
              <dd className="figure text-3xl">{n}</dd>
              <dt className="mt-1 text-xs text-blue-100">{label}</dt>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-xs text-blue-100">
          {data.total.toLocaleString('tr-TR')} metin sayfası tarandı. Eşleşmeler soru sayısını göstermez.
        </p>
      </div>
      <div className="grid gap-4 p-5 sm:p-6">
        <div>
          <p className="font-semibold">{year} MEB kazanımları</p>
          {p ? (
            <>
              <p className="my-2 text-sm text-muted">
                {p.excerpt ? '“' + p.excerpt + '…”' : 'Bu konuda metin eşleşmesi yok. Üretim yalnızca konu üzerinden ilerler.'}
              </p>
              <a
                className="inline-flex items-center gap-1 text-sm font-semibold text-link"
                href={p.url + '#page=' + p.page}
                target="_blank"
                rel="noreferrer"
              >
                Programı incele · s. {p.page}
                <ArrowUpRight />
              </a>
            </>
          ) : (
            <p className="mt-1 text-sm text-bad-ink">Program metni bulunamadı. Müfredat uyumu doğrulanmadı.</p>
          )}
        </div>
        {!!data.patterns.length && (
          <div className="border-t border-line pt-4">
            <p className="mb-2 text-sm font-semibold">Eşleşen sayfalardaki soru ipuçları</p>
            <div className="flex flex-wrap gap-2">
              {data.patterns.map(([label, n]) => (
                <span className="rounded-lg bg-sunken px-2 py-1 text-xs" key={label}>
                  {label} · {n}
                </span>
              ))}
            </div>
          </div>
        )}
        <details className="border-t border-line pt-4">
          <summary className="text-sm font-semibold">ÖSYM kaynakları ve kapsam</summary>
          <p className="my-3 text-xs text-muted">
            Konuya ait sözcük kökleri aranır. Yakın anlamlar ve görsel sorular atlanabilir. Tarama, erişilebilir resmî belgelerin yerel
            dizinini kullanır.{data.checked && ' Son dizinleme ' + new Date(data.checked).toLocaleDateString('tr-TR') + '.'}
          </p>
          <ul className="max-h-60 divide-y divide-line overflow-auto">
            {data.books.map((b, i) => (
              <li key={b.url}>
                <a
                  className="flex justify-between gap-2 py-2 text-sm hover:text-link"
                  href={b.url + '#page=' + b.page}
                  target="_blank"
                  rel="noreferrer"
                >
                  <span>
                    {b.year} {b.type} · Belge {i + 1}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    {b.count} / {b.pages} sayfa
                    <ArrowUpRight />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </section>
  );
}
