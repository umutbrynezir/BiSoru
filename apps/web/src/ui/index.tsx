'use client';
import Link from 'next/link';
import { useEffect, useId, useRef, type ComponentProps, type ReactNode } from 'react';
import { create } from 'zustand';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle, WarningCircle, X } from '@phosphor-icons/react';
import type { ApiError } from '@/lib/api';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

const VARIANT = {
  primary: 'btn-primary bg-primary text-white hover:bg-primary-strong',
  secondary: 'bg-surface text-ink ring-1 ring-ink/12 shadow-[0_1px_2px_rgb(15_23_42/0.05)] hover:ring-ink/30',
  ghost: 'text-ink hover:bg-sunken',
  danger: 'bg-bad/10 text-bad-ink hover:bg-bad/20',
};
const button = (variant: keyof typeof VARIANT, small?: boolean) =>
  cx('inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-[background-color,color,transform] duration-150 active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none', small ? 'min-h-9 px-3.5 text-sm' : 'min-h-11 px-5', VARIANT[variant]);

type BtnProps = ComponentProps<'button'> & { variant?: keyof typeof VARIANT; small?: boolean; busy?: boolean };
export const Button = ({ variant = 'primary', small, busy, className, disabled, children, ...p }: BtnProps) => (
  <button type="button" {...p} disabled={disabled || busy} aria-busy={busy || undefined} className={cx(button(variant, small), className)}>{busy && <span aria-hidden className="size-4 shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent" />}{children}</button>
);
export const LinkButton = ({ variant = 'primary', small, className, ...p }: ComponentProps<typeof Link> & { variant?: keyof typeof VARIANT; small?: boolean }) => (
  <Link {...p} className={cx(button(variant, small), className)} />
);
export const IconButton = ({ label, active, className, children, ...p }: ComponentProps<'button'> & { label: string; active?: boolean }) => (
  <button type="button" aria-label={label} title={label} aria-pressed={active} {...p}
    className={cx('inline-flex size-10 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-35', active ? 'bg-primary text-white' : 'hover:bg-sunken', className)}>{children}</button>
);

const control = 'w-full min-h-12 rounded-2xl border border-edge/60 bg-surface px-4 text-ink placeholder:text-muted/80 focus:border-link focus:outline-2 focus:outline-link/30 aria-invalid:border-bad';
export function Field({ label, hint, error, children, className }: { label: string; hint?: ReactNode; error?: string | false; className?: string; children: (p: { id: string; 'aria-invalid'?: true; 'aria-describedby'?: string; className: string }) => ReactNode }) {
  const id = useId();
  return (
    <div className={cx('grid gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      {children({ id, className: control, ...(error ? { 'aria-invalid': true as const } : {}), ...(error || hint ? { 'aria-describedby': `${id}-h` } : {}) })}
      {(error || hint) && <p id={`${id}-h`} className={cx('text-sm', error ? 'text-bad-ink' : 'text-muted')}>{error || hint}</p>}
    </div>
  );
}
export function Select({ options, empty, ...p }: ComponentProps<'select'> & { options: Record<string, string> | readonly string[]; empty?: string }) {
  const entries = Array.isArray(options) ? options.map((o) => [o, o]) : Object.entries(options);
  return <select {...p} className={cx(control, 'pr-10', p.className)}>{empty !== undefined && <option value="">{empty}</option>}{entries.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>;
}
export const Check = ({ children, ...p }: ComponentProps<'input'>) => (
  <label className="flex min-h-11 items-start gap-3 py-2 text-sm"><input type="checkbox" {...p} className="mt-0.5 size-5 shrink-0 accent-primary" /><span>{children}</span></label>
);

/** Tarayıcının kendi <dialog> öğesi odak tuzağını ve Esc tuşunu sağlar. */
export function Dialog({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); return () => d?.close(); }, []);
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose(); }} onKeyDown={(e) => e.stopPropagation()}
      onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className={cx('m-auto max-h-[92dvh] w-[calc(100vw-1.5rem)] overflow-y-auto overscroll-contain rounded-[1.75rem] bg-surface text-ink shadow-xl', wide ? 'max-w-3xl' : 'max-w-lg')}>
      <div className="p-6 sm:p-8">
        <div className="mb-4 flex items-start justify-between gap-4"><h2 id={id}>{title}</h2><IconButton label="Kapat" onClick={onClose} className="-mt-2 -mr-2"><X size={20} /></IconButton></div>
        {children}
      </div>
    </dialog>
  );
}

interface ToastAction { label: string; run: () => void }
interface Toast { id: number; text: string; bad?: boolean; action?: ToastAction }
const useToasts = create<{ items: Toast[] }>(() => ({ items: [] }));
let seq = 0;
const drop = (id: number) => useToasts.setState((s) => ({ items: s.items.filter((t) => t.id !== id) }));
/** `action` verilirse bildirimde bir düğme çıkar, örneğin yapılan işi geri almak için. */
export function toast(text: string, bad = false, action?: ToastAction) {
  const id = ++seq;
  useToasts.setState((s) => ({ items: [...s.items.slice(-2), { id, text, bad, action }] }));
  setTimeout(() => drop(id), bad || action ? 7000 : 4000);
}
export const toastError = (e: unknown) => toast(e instanceof Error ? e.message : 'Bir hata oldu. Yeniden dene.', true);
export function Toasts() {
  const items = useToasts((s) => s.items);
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-24 z-50 grid justify-items-center gap-2 lg:bottom-24">
      <AnimatePresence>{items.map((t) => (
        <motion.div key={t.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}
          className="flex max-w-md items-center gap-2 rounded-full bg-[#0f172a] px-5 py-3 text-sm font-medium text-white shadow-lg ring-1 ring-white/15 pointer-events-auto">
          {t.bad ? <WarningCircle size={20} weight="fill" className="shrink-0 text-[#ff9a9a]" /> : <CheckCircle size={20} weight="fill" className="shrink-0 text-ok" />}{t.text}{t.action && <button type="button" onClick={() => { drop(t.id); t.action!.run(); }} className="-my-1.5 -mr-2.5 ml-1 min-h-9 rounded-full bg-white/12 px-3.5 font-semibold whitespace-nowrap hover:bg-white/22">{t.action.label}</button>}
        </motion.div>))}</AnimatePresence>
    </div>
  );
}

