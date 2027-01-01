import { Awards, AwardsService } from './awards.service.js';
import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, HttpCode, NotFoundException, Param, Post, Query, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { z } from 'zod';
import { extractMentions, FORUM_CATEGORIES, hasRole, REPUTATION, voteReputation } from '@bisoru/core';
import { env } from './env.js';
import { Auth, Limit, Me, parse } from './http.js';
import { PrismaService } from './prisma.service.js';
import { SharedService } from './shared.service.js';
import { MAX_IMAGE, StorageService, uploadTmp } from './storage.service.js';
import type { Prisma, User } from './generated/prisma/client.js';

const category = z.enum(Object.keys(FORUM_CATEGORIES) as [keyof typeof FORUM_CATEGORIES]);
const body = z.string('Bir şeyler yaz.').trim().min(2, 'Bir şeyler yaz.').max(10_000, 'Metin en fazla 10.000 karakter olabilir.');
const optInt = z.coerce.number().int().min(1).optional();
const threadSchema = z.object({
  category, title: z.string('Bir başlık yaz.').trim().min(5, 'Başlık en az 5 karakter olmalı.').max(160, 'Başlık en fazla 160 karakter olabilir.'), body,
  resourceId: z.string().optional(), page: optInt, questionNumber: optInt, rights: z.string().optional(),
});
const authorSelect = { select: { id: true, username: true, role: true, reputation: true, avatarKey: true } } as const;
type Author = { id: string; username: string; role: string; reputation: number; avatarKey: string | null } | null;
const author = (a: Author) => a && { username: a.username, role: a.role, reputation: a.reputation, avatar: a.avatarKey ? `/api/images/${a.avatarKey.slice(4)}` : null };

@Controller('forum')
export class ForumController {
  constructor(private readonly db: PrismaService, private readonly shared: SharedService, private readonly storage: StorageService, private readonly awards: AwardsService) {}

  /** E-posta gönderimi açıksa spam'i azaltmak için doğrulanmış adres aranır. */
  private canPost(u: User) {
    if (env.smtpUrl && !u.emailVerifiedAt) throw new ForbiddenException('Yazmadan önce e-posta adresini doğrula.');
  }
  private async mentions(text: string, from: User, link: string, skip: string[]) {
    const names = extractMentions(text);
    if (!names.length) return [];
    const users = await this.db.user.findMany({ where: { username: { in: names }, id: { notIn: [from.id, ...skip] } }, select: { id: true } });
    await this.shared.notify(users.map((x) => x.id), `@${from.username} senden bahsetti`, link);
    return users.map((x) => x.id);
  }

