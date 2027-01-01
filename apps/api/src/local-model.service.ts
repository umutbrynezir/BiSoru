import { Injectable, ServiceUnavailableException, type OnModuleDestroy } from '@nestjs/common';
import { SharedService } from './shared.service.js';
import { AI_TASKS, type AiTask } from '@bisoru/core';
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { createServer } from 'node:net';

export const openAiConfigured = Boolean(process.env.OPENAI_API_KEY?.trim());
const dir = path.resolve(import.meta.dirname, '../../../.ai');
const binary = path.join(dir, 'bin/llama-server.exe');
export const localNames = ['Qwen3.5-4B', 'Qwen3.5-9B'] as const;
export type LocalName = (typeof localNames)[number];
export const isLocal = (name: string): name is LocalName => localNames.some((local) => local === name);
const profiles: Record<LocalName, { model: string; vision: string; args: string[] }> = {
  'Qwen3.5-4B': { model: 'Qwen3.5-4B-Q4_K_M.gguf', vision: 'mmproj-F16.gguf', args: [] },
  // Leave VRAM for the desktop. The image encoder uses system RAM.
  'Qwen3.5-9B': {
    model: 'Qwen3.5-9B-Q4_K_M.gguf',
    vision: 'Qwen3.5-9B-mmproj-F16.gguf',
    args: [
      '--fit',
      'on',
      '--fit-target',
      '512',
      '--no-mmproj-offload',
      '--batch-size',
      '512',
      '--ubatch-size',
      '128',
      '--flash-attn',
      'on',
      '--cache-type-k',
      'q8_0',
      '--cache-type-v',
      'q8_0',
    ],
  },
};

