import { Awards } from './awards.service.js';
import { BadRequestException, Body, Controller, Delete, Get, HttpCode, NotFoundException, Param, Post, Put, Query, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { z } from 'zod';
import { CHOICES, DIFFICULTIES, EXAMS, parseAnswerKey, RESOURCE_KINDS, SUBJECTS } from '@bisoru/core';
import { Auth, Limit, Me, parse } from './http.js';
import { PrismaService } from './prisma.service.js';
import { SharedService } from './shared.service.js';
import { MAX_PDF, StorageService, uploadTmp } from './storage.service.js';
import { ScoringService } from './scoring.service.js';
import type { Prisma, Resource, User } from './generated/prisma/client.js';

const keys = <T extends object>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];
const text = (max: number) => z.string().trim().max(max).optional().transform((v) => v || null);
export const createSchema = z.object({
  title: z.string('Kaynağa bir ad ver.').trim().min(2, 'Kaynağa bir ad ver.').max(140),
  kind: z.enum(keys(RESOURCE_KINDS)).default('SORU_BANKASI'),
  exam: z.enum(EXAMS).default('TYT'),
  subject: z.enum(SUBJECTS).default('Karma'),
  difficulty: z.enum(keys(DIFFICULTIES)).default('ORTA'),
  topic: text(80), publisher: text(80),
  year: z.coerce.number().int().min(1990).max(2100).optional().or(z.literal('').transform(() => undefined)),
});
const keySchema = z.object({
  questionCount: z.number('Soru sayısını yaz.').int().min(1, 'Soru sayısını yaz.').max(300, 'En fazla 300 soru ekleyebilirsin.'),
  choiceCount: z.union([z.literal(4), z.literal(5)]).default(5),
  key: z.string().max(4000).default(''),
  sections: z.array(z.object({
    subject: z.enum(SUBJECTS), topic: text(80),
    from: z.number('Bölüm başlangıcını yaz.').int().min(1), to: z.number('Bölüm bitişini yaz.').int().min(1),
  })).max(40).default([]),
});
const listSchema = z.object({
  scope: z.enum(['library', 'mine', 'community', 'saved']).default('library'),
  q: z.string().trim().max(100).optional(), exam: z.enum(EXAMS).optional(), kind: z.enum(keys(RESOURCE_KINDS)).optional(),
  subject: z.enum(SUBJECTS).optional(), difficulty: z.enum(keys(DIFFICULTIES)).optional(),
  topic: z.string().trim().max(80).optional(), publisher: z.string().trim().max(80).optional(),
  year: z.coerce.number().int().optional(), minQuestions: z.coerce.number().int().optional(),
  progress: z.enum(['none', 'active', 'done']).optional(), page: z.coerce.number().int().min(1).default(1),
});

export const resourceCard = (r: Resource, userId?: string) => ({
  id: r.id, title: r.title, description: r.description, kind: r.kind, exam: r.exam, subject: r.subject, topic: r.topic, difficulty: r.difficulty,
  publisher: r.publisher, year: r.year, visibility: r.visibility, license: r.license, questionCount: r.questionCount, choiceCount: r.choiceCount,
  pageCount: r.pageCount, fileSize: r.fileSize, createdAt: r.createdAt, mine: !!userId && r.ownerId === userId,
});

@Controller('resources')
export class ResourcesController {
  constructor(private readonly db: PrismaService, private readonly shared: SharedService, private readonly storage: StorageService, private readonly scoring: ScoringService) {}

  private async owned(id: string, userId: string) {
    const r = await this.db.resource.findFirst({ where: { id, ownerId: userId } });
    if (!r) throw new NotFoundException('Kaynak bulunamadı.');
    return r;
  }

