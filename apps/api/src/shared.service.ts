import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import nodemailer from 'nodemailer';
import type { Prisma } from './generated/prisma/client.js';
import { ANSWER_XP, dayKey, hasRole, shiftDay, streak } from '@bisoru/core';
import { PrismaService } from './prisma.service.js';
import { env } from './env.js';

@Injectable()
export class SharedService {
  private readonly log = new Logger('E-posta');
  private readonly transport = env.smtpUrl ? nodemailer.createTransport(env.smtpUrl) : null;
  constructor(private readonly db: PrismaService) {}

  async mail(to: string, subject: string, text: string) {
    if (this.transport) await this.transport.sendMail({ from: env.mailFrom, to, subject, text });
    else if (!env.production) this.log.log(`SMTP tanımlı değil, e-posta gönderilmedi.\nKonu: ${subject}\n${text}`);
    else this.log.error('SMTP_URL tanımlı değil, e-posta gönderilemedi.');
  }

  async notify(userIds: Iterable<string>, text: string, link: string) {
    const data = [...new Set(userIds)].map((userId) => ({ userId, text, link }));
    if (data.length) await this.db.notification.createMany({ data });
  }

  audit(actorId: string | null, action: string, target: string, detail = '') {
    return this.db.auditLog.create({ data: { actorId, action, target, detail } });
  }

  async addStudy(userId: string, seconds: number, keys:string[] = [], tx:Prisma.TransactionClient = this.db, date=dayKey()) {
    const answered = keys.length ? (await tx.activityXp.createMany({
      data:keys.map(key=>({userId,key,date,kind:'answer',xp:ANSWER_XP})),skipDuplicates:true,
    })).count : 0;
    if (seconds <= 0 && answered === 0) return 0;
    await tx.studyDay.upsert({
      where: { userId_date: { userId, date } },
      create: { userId, date, seconds, answered },
      update: { seconds: { increment: seconds }, answered: { increment: answered } },
    });
    return answered*ANSWER_XP;
  }

  async streakOf(userId: string) {
    const days = await this.db.studyDay.findMany({
      where: { userId, date: { gte: shiftDay(dayKey(), -400) }, OR: [{ answered: { gt: 0 } }, { seconds: { gte: 60 } }] },
      select: { date: true },
    });
    return streak(days.map((d) => d.date));
  }

  /** Özel kaynakların varlığı da sızdırılmaz, yetkisiz istek 404 alır. */
  async readableResource(id: string, u?: { id: string; role: string }) {
    const r = await this.db.resource.findUnique({ where: { id } });
    const ok = r && (r.visibility === 'PUBLIC' || (u && (r.ownerId === u.id || (r.visibility === 'PENDING' && hasRole(u.role, 'ADMIN')))));
    if (!ok) throw new NotFoundException('Kaynak bulunamadı.');
    return r;
  }
}
