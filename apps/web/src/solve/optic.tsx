'use client';
import { memo, useEffect, useRef, useState } from 'react';
import { ChatCircleDots, Flag, Timer } from '@phosphor-icons/react';
import { CHOICES, formatDuration, type Choice } from '@bisoru/core';
import type { Answer, LinkedThread, SolveData } from '@/lib/types';
import { Bubble, Button, cx, toastError } from '@/ui';
import { mark, start, useAttempt } from './attempt';

const Row = memo(function Row({ n, answer, active, choices, thread, page, onJump }: { n: number; answer?: Answer; active: boolean; choices: number; thread?: LinkedThread; page: () => number; onJump: (n: number) => void }) {
  const ref = useRef<HTMLLIElement>(null);
  useEffect(() => { if (active) ref.current?.scrollIntoView({ block: 'nearest' }); }, [active]);
  return (
    <li ref={ref} className={cx('flex items-center gap-1.5 rounded-full px-1.5 py-1 transition-colors', active && 'bg-tint')}>
      <button type="button" onClick={() => onJump(n)} aria-label={`Soru ${n}${answer?.choice ? '' : ', boş'}`} aria-current={active || undefined} title="Soruya git" className="w-7 shrink-0 text-right text-sm font-bold tabular-nums hover:text-link">{n}</button>
      <span role="group" aria-label={`Soru ${n} seçenekleri`} className="flex gap-1">
        {CHOICES.slice(0, choices).map((c) => <Bubble key={c} letter={c} size={32} filled={answer?.choice === c} aria-label={`${n}. soru ${c}`} onClick={() => mark(n, { choice: c }, page())} />)}
      </span>
      <button type="button" aria-label={`Soru ${n}: emin değilim`} title="Emin değilim" aria-pressed={!!answer?.flagged} onClick={() => mark(n, { flag: true }, page())} className={cx('inline-flex size-8 shrink-0 items-center justify-center rounded-full hover:bg-sunken', answer?.flagged ? 'text-link' : 'text-muted/60')}><Flag size={18} weight={answer?.flagged ? 'fill' : 'regular'} /></button>
      {thread ? <a href={`/forum/${thread.id}`} target="_blank" rel="noreferrer" title={thread.title} aria-label={`Soru ${n} forum konusu, ${thread.replies} yanıt`} className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-link"><ChatCircleDots size={16} weight="fill" />{thread.replies}</a>
        : <span className="ml-auto text-xs text-muted tabular-nums">{answer?.seconds ? formatDuration(answer.seconds) : ''}</span>}
    </li>
  );
});

export function OpticForm({ data, threads, page, onJump, onSetup }: { data: SolveData; threads: LinkedThread[]; page: () => number; onJump: (n: number) => void; onSetup: () => void }) {
  const { id, answers, active, total } = useAttempt();
  const [filter, setFilter] = useState<'all' | 'blank' | 'flag'>('all');
  const done = Object.values(answers).filter((a) => a.choice).length, flags = Object.values(answers).filter((a) => a.flagged).length;
  if (!id) return <Start data={data} onSetup={onSetup} />;
  const list = Array.from({ length: total }, (_, i) => i + 1).filter((n) => filter === 'all' || (filter === 'blank' ? !answers[n]?.choice : answers[n]?.flagged));
  const byQuestion = new Map(threads.filter((t) => t.questionNumber).map((t) => [t.questionNumber!, t]));
  const subjects = new Map(data.questions.map((q) => [q.number, q.subject]));
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex gap-1 px-3 pb-1" role="group" aria-label="Soruları süz">
        {([['all', 'Tümü', total], ['blank', 'Boş', total - done], ['flag', 'Emin değilim', flags]] as const).map(([v, l, c]) => (
          <button key={v} type="button" aria-pressed={filter === v} onClick={() => setFilter(v)} className={cx('min-h-9 rounded-full px-3 text-sm font-semibold', filter === v ? 'bg-tint text-link' : 'text-muted hover:bg-sunken')}>{l} <span className="tabular-nums">{c}</span></button>))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto"><div className="flex">
        <div className="timing my-3 ml-3 shrink-0" aria-hidden />
        <ol className="min-w-0 flex-1 p-2 md:max-lg:columns-2">
          {!list.length && <li className="p-3 text-sm text-muted">{filter === 'blank' ? 'Boş soru kalmadı.' : 'Emin olmadığın soru yok.'}</li>}
          {list.map((n) => (
            <div key={n} className="contents">
              {data.questions.length > 0 && subjects.get(n) !== subjects.get(n - 1) && new Set(subjects.values()).size > 1 && filter === 'all' && <li className="break-after-avoid px-2 pt-2 pb-1 text-sm font-bold">{subjects.get(n)}</li>}
              <Row n={n} answer={answers[n]} active={n === active} choices={data.resource.choiceCount} thread={byQuestion.get(n)} page={page} onJump={onJump} />
            </div>))}
        </ol>
      </div></div>
    </div>
  );
}