  @Get('threads')
  async list(@Query() query: unknown, @Me() u?: User) {
    const f = parse(z.object({
      category: category.optional(), q: z.string().trim().max(100).optional(),
      sort: z.enum(['active', 'new', 'top', 'unsolved', 'following']).default('active'),
      status: z.enum(['solved', 'unsolved', 'unanswered']).optional(),
      scope: z.enum(['following', 'mine']).optional(), image: z.literal('1').optional(),
      page: z.coerce.number().int().min(1).max(1000000).default(1),
    }), query);
    // Eski forum bağlantılarında filtreler de sort ile gönderiliyordu.
    const status = f.status ?? (f.sort === 'unsolved' ? 'unsolved' : undefined);
    const scope = f.scope ?? (f.sort === 'following' ? 'following' : undefined);
    const visible = { removedAt: null };
    const filters: Prisma.ThreadWhereInput = {
      ...visible,
      ...(f.q && { OR: [
        { title: { contains: f.q, mode: 'insensitive' } },
        { body: { contains: f.q, mode: 'insensitive' } },
        { author: { username: { contains: f.q.replace(/^@/, '') || f.q, mode: 'insensitive' } } },
      ] }),
      ...(status === 'unanswered' && { comments: { none: visible } }),
      ...(status === 'solved' && { acceptedCommentId: { not: null } }),
      ...(status === 'unsolved' && { acceptedCommentId: null }),
      ...(scope === 'following' && { follows: { some: { userId: u?.id ?? '' } } }),
      ...(scope === 'mine' && { authorId: u?.id ?? '' }),
      ...(f.image && { imageKey: { not: null } }),
    };
    const orderBy: Prisma.ThreadOrderByWithRelationInput[] = [
      ...(f.sort === 'top' ? [{ score: 'desc' as const }] : []),
      f.sort === 'active' || f.sort === 'following' || f.sort === 'unsolved' ? { lastActivityAt: 'desc' } : { createdAt: 'desc' },
      { id: 'asc' },
    ];
    const [items, groups] = await Promise.all([
      this.db.thread.findMany({
        where: { ...filters, category: f.category }, take: 20, skip: (f.page - 1) * 20, orderBy,
        include: {
          author: authorSelect, _count: { select: { comments: { where: visible } } },
          follows: { where: { userId: u?.id ?? '' }, select: { threadId: true } },
        },
      }),
      this.db.thread.groupBy({ by: ['category'], where: filters, _count: true }),
    ]);
    const counts = Object.fromEntries(groups.map((g) => [g.category, g._count]));
    const total = f.category ? counts[f.category] ?? 0 : groups.reduce((sum, g) => sum + g._count, 0);
    return { total, counts, items: items.map((t) => ({
      id: t.id, title: t.title, excerpt: t.body.slice(0, 200), category: t.category, score: t.score,
      solved: !!t.acceptedCommentId, hasImage: !!t.imageKey, replies: t._count.comments,
      createdAt: t.createdAt, lastActivityAt: t.lastActivityAt, author: author(t.author),
      following: !!t.follows.length, official: t.id.startsWith('bisoru-'),
    })) };
  }

  @Awards() @Post('threads') @Auth() @Limit(20, 3600) @UseInterceptors(FileInterceptor('file', { dest: uploadTmp, limits: { fileSize: MAX_IMAGE } }))
  async create(@Me() u: User, @Body() input: unknown, @UploadedFile() file?: Express.Multer.File) {
    const imageKey = file ? await this.storage.saveImage(file) : null;
    try {
      this.canPost(u);
      const { rights, ...d } = parse(threadSchema, input);
      if (imageKey && rights !== 'true') throw new BadRequestException('Görseli paylaşmaya hakkın olduğunu onayla.');
      if (d.resourceId) await this.shared.readableResource(d.resourceId, u);
      const t = await this.db.thread.create({ data: { ...d, imageKey, authorId: u.id, follows: { create: { userId: u.id } } } });
      await this.mentions(d.body, u, `/forum/${t.id}`, []);
      return { id: t.id };
    } catch (e) { await this.storage.remove(imageKey); throw e; }
  }

  @Get('threads/:id')
  async thread(@Param('id') id: string, @Me() u?: User) {
    const t = await this.db.thread.findFirst({ where: { id, removedAt: null }, include: { author: authorSelect, resource: { select: { id: true, title: true, visibility: true, ownerId: true } }, comments: { include: { author: authorSelect }, orderBy: [{ score: 'desc' }, { createdAt: 'asc' }] } } });
    if (!t) throw new NotFoundException('Konu bulunamadı.');
    const votes = u ? await this.db.vote.findMany({ where: { userId: u.id, targetId: { in: [id, ...t.comments.map((c) => c.id)] } } }) : [];
    const my = new Map(votes.map((v) => [v.targetId, v.value]));
    const following = u ? !!(await this.db.follow.findUnique({ where: { userId_threadId: { userId: u.id, threadId: id } } })) : false;
    const r = t.resource;
    return {
      id: t.id, title: t.title, body: t.body, category: t.category, score: t.score, createdAt: t.createdAt, image: t.imageKey ? `/api/images/${t.imageKey.slice(4)}` : null,
      author: author(t.author), official: t.id.startsWith('bisoru-'), mine: !!u && t.authorId === u.id, canModerate: hasRole(u?.role, 'MODERATOR'), acceptedCommentId: t.acceptedCommentId, following, myVote: my.get(id) ?? 0,
      // Özel bir PDF'in adı başkalarına gösterilmez.
      source: r && (r.visibility === 'PUBLIC' || r.ownerId === u?.id) ? { id: r.id, title: r.title, page: t.page, questionNumber: t.questionNumber } : null,
      comments: t.comments.map((c) => ({ id: c.id, parentId: c.parentId, removed: !!c.removedAt, body: c.removedAt ? '' : c.body, score: c.score, createdAt: c.createdAt, author: c.removedAt ? null : author(c.author), mine: !!u && c.authorId === u.id, myVote: my.get(c.id) ?? 0 })),
    };
  }