/** Gelecek içeriğin biçimini gösterir, böylece veri gelince sayfa yerinden oynamaz. */
export function Skeleton({ rows = 3, kind = 'rows' }: { rows?: number; kind?: 'rows' | 'cards' | 'page' }) {
  const bar = (c: string) => <span className={cx('iskelet block rounded-full', c)} />;
  const card = (i: number) => <div key={i} className="flex gap-4 rounded-[1.5rem] bg-surface p-5 shadow-lift"><span className="iskelet h-20 w-15 shrink-0 rounded-[4px_10px_10px_4px]" /><span className="grid flex-1 content-start gap-3 pt-1">{bar('h-3 w-2/5')}{bar('h-5 w-4/5')}{bar('h-3 w-1/2')}</span></div>;
  return (
    <div role="status" aria-label="Yükleniyor" className={kind === 'cards' ? 'grid gap-4 md:grid-cols-2 2xl:grid-cols-3' : 'grid gap-4'}>
      {kind === 'page' && <div className="mb-4 grid gap-4">{bar('h-10 w-72 max-w-full')}{bar('h-4 w-96 max-w-full')}</div>}
      {Array.from({ length: kind === 'cards' ? Math.max(rows, 4) : rows }, (_, i) => kind === 'cards' ? card(i) : <div key={i} className="grid gap-3 rounded-[1.5rem] bg-surface p-5 shadow-lift">{bar(['h-5 w-3/5', 'h-5 w-2/5', 'h-5 w-1/2'][i % 3])}{bar('h-3 w-4/5')}</div>)}
    </div>
  );
}
export const Empty = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="grid justify-items-start gap-3 rounded-3xl bg-sunken p-6 sm:p-8"><p className="font-semibold">{title}</p>{children && <div className="grid justify-items-start gap-3 text-muted">{children}</div>}</div>
);
export const LoadError = ({ error, retry }: { error: ApiError | Error; retry?: () => void }) => (
  <div role="alert" className="grid justify-items-start gap-3 rounded-3xl bg-bad/10 p-6"><p className="font-semibold">{error.message}</p>{retry && <Button small variant="secondary" onClick={retry}>Yeniden dene</Button>}</div>
);

/** Markanın temel birimi: optik form yuvarlağı. */
export function Bubble({ letter, filled, tone, size = 34, ...p }: Omit<ComponentProps<'button'>, 'size'> & { letter: string; filled?: boolean; tone?: 'ok' | 'bad'; size?: number }) {
  const color = tone === 'ok' ? 'border-ok-ink text-ok-ink' : tone === 'bad' ? 'border-bad-ink text-bad-ink' : filled ? 'border-mark' : 'border-edge text-muted enabled:hover:border-link enabled:hover:text-link';
  const fill = tone === 'ok' ? 'bg-[radial-gradient(circle_at_34%_24%,#4fd6a4,#047857_62%)]' : tone === 'bad' ? 'bg-[radial-gradient(circle_at_34%_24%,#f58d8d,#b91c1c_62%)]' : 'bg-[radial-gradient(circle_at_34%_24%,#5b6a8c,#0f172a_62%)] dark:bg-[radial-gradient(circle_at_34%_24%,#8db4ff,#2563eb_60%)]';
  return (
    <button type="button" aria-pressed={!!filled} {...p} style={{ width: size, height: size, fontSize: size * 0.4 }} className={cx('relative inline-flex shrink-0 items-center justify-center rounded-full border-[1.5px] font-bold transition-colors', color)}>
      {filled && <span className={cx('bubble-fill absolute inset-0.5 rounded-full', fill)} />}<span className={cx('relative', filled && 'text-white')}>{letter}</span>
    </button>
  );
}

export const Avatar = ({ user, size = 36 }: { user: { username: string; avatar: string | null }; size?: number }) => user.avatar
  // eslint-disable-next-line @next/next/no-img-element
  ? <img src={user.avatar} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  : <span aria-hidden className="inline-flex shrink-0 items-center justify-center rounded-full bg-tint font-bold text-link" style={{ width: size, height: size, fontSize: size * 0.42 }}>{user.username[0].toLocaleUpperCase('tr')}</span>;

export const Logo = () => (
  <span translate="no" className="inline-flex items-center gap-2 font-logo text-[1.35rem] font-bold tracking-tight">
    <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden><circle cx="13" cy="13" r="11.75" fill="none" stroke="var(--link)" strokeWidth="2.5" /><circle cx="13" cy="13" r="7.5" fill="var(--primary)" /></svg>BiSoru
  </span>
);
