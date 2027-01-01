import useSWR, { mutate, type SWRConfiguration } from 'swr';
import type { Me } from './types';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly field?: string,
  ) {
    super(message);
  }
}
const OFFLINE = 'Sunucuya ulaşılamadı. Bağlantını kontrol edip yeniden dene.';

export async function api<T = { ok: true }>(method: string, path: string, body?: unknown, init?: RequestInit): Promise<T> {
  const notify = (detail: number) => {
    if (typeof window !== 'undefined' && method === 'POST' && ['/studio/generate', '/ai/ask'].includes(path))
      window.dispatchEvent(new CustomEvent('bisoru:inference', { detail }));
  };
  notify(1);
  try {
    const form = body instanceof FormData;
    const res = await fetch(`/api${path}`, {
      method,
      body: form ? body : body === undefined ? undefined : JSON.stringify(body),
      headers: body !== undefined && !form ? { 'content-type': 'application/json' } : undefined,
      ...init,
    }).catch(() => {
      throw new ApiError(OFFLINE, 0);
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new ApiError(data?.message ?? OFFLINE, res.status, data?.field);
    if (typeof window !== 'undefined' && res.headers.has('X-Bisoru-Progress')) window.dispatchEvent(new Event('bisoru:progress'));
    return data as T;
  } finally {
    notify(-1);
  }
}

/** İlerleme bildirebilmek için dosya yüklemeleri XHR kullanır. */
export function upload<T>(path: string, form: FormData, onProgress: (ratio: number) => void) {
  return new Promise<T>((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open('POST', `/api${path}`);
    x.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    x.onerror = () => reject(new ApiError(OFFLINE, 0));
    x.onload = () => {
      let data: { message?: string; field?: string } | null = null;
      try {
        data = JSON.parse(x.responseText);
      } catch {
        /* boş yanıt */
      }
      if (x.status >= 200 && x.status < 300) {
        if (x.getResponseHeader('X-Bisoru-Progress')) window.dispatchEvent(new Event('bisoru:progress'));
        resolve(data as T);
      } else
        reject(
          new ApiError(
            x.status === 413 ? 'Dosya çok büyük. En fazla 100 MB yükleyebilirsin.' : (data?.message ?? OFFLINE),
            x.status,
            data?.field,
          ),
        );
    };
    x.send(form);
  });
}

export const useApi = <T>(path: string | null, config?: SWRConfiguration<T, ApiError>) =>
  useSWR<T, ApiError>(path, (p: string) => api<T>('GET', p), { revalidateOnFocus: false, shouldRetryOnError: false, ...config });

export const demoMode = process.env.NEXT_PUBLIC_BISORU_DEMO === '1';
type Viewer = { user: Me | null };
export function useMe() {
  const { data, error, isLoading } = useSWR<Viewer, ApiError>(
    '/auth/me',
    () => (demoMode ? api<Viewer>('POST', '/auth/guest') : api<Viewer>('GET', '/auth/me')),
    { revalidateOnFocus: false, shouldRetryOnError: false },
  );
  return { me: data?.user ?? null, loading: isLoading, error };
}
/** Oturum değişince önbellekteki kişisel veriler de atılır. */
export const setMe = async (user: Me | null) => {
  await mutate(() => true, undefined, { revalidate: false });
  await mutate('/auth/me', { user }, { revalidate: false });
};
export const updateMe = (user: Me) => mutate('/auth/me', { user }, { revalidate: false });
export { mutate };
