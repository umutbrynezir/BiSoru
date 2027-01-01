'use client';
import { CaretLeft, CaretRight, Flag } from '@phosphor-icons/react';
import { CHOICES } from '@bisoru/core';
import { Bubble, cx, Dialog } from '@/ui';
import { mark, useAttempt } from './attempt';

/** Optik formu açmadan etkin soruyu işaretler. Telefonda alt çubukta, odak modunda üstte durur. */
export function QuickAnswer({ choices, page, onJump }: { choices: number; page: () => number; onJump: (n: number) => void }) {
  const { active, total, answers } = useAttempt();
  const a = answers[active];
  const arrow = 'inline-flex size-9 shrink-0 items-center justify-center rounded-full hover:bg-sunken disabled:opacity-30';
  return (
    <div role="group" aria-label={`Soru ${active}, hızlı cevap`} className="flex items-center">
      <button type="button" aria-label="Önceki soru" disabled={active <= 1} onClick={() => onJump(active - 1)} className={arrow}><CaretLeft size={17} weight="bold" /></button>
      <span aria-live="polite" className="min-w-7 text-center font-bold tabular-nums">{active}</span>
      <button type="button" aria-label="Sonraki soru" disabled={active >= total} onClick={() => onJump(active + 1)} className={arrow}><CaretRight size={17} weight="bold" /></button>
      <span className="ml-1 flex gap-1.5">{CHOICES.slice(0, choices).map((c) => <Bubble key={c} letter={c} size={33} filled={a?.choice === c} aria-label={`${active}. soru ${c}`} onClick={() => mark(active, { choice: c }, page())} />)}</span>
      <button type="button" aria-label="Emin değilim" title="Emin değilim" aria-pressed={!!a?.flagged} onClick={() => mark(active, { flag: true }, page())} className={cx(arrow, 'max-[400px]:hidden', a?.flagged ? 'text-link' : 'text-muted')}><Flag size={18} weight={a?.flagged ? 'fill' : 'regular'} /></button>
    </div>
  );
}

const KEYS: [string, [string, string][]][] = [
  ['Cevaplama', [['A - E', 'Etkin soruyu işaretle'], ['J / K', 'Sonraki, önceki soru'], ['M', 'Emin değilim']]],
  ['Araçlar', [['1', 'Kaydır'], ['2', 'Kalem'], ['3', 'Fosforlu kalem'], ['4', 'Silgi'], ['5', 'Metin notu'], ['6 - 9', 'Şekiller'], ['0', 'Soruyu kırp'], ['Ctrl Z / Y', 'Geri al, ileri al']]],
  ['Görünüm', [['F', 'Odak modu'], ['+ / -', 'Yakınlaştır, uzaklaştır'], ['?', 'Bu pencere']]],
];
export const ShortcutDialog = ({ onClose }: { onClose: () => void }) => (
  <Dialog title="Klavye kısayolları" onClose={onClose} wide>
    <div className="grid gap-x-10 gap-y-7 sm:grid-cols-2">{KEYS.map(([group, rows]) => <section key={group} className={group === 'Araçlar' ? 'sm:row-span-2' : undefined}><h3 className="mb-2 text-base">{group}</h3><dl>{rows.map(([k, v]) => <div key={k} className="flex min-h-10 items-center justify-between gap-4 border-b border-line last:border-0"><dt className="text-muted">{v}</dt><dd><kbd className="rounded-lg bg-sunken px-2 py-1 font-sans text-sm font-semibold whitespace-nowrap">{k}</kbd></dd></div>)}</dl></section>)}</div>
  </Dialog>
);
