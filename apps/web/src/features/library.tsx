'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { MagnifyingGlass, Sparkle, X } from '@phosphor-icons/react';
import { DIFFICULTIES, EXAMS, OFFICIAL_LINKS, RESOURCE_KINDS, SUBJECTS } from '@bisoru/core';
import { useApi, useMe } from '@/lib/api';
import { num } from '@/lib/format';
import type { Resource } from '@/lib/types';
import { Button, cx, Empty, LinkButton, LoadError, Select, Skeleton } from '@/ui';
import { Banner } from '@/ui/banner';
import { AiButton } from './tutor';
import { LibraryCards } from './library-card';
import { UploadZone } from './upload';

const TEXT = [
  ['topic', 'Konu'],
  ['publisher', 'Yayıncı'],
  ['year', 'Yayın yılı'],
  ['minQuestions', 'En az soru'],
] as const;
export function Library({ initial }: { initial: Record<string, string> }) {
  const router = useRouter();
  const { me } = useMe();
  const [f, setF] = useState(initial);
  useEffect(() => {
    if (window.location.search === toQuery(initial)) setF(initial);
  }, [initial]);
  const [settled, setSettled] = useState(initial);
  useEffect(() => {
    const t = setTimeout(() => {
      setSettled(f);
      if (window.location.search !== toQuery(f)) router.replace(`/kutuphane${toQuery(f)}`, { scroll: false });
    }, 250);
    return () => clearTimeout(t);
  }, [f, router]);
  const { data, error, mutate } = useApi<{ items: Resource[]; total: number }>(`/resources${toQuery(settled)}`, {
    keepPreviousData: true,
  });
  const set = (k: string, v: string) =>
    setF((o) => {
      const n = { ...o, [k]: v };
      if (k !== 'page') delete n.page;
      if (!v) delete n[k];
      return n;
    });
  const pick = (k: string, label: string, options: Record<string, string> | readonly string[]) => (
    <Select key={k} aria-label={label} value={f[k] ?? ''} onChange={(e) => set(k, e.target.value)} options={options} empty={label} />
  );
  const chips = Object.entries(f).filter(([k]) => !['page', 'scope'].includes(k)).map(([k, v]) => [k, chipText(k, v)] as const);
  const page = Number(f.page ?? 1),
    more = Object.keys(f).filter((k) => !['q', 'exam', 'subject', 'kind', 'page', 'scope'].includes(k)).length;
  return (
    <div className="grid gap-6">
      <Banner art="kutuphane" title="Kütüphane" text="Hazır testleri çöz, kendi PDF’lerini sakla, toplulukla paylaş.">
          <LinkButton href="/soru-atolyesi">
            <Sparkle weight="fill" size={18} />
            AI ile test oluştur
          </LinkButton>
          {!!data?.items.length && (
            <AiButton
              label="AI ile kaynak seç"
              tasks={['resources']}
              context={data.items
                .map((r) => `${r.title} · ${r.exam} ${r.subject} · ${r.difficulty} · ${r.questionCount} soru`)
                .join('\n')}
            />
          )}
      </Banner>
      <nav aria-label="Kütüphane bölümleri" className="flex flex-wrap gap-x-5 border-b border-line">
        {[
          ['', 'Keşfet'],
          ['community', 'Topluluk'],
          ...(me
            ? [
                ['mine', 'Kütüphanem'],
                ['saved', 'Kaydettiklerim'],
              ]
            : []),
        ].map(([scope, label]) => (
          <button
            key={scope}
            type="button"
            onClick={() => setF(scope ? { scope } : {})}
            aria-current={(f.scope ?? '') === scope ? 'page' : undefined}
            className={cx(
              'border-b-2 py-3 text-sm font-semibold sm:text-base',
              (f.scope ?? '') === scope ? 'border-primary text-link' : 'border-transparent text-muted',
            )}
          >
            {label}
          </button>
        ))}
      </nav>
      {me &&
        (f.scope === 'mine' ? (
          <UploadZone compact />
        ) : (
          <details className="rounded-2xl border border-line bg-surface px-5 py-3">
            <summary className="font-semibold text-link">Kütüphaneme PDF ekle</summary>
            <div className="mt-3">
              <UploadZone compact />
            </div>
          </details>
        ))}
      <section className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
        <div className="grid gap-3">
          <label className="relative">
            <span className="sr-only">Kütüphanede ara</span>
            <MagnifyingGlass size={20} className="absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={f.q ?? ''}
              onChange={(e) => set('q', e.target.value)}
              placeholder="Konu, kaynak veya @kullanıcı"
              className="min-h-13 w-full rounded-full bg-sunken pr-4 pl-12"
            />
          </label>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {pick('exam', 'Sınav', EXAMS)}
            {pick('subject', 'Ders', SUBJECTS)}
            <div className="max-sm:col-span-2">{pick('kind', 'Kaynak türü', RESOURCE_KINDS)}</div>
          </div>
          <details open={more > 0 || undefined}>
            <summary className="min-h-9 w-fit content-center px-2 text-sm font-semibold">
              Diğer filtreler{more > 0 && ` (${more})`}
            </summary>
            <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-3">
              {pick('difficulty', 'Zorluk', DIFFICULTIES)}
              {me && pick('progress', 'Durum', { none: 'Başlamadıklarım', active: 'Devam edenler', done: 'Bitirdiklerim' })}
              {TEXT.map(([k, l]) => (
                <input
                  key={k}
                  aria-label={l}
                  placeholder={l}
                  value={f[k] ?? ''}
                  inputMode={k === 'year' || k === 'minQuestions' ? 'numeric' : undefined}
                  onChange={(e) => set(k, k === 'year' || k === 'minQuestions' ? e.target.value.replace(/\D/g, '') : e.target.value)}
                  className="min-h-11 min-w-0 rounded-2xl border border-edge/60 bg-surface px-3"
                />
              ))}
            </div>
          </details>
        </div>
      </section>
      {chips.length > 0 && (
        <div aria-label="Etkin filtreler" role="group" className="-mt-2 flex flex-wrap items-center gap-2">
          {chips.map(([k, text]) => (
            <button
              key={k}
              type="button"
              aria-label={`${text} filtresini kaldır`}
              onClick={() => set(k, '')}
              className="pop inline-flex min-h-9 items-center gap-1.5 rounded-full bg-tint pr-2.5 pl-4 text-sm font-semibold text-link hover:bg-primary hover:text-white"
            >
              {text}
              <X size={14} weight="bold" />
            </button>
          ))}
          {chips.length > 1 && (
            <Button small variant="ghost" onClick={() => setF(f.scope ? { scope: f.scope } : {})}>
              Hepsini temizle
            </Button>
          )}
        </div>
      )}
      {error ? (
        <LoadError error={error} retry={() => mutate()} />
      ) : !data ? (
        <Skeleton kind="cards" />
      ) : data.items.length ? (
        <section aria-label="Kaynaklar">
          <p aria-live="polite" className="mb-5 text-sm text-muted">{num(data.total)} kaynak</p>
          <LibraryCards items={data.items} />
          {data.total > 24 && (
            <div className="mt-8 flex items-center gap-3">
              <Button variant="secondary" disabled={page <= 1} onClick={() => set('page', String(page - 1))}>
                Önceki
              </Button>
              <span className="tabular-nums">
                {page} / {Math.ceil(data.total / 24)}
              </span>
              <Button variant="secondary" disabled={page * 24 >= data.total} onClick={() => set('page', String(page + 1))}>
                Sonraki
              </Button>
            </div>
          )}
        </section>
      ) : (
        <Empty
          title={
            f.scope === 'saved'
              ? 'Kayıtlı kaynak bulunamadı'
              : f.scope === 'community'
                ? 'Paylaşılan kaynak bulunamadı'
                : 'Kaynak bulunamadı'
          }
        >
          <p>
            {f.scope === 'saved'
              ? 'Kaynak kartındaki yer imiyle buraya ekleyebilirsin.'
              : f.scope === 'community'
                ? 'İzinli PDF’ler yönetici onayından sonra burada görünür.'
                : 'Filtreleri azalt veya kendi testini oluştur.'}
          </p>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setF({})}>
              Filtreleri temizle
            </Button>
            <LinkButton href="/soru-atolyesi">Test oluştur</LinkButton>
          </div>
        </Empty>
      )}
      <section className="mt-10">
        <h2>Resmî kaynaklar</h2>
        <p className="text-muted">
          Çıkmış sorular telifli olduğu için burada kopyası yok. Bağlantılar kurumların kendi sitesine gider.
        </p>
        <ul className="mt-2">
          {OFFICIAL_LINKS.map((l) => (
            <li key={l.url} className="border-b border-line last:border-0">
              <a href={l.url} target="_blank" rel="noreferrer" className="block py-3 font-semibold hover:text-link">
                {l.title} <span className="font-normal text-muted">({l.org})</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
const PROGRESS: Record<string, string> = { none: 'Başlamadıklarım', active: 'Devam edenler', done: 'Bitirdiklerim' };
const chipText = (k: string, v: string) =>
  ({
    q: `“${v}”`,
    kind: RESOURCE_KINDS[v as keyof typeof RESOURCE_KINDS],
    difficulty: DIFFICULTIES[v as keyof typeof DIFFICULTIES],
    progress: PROGRESS[v],
    minQuestions: `En az ${v} soru`,
  })[k] ?? v;
const toQuery = (f: Record<string, string>) => {
  const s = new URLSearchParams(f).toString();
  return s ? `?${s}` : '';
};
