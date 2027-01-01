import { BadRequestException, ConflictException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { AI_TASKS, dayKey, type AiTask } from '@bisoru/core';
import { env } from './env.js';
import { LocalModel, localNames } from './local-model.service.js';
import { PrismaService } from './prisma.service.js';
import type { AiSettings } from './generated/prisma/client.js';

export const LOCAL = localNames[0];
export const modelPattern = /^gpt-[a-z0-9][a-z0-9.-]{0,70}$/;
type Usage = { prompt_tokens?: number; completion_tokens?: number };
type Reply = { usage?: Usage; choices?: { message?: { content?: string }; finish_reason?: string }[] };
type RequestBody = { messages: unknown[]; response_format?: object };
const masterPath = path.join(homedir(), '.bisoru', env.demo ? 'demo.key' : 'server.key');

function master(create = false) {
  if (process.env.BISORU_VAULT_SECRET) {
    const raw = Buffer.from(process.env.BISORU_VAULT_SECRET, 'base64');
    if (raw.length !== 32) throw new Error();
    return raw;
  }
  if (create && !existsSync(masterPath)) {
    mkdirSync(path.dirname(masterPath), { recursive: true, mode: 0o700 });
    writeFileSync(masterPath, randomBytes(32), { mode: 0o600, flag: 'wx' });
  }
  const key = readFileSync(masterPath);
  if (key.length !== 32) throw new Error();
  return key;
}
const locked = () => new ServiceUnavailableException('Anahtar deposu açılamadı. Sunucu şifreleme dosyasını kontrol et.');
export function seal(id: string, value: string) {
  try {
    const key = master(true);
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    cipher.setAAD(Buffer.from(id));
    const bytes = Buffer.concat([iv, cipher.update(value, 'utf8'), cipher.final(), cipher.getAuthTag()]);
    return { secret: bytes.toString('base64'), digest: createHmac('sha256', key).update(value).digest('hex') };
  } catch {
    throw locked();
  }
}
function unseal(id: string, secret: string) {
  try {
    const bytes = Buffer.from(secret, 'base64');
    const decipher = createDecipheriv('aes-256-gcm', master(), bytes.subarray(0, 12));
    decipher.setAAD(Buffer.from(id));
    decipher.setAuthTag(bytes.subarray(-16));
    return Buffer.concat([decipher.update(bytes.subarray(12, -16)), decipher.final()]).toString('utf8');
  } catch {
    throw locked();
  }
}

@Injectable()
export class AiGateway {
  constructor(
    private readonly db: PrismaService,
    private readonly local: LocalModel,
  ) {}
  settings() {
    return this.db.aiSettings.findUniqueOrThrow({ where: { id: 'tutor' } });
  }
  async status() {
    const { keyId, model } = await this.settings();
    return {
      model,
      cloud: !!keyId,
      installed: !keyId ? this.local.installed(model) : keyId === 'env' ? !!process.env.OPENAI_API_KEY?.trim() : true,
    };
  }
  async credential(id: string) {
    if (id === 'env') {
      const key = process.env.OPENAI_API_KEY?.trim();
      if (key) return key;
    } else {
      const entry = await this.db.aiCredential.findUnique({ where: { id } });
      if (entry) return unseal(entry.id, entry.secret);
    }
    throw new BadRequestException('Seçilen anahtar kullanılamıyor.');
  }

  private async openai(keyId: string, signal: AbortSignal, body?: object) {
    const key = await this.credential(keyId);
    let response: Response;
    try {
      response = await fetch('https://api.openai.com/v1/' + (body ? 'chat/completions' : 'models'), {
        method: body ? 'POST' : 'GET',
        signal,
        redirect: 'error',
        headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new ServiceUnavailableException(
        signal.aborted ? 'İstek durduruldu veya zaman aşımına uğradı.' : 'OpenAI bağlantısı kurulamadı.',
      );
    }
    if (!response.ok) {
      const reasons: Record<number, string> = {
        400: 'Model istek biçimini desteklemiyor. Modeli ve girdiyi kontrol et.',
        401: 'OpenAI anahtarı geçersiz.',
        403: 'Bu işlem için anahtar yetkisi yok.',
        404: 'Model bulunamadı veya erişime açık değil.',
        429: 'OpenAI kullanım sınırına ulaşıldı. Kota ve bakiyeyi kontrol et.',
      };
      await response.body?.cancel().catch(() => {});
      throw new ServiceUnavailableException(reasons[response.status] ?? 'OpenAI geçici olarak yanıt veremiyor.');
    }
    return response.json().catch(() => {
      throw new ServiceUnavailableException('OpenAI yanıtı okunamadı.');
    });
  }
  async models(id: string) {
    const result = (await this.openai(id, AbortSignal.timeout(15000))) as { data?: { id: string }[] };
    if (!Array.isArray(result.data)) throw new ServiceUnavailableException('Model listesi okunamadı.');
    return result.data
      .map((m) => m.id)
      .filter((m) => modelPattern.test(m) && !/audio|image|realtime|transcrib|tts|codex|search|pro($|-)/.test(m))
      .sort();
  }
  async generate(config: AiSettings, request: RequestBody, cancel: AbortSignal, userId: string, task: AiTask) {
    const { keyId, model, maxTokens, timeout } = config;
    const start = Date.now();
    let usage: Usage | undefined;
    let success = false;
    let reason: string | null = null;
    try {
      let text: string | undefined;
      if (!keyId) {
        text = await this.local.generate(
          { ...request, max_tokens: maxTokens },
          cancel,
          userId,
          task,
          timeout,
          (u) => {
            usage = u;
          },
          model,
        );
      } else {
        const data = (await this.openai(keyId, AbortSignal.any([cancel, AbortSignal.timeout(timeout * 1000)]), {
          model,
          messages: request.messages,
          response_format: request.response_format,
          store: false,
          max_completion_tokens: maxTokens,
        })) as Reply;
        usage = data.usage;
        const choice = data.choices?.[0];
        text = choice?.message?.content?.trim();
        if (!text || choice?.finish_reason === 'length')
          throw new ServiceUnavailableException('Yanıt tamamlanamadı. Yanıt sınırını veya modeli kontrol et.');
      }
      success = true;
      return text;
    } catch (e) {
      reason = e instanceof ServiceUnavailableException || e instanceof BadRequestException ? e.message : 'İstek tamamlanamadı.';
      if (!keyId) throw e;
      throw new ServiceUnavailableException(reason);
    } finally {
      const elapsed = Date.now() - start;
      try {
        const call = this.db.aiCall.create({
          data: {
            day: dayKey(),
            model,
            keyId,
            task: AI_TASKS[task],
            elapsed,
            success,
            reason,
            input: usage?.prompt_tokens,
            output: usage?.completion_tokens,
          },
        });
        if (keyId) {
          await this.db.$transaction([
            call,
            this.db.auditLog.create({
              data: {
                actorId: userId,
                action: success ? 'api.basarili' : 'api.hata',
                target: model,
                detail: AI_TASKS[task] + ' · ' + elapsed + ' ms',
              },
            }),
          ]);
        } else await call;
      } catch {
        console.warn('İstek istatistiği kaydedilemedi.');
      }
    }
  }
  async current(cloud: boolean) {
    const config = await this.settings();
    if (!!config.keyId !== cloud) throw new ConflictException('Model sağlayıcısı değişti. Sayfayı yenileyip tekrar dene.');
    return config;
  }
}
