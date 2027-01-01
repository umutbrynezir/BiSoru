'use client';
import { useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowsClockwise } from '@phosphor-icons/react';
import type { PracticeItem, TutorReply } from '@bisoru/core';
import { Button, cx } from '@/ui';
import {QuestionFigure} from '../question-figure';
import { RichText } from '@/ui/rich-text';

export function Practice({ items }: { items: PracticeItem[] }) {
  const [choices, setChoices] = useState<Record<number, string>>({});
  const answered = Object.keys(choices).length;
  const score = items.filter((x, i) => choices[i] === x.answer).length;
  return <div className="mt-4 grid min-w-0 gap-5">
    {items.map((item, i) => <section key={i} className="grid min-w-0 gap-3 border-t border-line pt-4">
      <h3 className="font-semibold">Soru {i + 1}</h3>
      <RichText text={item.question} />
      {item.figure&&<QuestionFigure figure={item.figure}/>}
      {item.choices.map((choice, index) => {
        const letter = 'ABCD'[index], done = !!choices[i];
        return <button key={index} type="button" disabled={done} aria-pressed={choices[i] === letter}
          onClick={() => setChoices({ ...choices, [i]: letter })}
          className={cx('flex min-h-11 items-center gap-3 rounded-xl border px-4 py-2 text-left',
            done && item.answer === letter ? 'border-ok bg-ok/10 text-ok-ink' : choices[i] === letter ? 'border-bad bg-bad/10 text-bad-ink' : 'border-line bg-surface enabled:hover:border-link')}>
          <b>{letter}</b><span className="min-w-0 overflow-x-auto"><RichText text={choice.replace(/^[A-D][.)]\s*/, '')} /></span>
        </button>;
      })}
      {choices[i] && <div role="status" className="rounded-xl bg-sunken p-4 text-sm">
        <p className="mb-1 font-semibold">{choices[i] === item.answer ? 'Doğru!' : 'Doğru seçenek ' + item.answer}</p>
        <RichText text={item.explanation} />
        {item.sources?.map(s=><a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" className="mt-2 block text-xs font-medium text-link hover:underline">{s.title} ↗</a>)}
      </div>}
    </section>)}
    {answered === items.length && <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
      {score} / {items.length} doğru
      <Button variant="secondary" small onClick={() => setChoices({})}>Yeniden çöz</Button>
    </div>}
  </div>;
}

export function Deck({ items }: { items: NonNullable<TutorReply['cards']> }) {
  const [i, setIndex] = useState(0), [back, flip] = useState(false);
  const move = (n: number) => { setIndex(n); flip(false); };
  return <div className="mt-4 grid gap-3">
    <button type="button" onClick={() => flip(!back)} className={cx('grid min-h-48 content-between justify-items-center gap-5 rounded-2xl p-5 text-lg font-medium', back ? 'bg-mint' : 'bg-tint')}>
      <span className="text-xs font-semibold text-muted">{back ? 'Cevap' : 'Soru'} · {i + 1} / {items.length}</span>
      <RichText text={back ? items[i].back : items[i].front} />
      <span className="inline-flex items-center gap-2 text-sm text-link"><ArrowsClockwise />{back ? 'Soruyu göster' : 'Cevabı göster'}</span>
    </button>
    <div className="flex justify-between">
      <Button variant="secondary" small disabled={!i} onClick={() => move(i - 1)}><ArrowLeft />Önceki</Button>
      <Button variant="secondary" small onClick={() => move((i + 1) % items.length)}>{i + 1 === items.length ? 'Başa dön' : 'Sonraki'}<ArrowRight /></Button>
    </div>
  </div>;
}
