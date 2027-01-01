import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';

type Result = { content: string; prompt_tokens: number; completion_tokens: number };
type Job = { id: string; request: object; resolve: (response: Result) => void; cancel: () => void };
const jobs = new Map<string, Job>();
export function pending(user: string, id?: string) {
  const job = jobs.get(user);
  if (!job) return { id: null };
  return { id: job.id, ...(job.id === id ? { request: job.request } : {}) };
}
export function finish(user: string, data: unknown) {
  const response = z
    .union([
      z.object({ id: z.string().uuid(), cancel: z.literal(true) }),
      z.object({
        id: z.string().uuid(),
        content: z.string().trim().min(1).max(100000),
        prompt_tokens: z.number().int().min(0).max(100000),
        completion_tokens: z.number().int().min(0).max(100000),
      }),
    ])
    .safeParse(data);
  const job = jobs.get(user);
  if (!response.success || !job || job.id !== response.data.id)
    throw new BadRequestException('Dosya bu isteğe ait değil veya süre doldu.');
  if ('cancel' in response.data) job.cancel();
  else job.resolve(response.data);
  return { ok: true };
}
export async function colab(user: string, request: object, signal: AbortSignal) {
  if (jobs.has(user)) throw new ServiceUnavailableException('Önce bekleyen Colab görevini tamamla.');
  const timeout = AbortSignal.any([signal, AbortSignal.timeout(480000)]);
  const id = randomUUID();
  let cleanup = () => {};
  try {
    return await new Promise<Result>((resolve, reject) => {
      const cancel = () => reject(new ServiceUnavailableException('Colab isteği iptal edildi veya süresi doldu.'));
      if (timeout.aborted) return cancel();
      timeout.addEventListener('abort', cancel, { once: true });
      cleanup = () => timeout.removeEventListener('abort', cancel);
      jobs.set(user, { id, request, resolve, cancel });
    });
  } finally {
    cleanup();
    if (jobs.get(user)?.id === id) jobs.delete(user);
  }
}
