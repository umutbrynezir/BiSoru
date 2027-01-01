import { Awards, AwardsService } from './awards.service.js';
import { BadRequestException, Body, ConflictException, UploadedFile, UseInterceptors, Controller, ForbiddenException, Get, HttpCode, NotFoundException, Param, Post, Query } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { env } from './env.js';
import { registerSchema } from './auth.controller.js';
import { LocalModel, openAiConfigured } from './local-model.service.js';
import { MAX_PDF, StorageService, uploadTmp } from './storage.service.js';
import { z } from 'zod';
import { canAssignRole, dayKey, ROLES, shiftDay, type Role } from '@bisoru/core';
import { Auth, Limit, Me, parse } from './http.js';
import { PrismaService } from './prisma.service.js';
import { createSchema, resourceCard } from './resources.controller.js';
import { SharedService } from './shared.service.js';
import type { User } from './generated/prisma/client.js';

@Controller('takedowns')
export class TakedownController {
  constructor(private readonly db: PrismaService) {}
  @Post() @Limit(5, 3600)
  async create(@Body() body: unknown) {
    const d = parse(z.object({
      name: z.string('Adını yaz.').trim().min(2, 'Adını yaz.').max(120), email: z.email('Geçerli bir e-posta adresi yaz.').max(200),
      url: z.string('İçeriğin adresini yaz.').trim().min(5, 'İçeriğin adresini yaz.').max(500),
      statement: z.string('Başvurunu açıkla.').trim().min(20, 'Hak sahipliğini en az bir cümleyle açıkla.').max(3000),
    }), body);
    const t = await this.db.takedown.create({ data: d });
    return { id: t.id };
  }
}

@Controller('admin') @Auth('MODERATOR')
export class AdminController {
  constructor(private readonly db: PrismaService, private readonly shared: SharedService, private readonly storage: StorageService, private readonly model: LocalModel, private readonly awards: AwardsService) {}

  @Get('overview')
  async overview() {
    const since = shiftDay(dayKey(), -6);
    const [users, active, resources, storage, attempts, threads, reports, pending, takedowns] = await Promise.all([
      this.db.user.count(), this.db.studyDay.groupBy({ by: ['userId'], where: { date: { gte: since } } }), this.db.resource.count(),
      this.db.resource.aggregate({ _sum: { fileSize: true } }), this.db.attempt.count({ where: { status: 'FINISHED' } }), this.db.thread.count({ where: { removedAt: null } }),
      this.db.report.count({ where: { status: 'OPEN' } }), this.db.resource.count({ where: { visibility: 'PENDING' } }), this.db.takedown.count({ where: { status: 'OPEN' } }),
    ]);
    return { users, activeWeek: active.length, resources, storageBytes: storage._sum.fileSize ?? 0, attempts, threads, open: { reports, pending, takedowns } };
  }

  @Get('reports')
  async reports() {
    const items = await this.db.report.findMany({ where: { status: 'OPEN' }, orderBy: { createdAt: 'asc' }, take: 100, include: { reporter: { select: { username: true } } } });
    const ids = items.map((r) => r.targetId);
    const [threads, comments] = await Promise.all([this.db.thread.findMany({ where: { id: { in: ids } } }), this.db.comment.findMany({ where: { id: { in: ids } } })]);
    const text = new Map<string, string>([...threads.map((t) => [t.id, `${t.title}\n${t.body}`] as const), ...comments.map((c) => [c.id, c.body] as const)]);
    return { items: items.map((r) => ({ id: r.id, type: r.targetType, threadId: r.threadId, reason: r.reason, createdAt: r.createdAt, reporter: r.reporter?.username ?? null, content: text.get(r.targetId) ?? '' })) };
  }

  @Post('reports/:id') @HttpCode(200)
  async resolveReport(@Param('id') id: string, @Me() u: User, @Body() body: unknown) {
    const { remove } = parse(z.object({ remove: z.boolean() }), body);
    const r = await this.db.report.findFirst({ where: { id, status: 'OPEN' } });
    if (!r) throw new NotFoundException('Şikâyet bulunamadı.');
    if (remove) {
      const change = { where: { id: r.targetId }, data: { removedAt: new Date() } };
      if (r.targetType === 'thread') await this.db.thread.updateMany(change);
      else { await this.db.comment.updateMany(change); await this.db.thread.updateMany({ where: { acceptedCommentId: r.targetId }, data: { acceptedCommentId: null } }); }
    }
    await this.db.report.updateMany({ where: { targetId: r.targetId, status: 'OPEN' }, data: { status: remove ? 'REMOVED' : 'DISMISSED', resolvedAt: new Date() } });
    await this.shared.audit(u.id, remove ? 'sikayet.kaldirildi' : 'sikayet.reddedildi', r.targetId, r.reason);
    return { ok: true };
  }

