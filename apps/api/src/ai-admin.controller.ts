import { Auth, Limit, Me, parse } from './http.js';
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { dayKey, shiftDay } from '@bisoru/core';
import { z } from 'zod';
import type { User } from './generated/prisma/client.js';
import { AiGateway, LOCAL, modelPattern, seal } from './ai-gateway.js';
import { LocalModel, openAiConfigured, isLocal, localNames } from './local-model.service.js';
import { PrismaService } from './prisma.service.js';

const settings = z
  .object({
    keyId: z.union([z.uuid(), z.literal('env')]).nullable(),
    model: z.union([z.enum(localNames), z.string().regex(modelPattern)]),
    maxTokens: z.number().int().min(256).max(8192),
    timeout: z.number().int().min(15).max(300),
  })
  .strict();
const entry = z
  .object({
    name: z
      .string()
      .trim()
      .min(2)
      .max(40)
      .regex(/^[\p{L}\p{N} ._-]+$/u)
      .refine((s) => !/sk-|OPENAI_API_KEY/i.test(s), 'Ad alanına anahtar yazma.'),
    value: z
      .string()
      .trim()
      .regex(/^sk-[A-Za-z0-9_-]{16,510}$/, 'Geçerli bir OpenAI proje anahtarı gir.'),
  })
  .strict();

@Controller('admin/ai')
@Auth('ADMIN')
export class AiAdminController {
  constructor(
    private readonly db: PrismaService,
    private readonly ai: AiGateway,
    private readonly local: LocalModel,
  ) {}

  @Get()
  async dashboard(@Query('days') days = '7') {
    const n = Number(parse(z.enum(['7', '30']), days));
    const start = shiftDay(dayKey(), 1 - n);
    const where = { day: { gte: start } };
    const [config, keys, daily, models, tasks, perKey, latest] = await Promise.all([
      this.ai.settings(),
      this.db.aiCredential.findMany({ select: { id: true, name: true, createdAt: true }, orderBy: { createdAt: 'desc' } }),
      this.db.aiCall.groupBy({ by: ['day', 'success'], where, _count: true, _sum: { elapsed: true, input: true, output: true } }),
      this.db.aiCall.groupBy({ by: ['model', 'success'], where, _count: true, _sum: { elapsed: true, input: true, output: true } }),
      this.db.aiCall.groupBy({ by: ['task'], where, _count: true, orderBy: { _count: { task: 'desc' } } }),
      this.db.aiCall.groupBy({ by: ['keyId'], where, _count: true, _max: { createdAt: true } }),
      this.db.aiCall.findMany({ where, orderBy: { createdAt: 'desc' }, take: 100 }),
    ]);
    const series = Array.from({ length: n }, (_, i) => {
      const day = shiftDay(start, i);
      const counts = daily.filter((d) => d.day === day);
      return { day, ok: counts.find((d) => d.success)?._count ?? 0, failed: counts.find((d) => !d.success)?._count ?? 0 };
    });
    const all: { id: string; name: string; createdAt: Date | null }[] = keys;
    if (openAiConfigured) all.unshift({ id: 'env', name: 'OPENAI_API_KEY', createdAt: null });
    return {
      config,
      ...this.local.keyStatus(config.keyId ? undefined : config.model),
      localModels: localNames.filter((name) => this.local.installed(name)),
      series,
      models,
      tasks,
      latest,
      keys: all.map((k) => {
        const use = perKey.find((g) => g.keyId === k.id);
        return { ...k, calls: use?._count ?? 0, last: use?._max.createdAt ?? null };
      }),
    };
  }

  @Post('keys')
  @Limit(15, 60)
  async add(@Me() user: User, @Body() body: unknown) {
    const { name, value } = parse(entry, body);
    if (value === process.env.OPENAI_API_KEY?.trim()) throw new ConflictException('Anahtar ortamda zaten tanımlı.');
    const id = randomUUID();
    try {
      await this.db.$transaction([
        this.db.aiCredential.create({ data: { id, name, ...seal(id, value) }, select: { id: true } }),
        this.db.auditLog.create({ data: { actorId: user.id, action: 'api.eklendi', target: name } }),
      ]);
    } catch (e) {
      if ((e as { code?: string }).code === 'P2002') throw new ConflictException('Bu ad veya anahtar zaten kayıtlı.');
      throw e;
    }
    return { id };
  }

  @Delete('keys/:id')
  async remove(@Me() user: User, @Param('id') keyId: string) {
    if (keyId === 'env') throw new BadRequestException('Ortam değişkeni yalnızca sunucudan kaldırılabilir.');
    await this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "AiSettings" WHERE "id" = 'tutor' FOR UPDATE`;
      const key = await tx.aiCredential.findUnique({ where: { id: keyId }, select: { name: true } });
      if (!key) throw new NotFoundException('Anahtar bulunamadı.');
      const { count } = await tx.aiSettings.updateMany({ where: { keyId }, data: { keyId: null, model: LOCAL } });
      await tx.aiCredential.delete({ where: { id: keyId } });
      await tx.auditLog.create({
        data: { actorId: user.id, action: 'api.kaldirildi', target: key.name, detail: count ? 'Yerel modele dönüldü' : '' },
      });
    });
    return { ok: true };
  }

  @Post('keys/:id/test')
  @HttpCode(200)
  @Limit(10, 60)
  async test(@Me() user: User, @Param('id') id: string) {
    const models = await this.ai.models(id);
    await this.db.auditLog.create({
      data: { actorId: user.id, action: 'api.test', target: 'OpenAI', detail: 'Model listesine erişildi' },
    });
    return { models };
  }

  @Put('settings')
  @Limit(20, 60)
  async update(@Me() user: User, @Body() body: unknown) {
    const d = parse(settings, body);
    if (isLocal(d.model) !== (d.keyId === null)) throw new BadRequestException('Sağlayıcı ve anahtar uyuşmuyor.');
    if (d.keyId) await this.ai.credential(d.keyId);
    else if (!this.local.installed(d.model)) throw new BadRequestException('Yerel modelin dosyaları eksik. Kurulu bir model seç.');
    await this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "AiSettings" WHERE "id" = 'tutor' FOR UPDATE`;
      if (d.keyId && d.keyId !== 'env' && !(await tx.aiCredential.count({ where: { id: d.keyId } })))
        throw new NotFoundException('Anahtar bulunamadı.');
      await tx.aiSettings.update({ where: { id: 'tutor' }, data: d });
      await tx.auditLog.create({
        data: { actorId: user.id, action: 'api.ayar', target: d.model, detail: d.maxTokens + ' token · ' + d.timeout + ' sn' },
      });
    });
    return { ok: true };
  }
}