  @Get()
  async list(@Query() query: unknown, @Me() u?: User) {
    const f = parse(listSchema, query);
    if (['mine','saved'].includes(f.scope) && !u) return { items: [], total: 0 };
    const contains = (v: string) => ({ contains: v, mode: 'insensitive' as const });
    const where: Prisma.ResourceWhereInput = {
      ...(f.scope === 'mine' ? { ownerId: u!.id } : { visibility: 'PUBLIC' }),
      ...(f.scope === 'community' && { ownerId: { not: null } }),
      ...(f.scope === 'saved' && { workspaces: { some: { userId: u!.id, saved: true } } }),
      exam: f.exam, kind: f.kind, subject: f.subject, difficulty: f.difficulty, year: f.year,
      ...(f.topic && { topic: contains(f.topic) }), ...(f.publisher && { publisher: contains(f.publisher) }),
      ...(f.minQuestions && { questionCount: { gte: f.minQuestions } }),
      ...(f.q && { OR: [{ title: contains(f.q) }, { subject: contains(f.q) }, { topic: contains(f.q) }, { publisher: contains(f.q) }, { owner: { username: contains(f.q.replace(/^@/, '')) } }] }),
      ...(u && f.progress && { attempts: f.progress === 'none' ? { none: { userId: u.id } } : { some: { userId: u.id, status: f.progress === 'done' ? 'FINISHED' : 'ACTIVE' } } }),
    };
    const [items, total] = await Promise.all([
      this.db.resource.findMany({ where, orderBy: { createdAt: 'desc' }, take: 24, skip: (f.page - 1) * 24, include: {
        owner: {select:{username:true}}, _count:{select:{attempts:true}},
        workspaces: {where:{userId:u?.id ?? '',saved:true}, select:{saved:true}},
      } }),
      this.db.resource.count({ where }),
    ]);
    return { items: items.map((r) => ({...resourceCard(r, u?.id), author:r.owner?.username ?? null, saved:!!r.workspaces.length, attemptsCount:r._count.attempts})), total };
  }

  @Post() @Auth() @Limit(60, 3600) @UseInterceptors(FileInterceptor('file', { dest: uploadTmp, limits: { fileSize: MAX_PDF } }))
  async create(@Me() u: User, @UploadedFile() file: Express.Multer.File, @Body() body: unknown) {
    const saved = await this.storage.savePdf(file);
    try {
      const d = parse(createSchema, body);
      const sharing = parse(z.object({share:z.literal('true').optional()}),body);
      const permission=sharing.share?parse(z.object({license:z.string().trim().min(10,'Paylaşım iznini en az 10 karakterle açıkla.').max(300),confirm:z.literal('true','Yayın iznini onayla.')}),body):null;
      const r = await this.db.$transaction(async tx=>{
        const row=await tx.resource.create({data:{...d,ownerId:u.id,fileKey:saved.key,fileSize:file.size,pageCount:saved.pageCount,...(permission&&{visibility:'PENDING',license:permission.license})}});
        if(permission)await tx.auditLog.create({data:{actorId:u.id,action:'kaynak.gonderildi',target:row.id,detail:row.title}});
        return row;
      });
      return resourceCard(r,u.id);
    } catch (e) { await this.storage.remove(saved.key); throw e; }
  }

  @Awards() @Put(':id/save') @Auth()
  async save(@Param('id') id:string, @Me() u:User, @Body() body:unknown) {
    const {saved}=parse(z.object({saved:z.boolean()}),body);
    const r=await this.shared.readableResource(id,u);
    if(r.visibility!=='PUBLIC') throw new BadRequestException('Sadece yayındaki kaynaklar kaydedilebilir.');
    await this.db.workspace.upsert({where:{userId_resourceId:{userId:u.id,resourceId:id}},update:{saved},create:{userId:u.id,resourceId:id,saved}});
    return {saved};
  }

  @Post(':id/withdraw') @Auth() @HttpCode(200)
  async withdraw(@Param('id') id:string,@Me() u:User) {
    const result=await this.db.resource.updateMany({where:{id,ownerId:u.id,visibility:{in:['PUBLIC','PENDING']}},data:{visibility:'PRIVATE'}});
    if (!result.count) throw new NotFoundException('Paylaşım bulunamadı.');
    await this.shared.audit(u.id,'kaynak.geri-cekildi',id);
    return {ok:true};
  }

  @Get(':id')
  async detail(@Param('id') id: string, @Me() u?: User) {
    const r = await this.shared.readableResource(id, u);
    const mine = !!u && r.ownerId === u.id;
    const [questions, attempts, solvers, owner, workspace] = await Promise.all([
      this.db.question.findMany({ where: { resourceId: id }, orderBy: { number: 'asc' } }),
      u ? this.db.attempt.findMany({ where: { userId: u.id, resourceId: id }, orderBy: { startedAt: 'desc' }, take: 20 }) : [],
      this.db.attempt.groupBy({ by: ['userId'], where: { resourceId: id } }),
      r.ownerId ? this.db.user.findUnique({where:{id:r.ownerId},select:{username:true}}) : null,
      u ? this.db.workspace.findUnique({where:{userId_resourceId:{userId:u.id,resourceId:id}},select:{saved:true}}) : null,
    ]);
    return {
      ...resourceCard(r, u?.id), author:owner?.username ?? null, saved:workspace?.saved ?? false, attempts, solverCount: solvers.length, hasKey: questions.some((q) => q.answer),
      topics: [...new Set(questions.map((q) => q.topic).filter(Boolean))],
      // Cevap anahtarı yalnızca kaynağın sahibine açılır.
      questions: mine ? questions.map(({ number, answer, subject, topic }) => ({ number, answer, subject, topic })) : undefined,
    };
  }