  @Get('users') @Auth('ADMIN')
  async users(@Query() query: unknown) {
    const { q, page } = parse(z.object({ q: z.string().trim().max(100).default(''), page: z.coerce.number().int().min(1).max(100000).default(1) }), query);
    const c = { contains: q, mode: 'insensitive' as const };
    const where = { OR: [{ username: c }, { email: c }, { name: c }] };
    const [total, items] = await Promise.all([
      this.db.user.count({ where }),
      this.db.user.findMany({ where, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], skip: (page - 1) * 20, take: 20,
        select: { id: true, name: true, examType: true, username: true, email: true, role: true, bannedAt: true, createdAt: true } }),
    ]);
    return { items, total };
  }

  @Post('users/:id') @HttpCode(200) @Auth('ADMIN')
  async editUser(@Param('id') id: string, @Me() u: User, @Body() body: unknown) {
    const d = parse(z.object({
      ...registerSchema.pick({ name: true, username: true, email: true }).partial().shape,
      examType: registerSchema.shape.examType.removeDefault().optional(),
      role: z.enum(Object.keys(ROLES) as [Role]).optional(), banned: z.boolean().optional(),
    }).strict().refine(v => Object.keys(v).length > 0, 'Değişiklik seç.'), body);
    const t = await this.db.user.findUnique({ where: { id } });
    if (!t) throw new NotFoundException('Kullanıcı bulunamadı.');
    if (u.id === id || !canAssignRole(u.role as Role, t.role as Role, d.role ?? t.role as Role)) throw new ForbiddenException('Bu kullanıcı veya rol üzerinde yetkin yok.');
    const { banned, ...profile } = d;
    const emailChanged = !!d.email && d.email !== t.email;
    try {
      await this.db.$transaction(async tx => {
        const result = await tx.user.updateMany({ where: { id, role: t.role, email: t.email }, data: {
          ...profile, ...(emailChanged && { emailVerifiedAt: null }), ...(banned !== undefined && { bannedAt: banned ? new Date() : null }),
        } });
        if (!result.count) throw new ConflictException('Hesap değişti. Sayfayı yenile.');
        if (banned || (!env.demo && (emailChanged || (d.role && d.role !== t.role)))) await tx.session.deleteMany({ where: { userId: id } });
        if (emailChanged || banned) await tx.emailToken.deleteMany({ where: { userId: id } });
        await tx.auditLog.create({ data: { actorId: u.id, action: banned === undefined ? 'kullanici.duzenlendi' : banned ? 'kullanici.askiya' : 'kullanici.acildi',
          target: id, detail: [t.username, ...Object.keys(profile).filter(k => k !== 'role'), ...(d.role ? [ROLES[d.role]] : [])].join(' · ') } });
      });
    } catch (e) {
      if ((e as { code?: string }).code === 'P2002') throw new ConflictException('Bu kullanıcı adı veya e-posta zaten kullanımda.');
      throw e;
    }
    return { ok: true };
  }

  @Awards() @Post('resources') @Auth('ADMIN') @Limit(60, 3600)
  @UseInterceptors(FileInterceptor('file', { dest: uploadTmp, limits: { fileSize: MAX_PDF } }))
  async publishPdf(@Me() u: User, @UploadedFile() file: Express.Multer.File, @Body() body: unknown) {
    const saved = await this.storage.savePdf(file);
    try {
      const { confirm, ...fields } = parse(createSchema.extend({
        license: z.string('Yayın iznini belirt.').trim().min(10, 'Yayın iznini en az 10 karakterle açıkla.').max(300),
        confirm: z.literal('true', 'Paylaşım hakkını onayla.'),
      }), body);
      const resource = await this.db.$transaction(async tx => {
        const r = await tx.resource.create({ data: { ...fields, ownerId: u.id, visibility: 'PUBLIC', fileKey: saved.key, fileSize: file.size, pageCount: saved.pageCount } });
        await tx.auditLog.create({ data: { actorId: u.id, action: 'kaynak.yayimlandi', target: r.id, detail: r.title } });
        return r;
      });
      return resourceCard(resource, u.id);
    } catch (e) { await this.storage.remove(saved.key); throw e; }
  }

  @Get('resources') @Auth('ADMIN')
  async resources(@Me() u: User, @Query() query: unknown) {
    const { q, page } = parse(z.object({ q: z.string().trim().max(100).default(''), page: z.coerce.number().int().min(1).max(100000).default(1) }), query);
    const where = { visibility: { in: ['PENDING', 'PUBLIC'] }, title: { contains: q, mode: 'insensitive' as const } };
    const [items, total] = await Promise.all([
      this.db.resource.findMany({ where, orderBy: [{ visibility: 'asc' }, { createdAt: 'desc' }, { id: 'desc' }], take: 20, skip: (page - 1) * 20 }),
      this.db.resource.count({ where }),
    ]);
    return { items: items.map((r) => ({ ...resourceCard(r, u.id), managed: !!r.ownerId })), total };
  }

  @Post('resources/:id') @HttpCode(200) @Auth('ADMIN')
  async decide(@Param('id') id: string, @Me() u: User, @Body() body: unknown) {
    const { publish } = parse(z.object({ publish: z.boolean() }), body);
    const r = await this.db.resource.findFirst({ where: { id, visibility: { in: ['PENDING', 'PUBLIC'] } } });
    if (!r) throw new NotFoundException('Kaynak bulunamadı.');
    if (!r.ownerId) throw new BadRequestException('Sistem kaynağı değiştirilemez.');
    if (publish && !r.license) throw new BadRequestException('Lisans bilgisi olmayan kaynak yayımlanamaz.');
    const changed = await this.db.resource.updateMany({ where: { id, visibility:r.visibility }, data: { visibility: publish ? 'PUBLIC' : 'PRIVATE' } });
    if(!changed.count) throw new ConflictException('Kaynağın paylaşım durumu değişti.');
    if (r.ownerId && publish) await this.awards.refresh(r.ownerId);
    if (r.ownerId) await this.shared.notify([r.ownerId], publish ? `Kaynağın yayımlandı: ${r.title}` : `Kaynağın yayında değil: ${r.title}`, `/kaynak/${id}`);
    await this.shared.audit(u.id, publish ? 'kaynak.yayimlandi' : 'kaynak.geri-cekildi', id, r.title);
    return { ok: true };
  }

  @Get('takedowns') @Auth('ADMIN')
  async takedowns() { return { items: await this.db.takedown.findMany({ orderBy: [{ status: 'asc' }, { createdAt: 'asc' }], take: 100 }) }; }

  @Post('takedowns/:id') @HttpCode(200) @Auth('ADMIN')
  async resolveTakedown(@Param('id') id: string, @Me() u: User, @Body() body: unknown) {
    const { accept } = parse(z.object({ accept: z.boolean() }), body);
    const { count } = await this.db.takedown.updateMany({ where: { id, status: 'OPEN' }, data: { status: accept ? 'ACCEPTED' : 'REJECTED', resolvedAt: new Date() } });
    if (!count) throw new NotFoundException('Başvuru bulunamadı.');
    await this.shared.audit(u.id, accept ? 'telif.kabul' : 'telif.red', id);
    return { ok: true };
  }

  @Get('announcements') @Auth('ADMIN')
  async announcements() { return { items: await this.db.announcement.findMany({ orderBy: { createdAt: 'desc' }, take: 20 }) }; }

  @Post('announcements') @Auth('ADMIN')
  async announce(@Me() u: User, @Body() body: unknown) {
    const { text } = parse(z.object({ text: z.string().trim().min(3, 'Duyuru metnini yaz.').max(240, 'Duyuru en fazla 240 karakter olabilir.') }), body);
    const a = await this.db.announcement.create({ data: { text } });
    await this.shared.audit(u.id, 'duyuru.eklendi', a.id, text);
    return a;
  }

  @Post('announcements/:id') @HttpCode(200) @Auth('ADMIN')
  async toggle(@Param('id') id: string, @Body() body: unknown) {
    const { active } = parse(z.object({ active: z.boolean() }), body);
    await this.db.announcement.updateMany({ where: { id }, data: { active } });
    return { ok: true };
  }

  @Get('api-keys') @Auth('ADMIN')
  async keys() {
    const items = await this.db.auditLog.findMany({ where: { action: { startsWith: 'api.' } }, orderBy: { createdAt: 'desc' }, take: 100 });
    const users = await this.db.user.findMany({ where: { id: { in: items.flatMap(i => i.actorId ? [i.actorId] : []) } }, select: { id: true, username: true } });
    const names = new Map(users.map(x => [x.id, x.username]));
    return {
      openAiConfigured, ...this.model.keyStatus(),
      items: items.map(i => ({ id: i.id, action: i.action, target: i.target, detail: i.detail, createdAt: i.createdAt, actor: i.actorId ? names.get(i.actorId) ?? 'silinmiş' : 'sistem' })),
    };
  }

  @Get('logs') @Auth('ADMIN')
  async logs() {
    const items = await this.db.auditLog.findMany({ where: { NOT: { action: { startsWith: 'api.' } } }, orderBy: { createdAt: 'desc' }, take: 200 });
    const users = await this.db.user.findMany({ where: { id: { in: items.map((i) => i.actorId).filter((x) => x !== null) } }, select: { id: true, username: true } });
    const names = new Map(users.map((x) => [x.id, x.username]));
    return { items: items.map((i) => ({ ...i, actor: i.actorId ? names.get(i.actorId) ?? 'silinmiş' : 'sistem' })) };
  }
}
