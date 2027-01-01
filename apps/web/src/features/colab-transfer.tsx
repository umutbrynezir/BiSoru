'use client';
import { useState, useEffect } from 'react';
import { api, useApi } from '@/lib/api';
const notebook = 'https://colab.research.google.com/drive/1VND5Rrs50rHh8l8guodLA5May-TvrAdt';
export function ColabTransfer() {
  const [active, setActive] = useState(0);
  const [manual, setManual] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    const change = (e: Event) => setActive((x) => Math.max(0, x + (e as CustomEvent<number>).detail));
    window.addEventListener('bisoru:inference', change);
    return () => window.removeEventListener('bisoru:inference', change);
  }, []);
  const { data, mutate } = useApi<{ id: string | null }>(active ? '/ai/colab' : null, {
    refreshInterval: 1200,
    dedupingInterval: 500,
  });
  const id = data?.id;
  useEffect(() => {
    setError('');
    setManual('');
  }, [id]);
  if (!id || !active) return null;
  async function download(copy = false) {
    try {
      const job = await api<{ id: string; request: object }>('GET', '/ai/colab?id=' + id);
      if (!job.request) throw Error('Bu görev artık beklemiyor.');
      if (copy) {
        const raw = JSON.stringify(job);
        setManual(raw);
        try {
          await navigator.clipboard.writeText(raw);
          setError('');
        } catch {
          setError('Metni seçip Ctrl+C ile kopyala.');
        }
        return;
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(job)], { type: 'application/json' }));
      a.download = 'BiSoru-istek-' + id + '.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function send(file?: File) {
    try {
      if (file && file.size > 500000) throw Error('Colab yanıt dosyasını seç.');
      const reply = file ? JSON.parse(await file.text()) : { id, cancel: true };
      if (reply?.id !== id || (file && (!reply.content || reply.cancel))) throw Error('Bu göreve ait BiSoru-yanit dosyasını seç.');
      await api('POST', '/ai/colab', reply);
      await mutate();
    } catch (e) {
      setError(e instanceof SyntaxError ? 'Geçerli bir JSON dosyası seç.' : (e as Error).message);
    }
  }
  return (
    <aside
      role="region"
      aria-label="Colab görevi"
      className="fixed bottom-4 right-4 z-[150] max-h-[85dvh] w-[min(26rem,calc(100vw-2rem))] overflow-auto rounded-3xl border border-line bg-surface p-5 text-sm shadow-2xl"
    >
      <div className="flex items-center justify-between gap-3">
        <strong>Google Colab · Qwen3.5-9B</strong>
        <button type="button" className="text-xs text-muted" onClick={() => send()}>
          İptal
        </button>
      </div>
      <p className="my-3 text-xs leading-relaxed text-muted">
        Bu görev 8 dakika bekler. Dosya, soru metnini ve varsa görsellerini içerir. Yalnızca kendi defterine yükle.
      </p>
      <button
        type="button"
        onClick={() => download()}
        className="block w-full rounded-xl bg-tint p-3 text-left font-semibold text-link"
      >
        1. İstek dosyasını indir
      </button>
      <a
        className="my-2 block rounded-xl border border-line p-3 font-semibold text-link"
        href={notebook}
        target="_blank"
        rel="noreferrer"
      >
        2. Colab defterini aç ↗
      </a>
      <p className="mb-3 text-xs text-muted">
        Yeni oturumda önce 1. hücreyi çalıştır. 2. hücreyi çalıştırıp istek dosyasını seç. Yanıt otomatik indirilir.
      </p>
      <label className="block cursor-pointer rounded-xl bg-blue-600 p-3 font-semibold text-white">
        3. Yanıt dosyasını seç
        <input
          className="sr-only"
          type="file"
          accept=".json"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void send(f);
            e.target.value = '';
          }}
        />
      </label>
      <details className="mt-3 text-xs">
        <summary className="cursor-pointer text-link font-semibold">Dosya yerine kopyala ve yapıştır</summary>
        <p className="my-2">
          Defterde 2. hücredeki dosya seçimini iptal et. 3. hücreyi çalıştır, isteği yapıştır ve Enter’a bas. Çıktıdaki yanıtı buraya
          yapıştır.
        </p>
        <button className="mb-2 text-link font-semibold" type="button" onClick={() => download(true)}>
          İsteği kopyala
        </button>
        {manual && (
          <textarea
            readOnly
            aria-label="İstek metni"
            className="block w-full rounded-xl border border-line p-2 mb-2 bg-surface"
            value={manual}
            onFocus={(e) => e.target.select()}
          />
        )}
        <textarea
          key={id}
          aria-label="Colab yanıtı"
          placeholder="Yanıt JSON metnini yapıştır"
          className="block w-full rounded-xl border border-line p-2 bg-surface"
          onChange={(e) => {
            const text = e.target.value.trim();
            if (text) void send(new File([text], 'yanit.json'));
          }}
        />
      </details>
      {error && (
        <p role="alert" className="mt-2 text-bad-ink">
          {error}
        </p>
      )}
    </aside>
  );
}
