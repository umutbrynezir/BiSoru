import { colab } from './colab.js';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { SharedService } from './shared.service.js';
import { AI_TASKS, type AiTask } from '@bisoru/core';

export const openAiConfigured = Boolean(process.env.OPENAI_API_KEY?.trim());
export const localNames = ['Qwen3.5-4B', 'Qwen3.5-9B'] as const;
export type LocalName = (typeof localNames)[number];
export const isLocal = (name: string): name is LocalName => localNames.some((local) => local === name);
@Injectable()
export class LocalModel {
  constructor(private readonly shared: SharedService) {}

  keyStatus(name?: string) {
    return { installed: name ? this.installed(name) : localNames.some((id) => this.installed(id)), localRef: null };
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
  installed(name: string = 'Qwen3.5-9B') {
    return name === 'Qwen3.5-9B';
  }
  async generate(
    request: object,
    cancel: AbortSignal,
    userId: string,
    task: AiTask,
    timeout = 120,
    report?: (usage: { prompt_tokens?: number; completion_tokens?: number }) => void,
    name: string = 'Qwen3.5-9B',
  ): Promise<string> {
    if (!this.installed(name)) throw new ServiceUnavailableException('Colab için Qwen3.5-9B seç.');
    const start = Date.now();
    let ok = false;
    try {
      const result = await colab(userId, request, cancel);
      report?.({ prompt_tokens: result.prompt_tokens, completion_tokens: result.completion_tokens });
      ok = true;
      return result.content;
    } finally {
      await this.record(userId, ok ? 'basarili' : 'hata', 'Colab · ' + name, AI_TASKS[task] + ' · ' + (Date.now() - start) + ' ms');
    }
  }
}