  /** PDF.js dosyayı parça parça ister. Tek bir büyük kitap yüzlerce istek üretebilir. */
  @Get(':id/file') @Limit(6000, 60)
  async file(@Param('id') id: string, @Res() res: Response, @Me() u?: User) {
    this.storage.send(res, (await this.shared.readableResource(id, u)).fileKey, 'private');
  }

  @Awards() @Put(':id/key') @Auth()
  async setKey(@Param('id') id: string, @Me() u: User, @Body() body: unknown) {
    const r = await this.owned(id, u.id);
    const d = parse(keySchema, body);
    const key = parseAnswerKey(d.key);
    if (d.key.trim() && !key.size) throw new BadRequestException({ message: 'Cevap anahtarı okunamadı. Örnek: ABCDE veya 1-A 2-B.', field: 'key' });
    const extra = Math.max(0, ...key.keys());
    if (extra > d.questionCount) throw new BadRequestException({ message: `Anahtarda ${extra} soru var ama soru sayısı ${d.questionCount}.`, field: 'key' });
    if ([...key.values()].some((c) => c && CHOICES.indexOf(c) >= d.choiceCount)) throw new BadRequestException({ message: 'Dört seçenekli testte E cevabı olamaz.', field: 'key' });
    for (const s of d.sections) if (s.from > s.to || s.to > d.questionCount) throw new BadRequestException({ message: `${s.subject} bölümünün soru aralığı geçersiz.`, field: 'sections' });
    const pages = new Map((await this.db.question.findMany({ where: { resourceId: id } })).map((q) => [q.number, q]));
    const data = Array.from({ length: d.questionCount }, (_, i) => {
      const number = i + 1;
      const s = d.sections.find((x) => number >= x.from && number <= x.to);
      return { resourceId: id, number, answer: key.get(number) ?? null, subject: s?.subject ?? r.subject, topic: s?.topic ?? r.topic, page: pages.get(number)?.page ?? null,explanation:pages.get(number)?.answer===key.get(number)?pages.get(number)?.explanation:null };
    });
    await this.db.$transaction([
      this.db.question.deleteMany({ where: { resourceId: id } }),
      this.db.question.createMany({ data }),
      this.db.resource.update({ where: { id }, data: { questionCount: d.questionCount, choiceCount: d.choiceCount } }),
    ]);
    // Anahtar testten sonra eklenmişse kullanıcının bitmiş denemeleri yeniden puanlanır.
    for (const a of await this.db.attempt.findMany({ where: { resourceId: id, userId: u.id, status: 'FINISHED' } })) await this.scoring.score(a.id, true);
    return { ok: true };
  }

  @Awards() @Post(':id/submit') @HttpCode(200) @Auth() @Limit(20, 3600)
  async submit(@Param('id') id: string, @Me() u: User, @Body() body: unknown) {
    const r = await this.owned(id, u.id);
    const d = parse(z.object({ license: z.string('Paylaşım iznini açıkla.').trim().min(10, 'Paylaşım iznini açıkla: içeriği kim üretti, hangi lisansla?').max(300), confirm: z.literal(true, 'Paylaşım hakkın olduğunu onayla.') }), body);
    if (r.visibility !== 'PRIVATE') throw new BadRequestException('Bu kaynak zaten gönderilmiş.');
    await this.db.resource.update({ where: { id, visibility:'PRIVATE' }, data: { visibility: 'PENDING', license: d.license } });
    await this.shared.audit(u.id, 'kaynak.gonderildi', id, r.title);
    return { ok: true };
  }

  @Delete(':id') @Auth()
  async remove(@Param('id') id: string, @Me() u: User) {
    const r = await this.owned(id, u.id);
    if (r.visibility === 'PUBLIC') throw new BadRequestException('Yayındaki kaynağı silmek için telif ve kaldırma formunu kullan.');
    await this.db.resource.delete({ where: { id } });
    await this.storage.remove(r.fileKey);
    return { ok: true };
  }
}