function Start({ data, onSetup }: { data: SolveData; onSetup: () => void }) {
  const { resource } = data;
  const [mode, setMode] = useState<'up' | 'down'>('up');
  const [minutes, setMinutes] = useState(String(Math.max(5, Math.round(resource.questionCount * 1.35))));
  const [busy, setBusy] = useState(false);
  if (!resource.questionCount) return (
    <div className="grid justify-items-start gap-3 p-5"><h2>Optik formu hazırla</h2>
      {resource.mine ? <><p className="text-muted">Bu PDF kaç sorudan oluşuyor? Yalnızca okumak ve çizmek istiyorsan bu adımı geçebilirsin.</p><Button onClick={onSetup}>Soru sayısını gir</Button></> : <p className="text-muted">Bu kaynakta optik form yok. Sayfaların üzerine çizim yapıp not alabilirsin.</p>}
    </div>);
  return (
    <form className="grid gap-4 p-5" onSubmit={(e) => { e.preventDefault(); setBusy(true); start(resource.id, mode === 'down' ? Number(minutes) * 60 : null, resource.questionCount).catch(toastError).finally(() => setBusy(false)); }}>
      <div><h2>{resource.questionCount} soru</h2>{!data.hasKey && <p className="mt-1 text-sm text-muted">Cevap anahtarı yok. Bitirdikten sonra eklersen netin hesaplanır.</p>}</div>
      <fieldset className="grid gap-2"><legend className="sr-only">Süre</legend>
        {([['up', 'Kronometre', 'Süreyi ölçer, sınır koymaz'], ['down', 'Geri sayım', 'Süre dolunca test biter']] as const).map(([v, l, d]) => (
          <label key={v} className={cx('flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl px-4 py-2.5', mode === v ? 'bg-tint ring-2 ring-link' : 'bg-sunken')}><input type="radio" name="mode" checked={mode === v} onChange={() => setMode(v)} className="size-5 accent-primary" /><span><b className="font-semibold">{l}</b><span className="block text-sm text-muted">{d}</span></span></label>))}
      </fieldset>
      {mode === 'down' && <label className="flex items-center gap-2 font-semibold"><Timer size={20} /><input inputMode="numeric" aria-label="Dakika" value={minutes} onChange={(e) => setMinutes(e.target.value.replace(/\D/g, '').slice(0, 3))} className="min-h-11 w-20 rounded-2xl border border-edge/60 bg-surface px-3 text-right" /> dakika</label>}
      <Button type="submit" busy={busy}>Testi başlat</Button>
      {resource.mine && <Button variant="secondary" onClick={onSetup}>Test bilgilerini düzenle</Button>}
    </form>
  );
}
export const isChoice = (k: string, count: number): k is Choice => (CHOICES.slice(0, count) as string[]).includes(k);
