import { BadRequestException, Body, ConflictException, Controller, Delete, Get, HttpCode, NotFoundException, Param, Patch, Post, Req, Res, UnauthorizedException, UploadedFile, UseGuards, UseInterceptors, type ExecutionContext } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { z } from 'zod';
import { EXAMS } from '@bisoru/core';
import { unlockDemo, lockDemo } from './demo-access.js';
import { env } from './env.js';
import { Auth, Limit, Me, parse, type AuthedRequest } from './http.js';
import { PrismaService } from './prisma.service.js';
import { MAX_IMAGE, StorageService, uploadTmp } from './storage.service.js';
import { SharedService } from './shared.service.js';
import type { User } from './generated/prisma/client.js';

const kdf = promisify(scrypt) as (p: string, s: Buffer, n: number, o: object) => Promise<Buffer>;
const COST = { N: 32768, r: 8, p: 2, maxmem: 128 * 1024 * 1024 };
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${(await kdf(password, salt, 64, COST)).toString('hex')}`;
}
async function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(':');
  return timingSafeEqual(await kdf(password, Buffer.from(salt, 'hex'), 64, COST), Buffer.from(hash, 'hex'));
}
const DUMMY_HASH = `${'0'.repeat(32)}:${'0'.repeat(128)}`;

export const sha = (v: string) => createHash('sha256').update(v).digest('hex');
export const COOKIE = env.demo ? 'bisoru_demo' : 'bisoru_session';
const SESSION_DAYS = 30;
const DAY = 86_400_000;

const password = z.string('Şifreni yaz.').min(10, 'Şifre en az 10 karakter olmalı.').max(200, 'Şifre çok uzun.');
const email = z.string('E-posta adresini yaz.').trim().toLowerCase().max(200).pipe(z.email('Geçerli bir e-posta adresi yaz.'));
const optional = (max: number) => z.string().trim().max(max).nullable().transform((v) => v || null);
export const registerSchema = z.object({
  email, password,
  name: z.string('Adını yaz.').trim().min(2, 'Adını yaz.').max(60),
  username: z.string('Kullanıcı adı seç.').trim().toLowerCase().regex(/^[a-z0-9_]{3,20}$/, 'Kullanıcı adı 3-20 karakter olmalı. Küçük harf, rakam ve alt çizgi kullanabilirsin.'),
  examType: z.enum(EXAMS).default('TYT'),
  consent: z.literal(true, 'Devam etmek için aydınlatma metnini onayla.'),
});
const profileSchema = z.object({
  name: z.string().trim().min(2, 'Adını yaz.').max(60),
  examType: z.enum(EXAMS),
  targetUniversity: optional(120), targetDepartment: optional(120),
  targetRank: z.number().int().positive('Sıralama pozitif olmalı.').max(5_000_000).nullable(),
  dailyGoal: z.number('Günlük hedef bir sayı olmalı.').int().min(5, 'Günlük hedef en az 5 soru olmalı.').max(500, 'Günlük hedef en fazla 500 soru olabilir.'),
  isPrivate: z.boolean(),
}).partial();

const publicMe = (u: User) => ({
  id: u.id, email: u.email, username: u.username, name: u.name, role: u.role, emailVerified: !!u.emailVerifiedAt,
  examType: u.examType, targetUniversity: u.targetUniversity, targetDepartment: u.targetDepartment, targetRank: u.targetRank,
  dailyGoal: u.dailyGoal, isPrivate: u.isPrivate, reputation: u.reputation,
  avatar: u.avatarKey ? `/api/images/${u.avatarKey.slice(4)}` : null,
});

@Controller('auth')
@UseGuards({
  canActivate(ctx: ExecutionContext) {
    if (env.demo && !['guest', 'demoAccess', 'me', 'update', 'avatar'].includes(ctx.getHandler().name)) {
      throw new NotFoundException('Deneme modunda üyelik işlemleri kapalı.');
    }
    return true;
  },
})
export class AuthController {
  constructor(private readonly db: PrismaService, private readonly shared: SharedService, private readonly storage: StorageService) {}

  private async startSession(res: Response, userId: string) {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + SESSION_DAYS * DAY);
    await this.db.session.deleteMany({ where: { userId, expiresAt: { lt: new Date() } } });
    await this.db.session.create({ data: { tokenHash: sha(token), userId, expiresAt } });
    res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: env.webOrigin.startsWith('https:'), path: '/', expires: expiresAt });
  }

  private async emailLink(userId: string, kind: 'VERIFY' | 'RESET', hours: number) {
    const token = randomBytes(32).toString('base64url');
    await this.db.emailToken.deleteMany({ where: { userId, kind } });
    await this.db.emailToken.create({ data: { tokenHash: sha(token), userId, kind, expiresAt: new Date(Date.now() + hours * 3_600_000) } });
    return `${env.webOrigin}/${kind === 'VERIFY' ? 'dogrula' : 'sifre-yenile'}#${token}`;
  }

  /** Jetonu tek seferde tüketir, iki eşzamanlı istekten yalnızca biri başarılı olur. */
  private async consume(token: unknown, kind: string) {
    const tokenHash = sha(String(token ?? ''));
    const row = await this.db.emailToken.findUnique({ where: { tokenHash } });
    const used = await this.db.emailToken.deleteMany({ where: { tokenHash, kind, expiresAt: { gt: new Date() } } });
    if (!row || !used.count) throw new BadRequestException('Bağlantı geçersiz veya süresi dolmuş. Yeni bir bağlantı iste.');
    return row.userId;
  }

  private async sendVerification(u: User) {
    const link = await this.emailLink(u.id, 'VERIFY', 48);
    await this.shared.mail(u.email, 'BiSoru e-posta doğrulama', `Merhaba ${u.name},\n\nE-posta adresini doğrulamak için bağlantıyı aç:\n${link}\n\nBağlantı 48 saat geçerlidir.`);
  }

  @Post('demo-access') @Auth() @HttpCode(200) @Limit(6, 60)
  async demoAccess(@Req() req: AuthedRequest, @Body() body: unknown) {
    if (!env.demo || !req.sessionHash) throw new NotFoundException();
    const data = parse(z.union([z.object({ lock: z.literal(true) }), z.object({ code: z.string().max(32) })]), body);
    if ('lock' in data) lockDemo(req.sessionHash);
    else if (!unlockDemo(req.sessionHash, data.code)) throw new UnauthorizedException('Yönetim kodu hatalı.');
    await this.shared.audit(req.user!.id, 'lock' in data ? 'panel.kilitlendi' : 'panel.acildi', 'demo');
    return { ok: true };
  }

  @Post('guest') @HttpCode(200) @Limit(120, 60)
  async guest(@Me() current: User | undefined, @Res({ passthrough: true }) res: Response) {
    if (!env.demo) throw new NotFoundException();
    res.setHeader('Cache-Control', 'no-store');
    if (current) return { user: publicMe(current) };
    const id = randomBytes(6).toString('hex');
    const user = await this.db.user.create({
      data: {
        name: 'Misafir', username: 'misafir_' + id, email: id + '@demo.invalid',
        passwordHash: await hashPassword(randomBytes(32).toString('hex')),
        role: 'STUDENT', isPrivate: true,
      },
    });
    await this.startSession(res, user.id);
    return { user: publicMe(user) };
  }

  @Post('register') @Limit(20, 3600)
  async register(@Body() body: unknown, @Res({ passthrough: true }) res: Response) {
    const d = parse(registerSchema, body);
    const taken = await this.db.user.findFirst({ where: { OR: [{ email: d.email }, { username: d.username }] } });
    if (taken) throw new ConflictException({ message: taken.email === d.email ? 'Bu e-posta ile bir hesap var. Giriş yapmayı dene.' : 'Bu kullanıcı adı alınmış.', field: taken.email === d.email ? 'email' : 'username' });
    const user = await this.db.user.create({ data: { email: d.email, username: d.username, name: d.name, examType: d.examType, passwordHash: await hashPassword(d.password) } });
    await this.sendVerification(user);
    await this.startSession(res, user.id);
    return publicMe(user);
  }

  @Post('login') @HttpCode(200) @Limit(20, 600)
  async login(@Body() body: unknown, @Res({ passthrough: true }) res: Response) {
    const d = parse(z.object({ email, password: z.string('Şifreni yaz.').max(200) }), body);
    const user = await this.db.user.findUnique({ where: { email: d.email } });
    // Hesap yokken de aynı süre harcanır, böylece kayıtlı adresler süreden anlaşılmaz.
    const ok = await verifyPassword(d.password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok) {
      if (user) await this.shared.audit(user.id, 'giris.basarisiz', user.id);
      throw new UnauthorizedException('E-posta veya şifre hatalı.');
    }
    if (user.bannedAt) throw new UnauthorizedException('Bu hesap askıya alınmış.');
    await this.startSession(res, user.id);
    return publicMe(user);
  }

  @Post('logout') @HttpCode(200)
  async logout(@Req() req: AuthedRequest, @Res({ passthrough: true }) res: Response) {
    if (req.sessionHash) await this.db.session.deleteMany({ where: { tokenHash: req.sessionHash } });
    res.clearCookie(COOKIE, { path: '/' });
    return { ok: true };
  }

  @Get('me') me(@Me() u?: User) { return { user: u ? publicMe(u) : null }; }

  @Patch('me') @Auth()
  async update(@Me() u: User, @Body() body: unknown) {
    return publicMe(await this.db.user.update({ where: { id: u.id }, data: parse(profileSchema, body) }));
  }

  @Post('avatar') @Auth() @Limit(20, 3600) @UseInterceptors(FileInterceptor('file', { dest: uploadTmp, limits: { fileSize: MAX_IMAGE } }))
  async avatar(@Me() u: User, @UploadedFile() file: Express.Multer.File) {
    const avatarKey = await this.storage.saveImage(file);
    const next = await this.db.user.update({ where: { id: u.id }, data: { avatarKey } });
    await this.storage.remove(u.avatarKey);
    return publicMe(next);
  }

  /** KVKK silme hakkı: kişisel veriler ve dosyalar silinir, forum yazıları anonimleşir. */
  @Delete('me') @Auth() @Limit(5, 600)
  async remove(@Me() u: User, @Body() body: { password?: unknown }, @Res({ passthrough: true }) res: Response) {
    if (!(await verifyPassword(String(body?.password ?? ''), u.passwordHash))) throw new BadRequestException('Şifre hatalı.');
    if (u.role === 'SUPERADMIN') throw new BadRequestException('Süper yönetici hesabı buradan silinemez.');
    const files = await this.db.resource.findMany({ where: { ownerId: u.id, visibility: 'PRIVATE' }, select: { fileKey: true } });
    await this.db.resource.updateMany({ where: { ownerId: u.id, visibility: 'PUBLIC' }, data: { ownerId: null } });
    await this.db.user.delete({ where: { id: u.id } });
    for (const f of files) await this.storage.remove(f.fileKey);
    await this.storage.remove(u.avatarKey);
    res.clearCookie(COOKIE, { path: '/' });
    return { ok: true };
  }

  @Post('verify') @HttpCode(200) @Limit(20, 600)
  async verify(@Body() body: { token?: unknown }) {
    await this.db.user.update({ where: { id: await this.consume(body?.token, 'VERIFY') }, data: { emailVerifiedAt: new Date() } });
    return { ok: true };
  }

  @Post('verify/resend') @HttpCode(200) @Auth() @Limit(3, 3600)
  async resend(@Me() u: User) { if (!u.emailVerifiedAt) await this.sendVerification(u); return { ok: true }; }

  @Post('forgot') @HttpCode(200) @Limit(5, 3600)
  async forgot(@Body() body: unknown) {
    const d = parse(z.object({ email }), body);
    const user = await this.db.user.findUnique({ where: { email: d.email } });
    if (user) {
      const link = await this.emailLink(user.id, 'RESET', 1);
      // Beklenmez, yanıt süresi hesabın varlığını ele vermesin.
      void this.shared.mail(user.email, 'BiSoru şifre yenileme', `Merhaba ${user.name},\n\nYeni şifre belirlemek için bağlantıyı aç:\n${link}\n\nBağlantı 1 saat geçerlidir. Bu isteği sen yapmadıysan bu e-postayı yok sayabilirsin.`).catch(() => {});
    }
    return { ok: true };
  }

  @Post('reset') @HttpCode(200) @Limit(20, 600)
  async reset(@Body() body: unknown) {
    const d = parse(z.object({ token: z.string(), password }), body);
    const userId = await this.consume(d.token, 'RESET');
    await this.db.user.update({ where: { id: userId }, data: { passwordHash: await hashPassword(d.password), emailVerifiedAt: new Date() } });
    await this.db.session.deleteMany({ where: { userId } });
    await this.shared.audit(userId, 'sifre.yenilendi', userId);
    return { ok: true };
  }
}

@Controller('images')
export class ImagesController {
  constructor(private readonly storage: StorageService) {}
  @Get(':name') get(@Param('name') name: string, @Res() res: Response) { this.storage.send(res, `img/${name}`, 'public'); }
}
