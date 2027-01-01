import { Awards } from './awards.service.js';
import { BadRequestException, Body, ConflictException, Controller, Get, HttpCode, NotFoundException, Param, ParseIntPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { z } from 'zod';
import { dayKey, CHOICES, nextReview, scoreAttempt } from '@bisoru/core';
import { Auth, Me, parse } from './http.js';
import { PrismaService } from './prisma.service.js';
import { resourceCard } from './resources.controller.js';
import { ScoringService } from './scoring.service.js';
import { SharedService } from './shared.service.js';
import type { Prisma, User } from './generated/prisma/client.js';

const num = z.number().min(-1e5).max(1e5);
const base = { id: z.string().max(40), c: z.string().regex(/^#[0-9a-fA-F]{6}$/) };
const box = { x1: num, y1: num, x2: num, y2: num, w: z.number().min(0.1).max(100) };
const shape = z.discriminatedUnion('t', [
  ...(['pen', 'hl'] as const).map((t) => z.object({ ...base, t: z.literal(t), w: z.number().min(0.1).max(100), p: z.array(num).min(2).max(20_000) })),
  ...(['line', 'arrow', 'rect', 'ellipse'] as const).map((t) => z.object({ ...base, t: z.literal(t), ...box })),
  z.object({ ...base, t: z.literal('text'), s: z.number().min(4).max(100), x: num, y: num, text: z.string().max(4000) }),
] as unknown as [z.ZodObject<{ t: z.ZodLiteral<string> }>, ...z.ZodObject<{ t: z.ZodLiteral<string> }>[]]);

const saveSchema = z.object({
  elapsedSec: z.number().int().min(0).max(864_000),
  answers: z.array(z.object({
    number: z.number().int().min(1).max(300), choice: z.enum(CHOICES).nullable(), flagged: z.boolean(),
    seconds: z.number().int().min(0).max(864_000), page: z.number().int().min(1).nullable(),
  })).max(300),
});

@Controller() @Auth()
export class SolveController {
  constructor(private readonly db: PrismaService, private readonly shared: SharedService, private readonly scoring: ScoringService) {}

  @Get('solve/:id')
  async open(@Param('id') id: string, @Me() u: User) {
    const r = await this.shared.readableResource(id, u);
    const where = { userId_resourceId: { userId: u.id, resourceId: id } };
    const workspace = await this.db.workspace.upsert({ where, create: { userId: u.id, resourceId: id }, update: {} });
    const [annotations, attempt, questions, threads] = await Promise.all([
      this.db.annotation.findMany({ where: { userId: u.id, resourceId: id }, select: { page: true, shapes: true } }),
      this.db.attempt.findFirst({ where: { userId: u.id, resourceId: id, status: 'ACTIVE' }, include: { answers: true }, orderBy: { startedAt: 'desc' } }),
      this.db.question.findMany({ where: { resourceId: id }, orderBy: { number: 'asc' }, select: { number: true, subject: true, page: true, answer: true } }),
      this.db.thread.findMany({
        where: { resourceId: id, removedAt: null, ...(r.visibility === 'PUBLIC' ? {} : { authorId: u.id }) },
        select: { id: true, title: true, page: true, questionNumber: true, acceptedCommentId: true, authorId: true, _count: { select: { comments: { where: { removedAt: null } } } } },
        orderBy: { createdAt: 'desc' }, take: 100,
      }),
    ]);
    return {
      resource: resourceCard(r, u.id), workspace, annotations, attempt, hasKey: questions.some((q) => q.answer),
      questions: questions.map(({ number, subject, page }) => ({ number, subject, page })),
      threads: threads.map((t) => ({ id: t.id, title: t.title, page: t.page, questionNumber: t.questionNumber, solved: !!t.acceptedCommentId, replies: t._count.comments, mine: t.authorId === u.id })),
    };
  }

  @Put('solve/:id/workspace')
  async workspace(@Param('id') id: string, @Me() u: User, @Body() body: unknown) {
    const r = await this.shared.readableResource(id, u);
    const page = z.number().int().min(1).max(r.pageCount);
    const d = parse(z.object({ lastPage: page, bookmarks: z.array(page).max(1000) }), body);
    await this.db.workspace.upsert({ where: { userId_resourceId: { userId: u.id, resourceId: id } }, create: { userId: u.id, resourceId: id, ...d }, update: d });
    return { ok: true };
  }

  @Put('solve/:id/annotations/:page')
  async annotate(@Param('id') id: string, @Param('page', ParseIntPipe) page: number, @Me() u: User, @Body() body: unknown) {
    const r = await this.shared.readableResource(id, u);
    if (page < 1 || page > r.pageCount) throw new BadRequestException('Sayfa bulunamadı.');
    const { shapes } = parse(z.object({ shapes: z.array(shape).max(5000) }), body);
    const where = { userId_resourceId_page: { userId: u.id, resourceId: id, page } };
    if (shapes.length) await this.db.annotation.upsert({ where, create: { userId: u.id, resourceId: id, page, shapes }, update: { shapes } });
    else await this.db.annotation.deleteMany({ where: { userId: u.id, resourceId: id, page } });
    return { ok: true };
  }

  @Post('solve/:id/attempts')
  async start(@Param('id') id: string, @Me() u: User, @Body() body: unknown) {
    const r = await this.shared.readableResource(id, u);
    const d = parse(z.object({ limitSec: z.number().int().min(60, 'Süre en az 1 dakika olmalı.').max(36_000, 'Süre en fazla 600 dakika olabilir.').nullable().default(null) }), body);
    if (!r.questionCount) throw new BadRequestException('Önce soru sayısını gir.');
    const active = await this.db.attempt.findFirst({ where: { userId: u.id, resourceId: id, status: 'ACTIVE' }, include: { answers: true } });
    return active ?? this.db.attempt.create({ data: { userId: u.id, resourceId: id, limitSec: d.limitSec }, include: { answers: true } });
  }

  private async active(id: string, userId: string, tx:Prisma.TransactionClient) {
    await tx.$queryRaw`SELECT id FROM "Attempt" WHERE id=${id} AND "userId"=${userId} FOR UPDATE`;
    const a = await tx.attempt.findFirst({ where: { id, userId }, include: { answers: true, resource: { select: { questionCount: true, choiceCount: true } } } });
    if (!a) throw new NotFoundException('Deneme bulunamadı.');
    if (a.status !== 'ACTIVE') throw new ConflictException('Bu test bitirilmiş.');
    return a;
  }

  @Awards() @Put('attempts/:id')
  async save(@Param('id') id: string, @Me() u: User, @Body() body: unknown) {
    const d = parse(saveSchema, body);
    return this.db.$transaction(async tx=>{
    const a = await this.active(id, u.id,tx);
    const known = new Map(a.answers.map((x) => [x.number, x]));
    const now = new Date();
    const keys:string[]=[];
    for (const x of new Map(d.answers.map(x=>[x.number,x])).values()) {
      if (x.number > a.resource.questionCount || (x.choice && CHOICES.indexOf(x.choice) >= a.resource.choiceCount)) throw new BadRequestException('Cevap bu teste uymuyor.');
      const prev = known.get(x.number);
      if (prev && prev.choice === x.choice && prev.flagged === x.flagged && prev.seconds >= x.seconds && prev.page === x.page) continue;
      const first = !!x.choice && !prev?.answeredAt;
      if (first) keys.push('attempt:'+id+':'+x.number);
      const data = { choice: x.choice, flagged: x.flagged, page: x.page, seconds: Math.max(x.seconds, prev?.seconds ?? 0), ...(first && { answeredAt: now }) };
      await tx.attemptAnswer.upsert({ where: { attemptId_number: { attemptId: id, number: x.number } }, create: { attemptId: id, number: x.number, ...data }, update: data });
    }
    // Çalışma süresi, son kayıttan bu yana geçen gerçek süreyi aşamaz.
    const wall = Math.ceil((now.getTime() - a.savedAt.getTime()) / 1000) + 2;
    const delta = Math.max(0, Math.min(d.elapsedSec - a.elapsedSec, wall));
    await tx.attempt.update({ where: { id }, data: { elapsedSec: Math.max(a.elapsedSec, d.elapsedSec), savedAt: now } });
    const answerXp=await this.shared.addStudy(u.id, delta, keys,tx,dayKey(now));
    return { ok: true,answerXp };
    },{timeout:20000});
  }

  @Awards() @Post('attempts/:id/finish') @HttpCode(200)
  async finish(@Param('id') id: string, @Me() u: User, @Body() body: unknown) {
    const { includeBlank } = parse(z.object({ includeBlank: z.boolean().default(true) }), body);
    const { count } = await this.db.attempt.updateMany({ where: { id, userId: u.id, status: 'ACTIVE' }, data: { status: 'FINISHED', finishedAt: new Date() } });
    if (count) await this.scoring.score(id, includeBlank);
    else if (!(await this.db.attempt.count({ where: { id, userId: u.id } }))) throw new NotFoundException('Deneme bulunamadı.');
    return { id };
  }

  @Get('attempts/:id')
  async result(@Param('id') id: string, @Me() u: User) {
    const a = await this.db.attempt.findFirst({ where: { id, userId: u.id, status: 'FINISHED' }, include: { answers: true, resource: { include: { questions: { orderBy: { number: 'asc' } } } } } });
    if (!a) throw new NotFoundException('Sonuç bulunamadı.');
    const { questions, ...resource } = a.resource;
    const s = scoreAttempt(questions, a.answers, resource.choiceCount);
    const given = new Map(a.answers.map((x) => [x.number, x]));
    return {
      id, startedAt: a.startedAt, finishedAt: a.finishedAt, elapsedSec: a.elapsedSec, limitSec: a.limitSec, scored: a.scored,
      resource: resourceCard(resource, u.id), correct: s.correct, wrong: s.wrong, blank: s.blank, net: s.net, subjects: s.subjects, topics: s.topics,
      items: questions.map((q) => ({ number: q.number, subject: q.subject, topic: q.topic, explanation:q.explanation, answer: q.answer, choice: given.get(q.number)?.choice ?? null, flagged: given.get(q.number)?.flagged ?? false, seconds: given.get(q.number)?.seconds ?? 0, page: q.page ?? given.get(q.number)?.page ?? null, outcome: s.outcomes[q.number] })),
    };
  }

  @Get('mistakes')
  async mistakes(@Me() u: User, @Query('learned') learned?: string) {
    const items = await this.db.mistake.findMany({
      where: { userId: u.id, learnedAt: learned === '1' ? { not: null } : null },
      include: { resource: { select: { title: true, choiceCount: true } } }, orderBy: [{ dueAt: 'asc' }, { number: 'asc' }], take: 1000,
    });
    const now = Date.now();
    return { items: items.map((m) => ({ ...m, due: m.dueAt.getTime() <= now })) };
  }

  @Awards() @Patch('mistakes/:id')
  async editMistake(@Param('id') id: string, @Me() u: User, @Body() body: unknown) {
    const d = parse(z.object({ note: z.string().max(2000, 'Not en fazla 2000 karakter olabilir.').optional(), learned: z.boolean().optional() }), body);
    const { count } = await this.db.mistake.updateMany({ where: { id, userId: u.id }, data: { note: d.note, ...(d.learned !== undefined && (d.learned ? { learnedAt: new Date() } : { learnedAt: null, box: 0, dueAt: new Date() })) } });
    if (!count) throw new NotFoundException('Kayıt bulunamadı.');
    return { ok: true };
  }

  @Awards() @Post('mistakes/:id/review') @HttpCode(200)
  async review(@Param('id') id: string, @Me() u: User, @Body() body: unknown) {
    const { choice } = parse(z.object({ choice: z.enum(CHOICES) }), body);
    const m = await this.db.mistake.findFirst({ where: { id, userId: u.id } });
    const q = m && (await this.db.question.findUnique({ where: { resourceId_number: { resourceId: m.resourceId, number: m.number } } }));
    if (!m || !q?.answer) throw new NotFoundException('Bu sorunun cevabı artık kayıtlı değil.');
    const correct = q.answer === choice;
    const next = nextReview(m.box, correct);
    const date=dayKey();
    const answerXp=await this.db.$transaction(async tx=>{
    await tx.mistake.update({ where: { id }, data: { box: next.box, dueAt: next.dueAt, learnedAt: next.learned ? new Date() : null, lastChoice: choice, ...(!correct && { wrongCount: { increment: 1 } }) } });
    return this.shared.addStudy(u.id,0,['review:'+m.resourceId+':'+m.number+':'+date],tx,date);
    });
    return { answerXp,correct, answer: q.answer, dueAt: next.dueAt, learned: next.learned };
  }
}