  @Awards() @Post('threads/:id/comments') @Auth() @Limit(60, 3600)
  async comment(@Param('id') threadId: string, @Me() u: User, @Body() input: unknown) {
    this.canPost(u);
    const d = parse(z.object({ body, parentId: z.string().nullable().default(null) }), input);
    const t = await this.db.thread.findFirst({ where: { id: threadId, removedAt: null }, include: { follows: true } });
    if (!t) throw new NotFoundException('Konu bulunamadı.');
    if (d.parentId && !(await this.db.comment.count({ where: { id: d.parentId, threadId } }))) throw new BadRequestException('Yanıtladığın yorum bulunamadı.');
    const c = await this.db.comment.create({ data: { threadId, authorId: u.id, ...d } });
    await this.db.thread.update({ where: { id: threadId }, data: { lastActivityAt: new Date() } });
    const link = `/forum/${threadId}#${c.id}`;
    const told = await this.mentions(d.body, u, link, []);
    await this.shared.notify(t.follows.map((f) => f.userId).filter((x) => x !== u.id && !told.includes(x)), `@${u.username} yanıtladı: ${t.title}`, link);
    return { id: c.id };
  }

  @Post('vote') @HttpCode(200) @Auth() @Limit(120, 600)
  async vote(@Me() u: User, @Body() input: unknown) {
    const d = parse(z.object({ type: z.enum(['thread', 'comment']), id: z.string(), value: z.union([z.literal(-1), z.literal(0), z.literal(1)]) }), input);
    return this.db.$transaction(async (tx) => {
      const target = d.type === 'thread' ? await tx.thread.findFirst({ where: { id: d.id, removedAt: null } }) : await tx.comment.findFirst({ where: { id: d.id, removedAt: null } });
      if (!target) throw new NotFoundException('İçerik bulunamadı.');
      if (target.authorId === u.id) throw new BadRequestException('Kendi yazına oy veremezsin.');
      const key = { userId_targetType_targetId: { userId: u.id, targetType: d.type, targetId: d.id } };
      const prev = (await tx.vote.findUnique({ where: key }))?.value ?? 0;
      if (prev === d.value) return { score: target.score };
      await tx.vote.upsert({ where: key, create: { userId: u.id, targetType: d.type, targetId: d.id, value: d.value }, update: { value: d.value } });
      const change = { where: { id: d.id }, data: { score: { increment: d.value - prev } } };
      const { score } = d.type === 'thread' ? await tx.thread.update(change) : await tx.comment.update(change);
      if (target.authorId) await tx.user.update({ where: { id: target.authorId }, data: { reputation: { increment: voteReputation(d.type, d.value) - voteReputation(d.type, prev) } } });
      return { score };
    });
  }