// Windows can spill Vulkan allocations into shared RAM when other apps occupy VRAM.
function gpuBudget(name: LocalName): string[] {
  if (name !== 'Qwen3.5-9B') return [];
  try {
    const free = Number(
      execFileSync('nvidia-smi.exe', ['-i', '0', '--query-gpu=memory.free', '--format=csv,noheader,nounits'], {
        encoding: 'utf8',
        windowsHide: true,
        timeout: 2500,
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim(),
    );
    if (Number.isFinite(free) && free > 0) {
      const layers = free >= 7000 ? 33 : Math.min(20, Math.max(0, Math.floor((free - 1500) / 205)));
      return ['--gpu-layers', String(layers), '--threads', '8'];
    }
  } catch {
    /* Non-NVIDIA devices rely on llama.cpp's auto fit. */
  }
  return [];
}
async function localPort() {
  const server = createServer();
  await new Promise<void>((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  const address = server.address();
  await new Promise<void>((resolve) => server.close(() => resolve()));
  if (!address || typeof address === 'string') throw new Error('Port açılamadı.');
  return address.port;
}

/** Tek GPU için tek işlem. Model ilk soruda yüklenir, boşta kaldığında bellek bırakılır. */
@Injectable()
export class LocalModel implements OnModuleDestroy {
  constructor(private readonly shared: SharedService) {}
  private keyRef: string | null = null;
  keyStatus(name?: string) {
    return { installed: name ? this.installed(name) : localNames.some((id) => this.installed(id)), localRef: this.keyRef };
  }
  private async record(actor: string | null, action: string, target: string, detail: string) {
    try {
      await this.shared.audit(actor, 'api.' + action, target, detail);
    } catch {
      console.warn('API kullanım kaydı yazılamadı.');
    }
  }
  async onApplicationBootstrap() {
    await this.record(null, 'kontrol', 'OpenAI', openAiConfigured ? 'Ortamda tanımlı' : 'Ortamda tanımlı değil');
  }
  private clearKey() {
    const ref = this.keyRef;
    this.token = '';
    this.keyRef = null;
    if (ref) void this.record(null, 'kapandi', ref, 'Yerel anahtar kapatıldı');
  }
  private worker?: ChildProcess;
  private loaded?: LocalName;
  private endpoint = '';
  private token = '';
  private busy = false;
  private idle?: NodeJS.Timeout;
  private stop = () => {
    clearTimeout(this.idle);
    this.clearKey();
    this.worker?.kill();
    this.loaded = undefined;
    this.worker = undefined;
    process.off('exit', this.stop);
  };
  onModuleDestroy() {
    this.stop();
  }
  installed(name: string = localNames[0]) {
    if (!isLocal(name)) return false;
    const { model, vision } = profiles[name];
    return [binary, path.join(dir, model), path.join(dir, vision)].every((p) => existsSync(p));
  }
  private async start(signal: AbortSignal, name: LocalName) {
    if (this.worker && this.loaded === name) return;
    if (this.worker) {
      const last = this.worker;
      const stopped = new Promise<void>((resolve) => last.once('exit', () => resolve()));
      this.stop();
      await Promise.race([stopped, delay(5000, undefined, { ref: false })]);
    }
    signal.throwIfAborted();
    const { model, vision, args } = profiles[name];
    const port = await localPort();
    this.token = randomUUID();
    // Görünen kayıt numarası, gizli anahtardan bağımsızdır.
    this.keyRef = 'Yerel · ' + randomUUID().slice(0, 8);
    await this.record(null, 'olustu', this.keyRef, 'Geçici anahtar oluşturuldu');
    this.endpoint = `http://127.0.0.1:${port}`;
    const child = spawn(
      binary,
      [
        '--host',
        '127.0.0.1',
        '--port',
        String(port),
        '--api-key',
        this.token,
        '-m',
        path.join(dir, model),
        '--mmproj',
        path.join(dir, vision),
        ...args,
        ...gpuBudget(name),
        '--offline',
        '--no-webui',
        '--log-disable',
        '--parallel',
        '1',
        '--ctx-size',
        '12288',
        '--reasoning',
        'on',
        '--reasoning-format',
        'deepseek',
        '--reasoning-budget',
        '768',
        '--jinja',
      ],
      { cwd: dir, windowsHide: true, stdio: 'ignore' },
    );
    this.worker = child;
    this.loaded = name;
    process.once('exit', this.stop);
    const reset = () => {
      if (this.worker === child) {
        this.clearKey();
        this.worker = undefined;
        this.loaded = undefined;
        process.off('exit', this.stop);
      }
    };
    child.once('error', reset);
    child.once('exit', reset);
    while (this.worker === child && !signal.aborted) {
      const health = await fetch(this.endpoint + '/health', { signal }).catch(() => null);
      if (health?.ok) return;
      await delay(300);
    }
    throw new Error('Model başlatılamadı.');
  }

  async generate(
    request: object,
    cancel: AbortSignal,
    userId: string,
    task: AiTask,
    timeout = 120,
    report?: (usage: { prompt_tokens?: number; completion_tokens?: number }) => void,
    name: string = localNames[0],
  ): Promise<string> {
    if (!isLocal(name) || !this.installed(name))
      throw new ServiceUnavailableException('Seçilen yerel modelin dosyaları eksik. Yönetimden kurulu bir model seç.');
    if (this.busy) throw new ServiceUnavailableException('Asistan başka bir soruyu yanıtlıyor. Biraz sonra tekrar dene.');
    this.busy = true;
    clearTimeout(this.idle);
    const signal = AbortSignal.any([cancel, AbortSignal.timeout(timeout * 1000)]);
    const started = Date.now();
    let ref: string | null = null;
    let ok = false;
    try {
      await this.start(signal, name);
      ref = this.keyRef;
      const response = await fetch(this.endpoint + '/v1/chat/completions', {
        method: 'POST',
        signal,
        redirect: 'error',
        headers: { 'content-type': 'application/json', authorization: 'Bearer ' + this.token },
        body: JSON.stringify({ model: 'local', ...request }),
      });
      if (response.status === 400)
        throw new ServiceUnavailableException('İçerik işlenemedi. Daha kısa bir metin veya daha küçük bir görsel dene.');
      if (!response.ok) throw new Error('Model yanıt vermedi.');
      const data = (await response.json()) as {
        usage?: { prompt_tokens?: number; completion_tokens?: number };
        choices?: { message?: { content?: string }; finish_reason?: string }[];
      };
      if (data.usage) report?.(data.usage);
      const choice = data.choices?.[0];
      const text = choice?.message?.content?.trim();
      if (!text || choice?.finish_reason === 'length')
        throw new ServiceUnavailableException('Yanıt tamamlanamadı. Soruyu kısaltıp yeniden dene.');
      ok = true;
      return text;
    } catch (e) {
      if (e instanceof ServiceUnavailableException) throw e;
      this.stop();
      throw new ServiceUnavailableException(
        signal.aborted
          ? 'İstek durduruldu veya zaman aşımına uğradı.'
          : 'Yerel model başlatılamadı. Ekran kartı belleğini kontrol edip tekrar dene.',
      );
    } finally {
      await this.record(
        userId,
        ok ? 'basarili' : 'hata',
        ref ?? 'Yerel model',
        AI_TASKS[task] + ' · ' + (Date.now() - started) + ' ms',
      );
      this.busy = false;
      this.idle = setTimeout(this.stop, 180_000);
      this.idle.unref();
    }
  }
}
