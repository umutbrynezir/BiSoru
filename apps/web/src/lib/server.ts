import { cache } from 'react';
import { headers } from 'next/headers';

type Loaded<T> = { data?: T; missing?: boolean };
/**
 * Sayfanın ilk HTML'i dolu gelsin diye API'yi sunucuda okur. Oturum çerezi aktarılır, yetkiyi yine API verir.
 * API yanıt vermezse sayfa düşmez, veriyi tarayıcı ister.
 */
export const load = cache(async <T,>(path: string): Promise<Loaded<T>> => {
  const h = await headers();
  const pass: Record<string, string> = {};
  // İstek sınırı ziyaretçiye göre sayılsın, bütün trafik sunucunun adresine yazılmasın.
  for (const k of ['cookie', 'x-forwarded-for']) { const v = h.get(k); if (v) pass[k] = v; }
  try {
    const res = await fetch(`${process.env.BISORU_API_URL}/api${path}`, { headers: pass, cache: 'no-store', signal: AbortSignal.timeout(3000) });
    if (res.status === 404) return { missing: true };
    return res.ok ? { data: (await res.json()) as T } : {};
  } catch { return {}; }
}) as <T>(path: string) => Promise<Loaded<T>>;