  @Post('threads/:id/accept') @HttpCode(200) @Auth()
  async accept(@Param('id') id: string, @Me() u: User, @Body() input: unknown) {
    const { commentId } = parse(z.object({ commentId: z.string().nullable() }), input);
    const t = await this.db.thread.findFirst({ where: { id, removedAt: null } });
    if (!t) throw new NotFoundException('Konu bulunamadı.');
    if (t.authorId !== u.id) throw new ForbiddenException('En iyi cevabı yalnızca konuyu açan seçebilir.');
    if (t.acceptedCommentId === commentId) return { ok: true };
    const next = commentId ? await this.db.comment.findFirst({ where: { id: commentId, threadId: id, removedAt: null } }) : null;
    if (commentId && !next) throw new NotFoundException('Cevap bulunamadı.');
    const prev = t.acceptedCommentId ? await this.db.comment.findUnique({ where: { id: t.acceptedCommentId } }) : null;
    await this.db.$transaction(async (tx) => {
      const { count } = await tx.thread.updateMany({ where: { id, acceptedCommentId: t.acceptedCommentId }, data: { acceptedCommentId: commentId } });
      if (!count) return;
      const move = async (userId: string | null | undefined, by: number) => { if (userId && userId !== u.id) await tx.user.update({ where: { id: userId }, data: { reputation: { increment: by } } }); };
      await move(prev?.authorId, -REPUTATION.accepted);
      await move(next?.authorId, REPUTATION.accepted);
    });
    if (next?.authorId && next.authorId !== u.id) await this.awards.refresh(next.authorId);
    if (next?.authorId && next.authorId !== u.id) await this.shared.notify([next.authorId], `Cevabın en iyi seçildi: ${t.title}`, `/forum/${id}#${next.id}`);
    return { ok: true };
  }

  @Post('threads/:id/follow') @HttpCode(200) @Auth()
  async follow(@Param('id') threadId: string, @Me() u: User, @Body() input: unknown) {
    const { on } = parse(z.object({ on: z.boolean() }), input);
    if (!(await this.db.thread.count({ where: { id: threadId, removedAt: null } }))) throw new NotFoundException('Konu bulunamadı.');
    if (on) await this.db.follow.createMany({ data: [{ userId: u.id, threadId }], skipDuplicates: true });
    else await this.db.follow.deleteMany({ where: { userId: u.id, threadId } });
    return { following: on };
  }

  @Delete(':type/:id') @Auth()
  async remove(@Param('type') type: string, @Param('id') id: string, @Me() u: User) {
    if (type !== 'threads' && type !== 'comments') throw new NotFoundException();
    const item = type === 'threads' ? await this.db.thread.findUnique({ where: { id } }) : await this.db.comment.findUnique({ where: { id } });
    if (!item || item.removedAt) throw new NotFoundException('İçerik bulunamadı.');
    if (item.authorId !== u.id && !hasRole(u.role, 'MODERATOR')) throw new ForbiddenException('Bu içeriği silemezsin.');
    const change = { where: { id }, data: { removedAt: new Date() } };
    if (type === 'threads') await this.db.thread.update(change);
    else { await this.db.comment.update(change); await this.db.thread.updateMany({ where: { acceptedCommentId: id }, data: { acceptedCommentId: null } }); }
    if (item.authorId !== u.id) await this.shared.audit(u.id, 'forum.kaldirildi', id, type);
    return { ok: true };
  }

  @Post('report') @HttpCode(200) @Auth() @Limit(20, 3600)
  async report(@Me() u: User, @Body() input: unknown) {
    const d = parse(z.object({ type: z.enum(['thread', 'comment']), id: z.string(), reason: z.string('Nedenini yaz.').trim().min(5, 'Nedenini birkaç kelimeyle açıkla.').max(500) }), input);
    const threadId = d.type === 'thread' ? (await this.db.thread.findUnique({ where: { id: d.id } }))?.id : (await this.db.comment.findUnique({ where: { id: d.id } }))?.threadId;
    if (!threadId) throw new NotFoundException('İçerik bulunamadı.');
    if (!(await this.db.report.count({ where: { reporterId: u.id, targetId: d.id, status: 'OPEN' } }))) await this.db.report.create({ data: { reporterId: u.id, targetType: d.type, targetId: d.id, threadId, reason: d.reason } });
    return { ok: true };
  }

  @Get('notifications') @Auth()
  async notifications(@Me() u: User) {
    const [items, unread] = await Promise.all([
      this.db.notification.findMany({ where: { userId: u.id }, orderBy: { createdAt: 'desc' }, take: 30 }),
      this.db.notification.count({ where: { userId: u.id, readAt: null } }),
    ]);
    return { items, unread };
  }
  @Post('notifications/read') @HttpCode(200) @Auth()
  async read(@Me() u: User) { await this.db.notification.updateMany({ where: { userId: u.id, readAt: null }, data: { readAt: new Date() } }); return { ok: true }; }
}
