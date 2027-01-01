import {
  Injectable,
  UseInterceptors,
  Logger,
  type ExecutionContext,
  type CallHandler,
  type NestInterceptor,
  type OnApplicationBootstrap,
} from '@nestjs/common';
import { concatMap } from 'rxjs';
import { badgesFor, studyMilestones, streak as currentStreak, REVIEW_INTERVALS, levelFor } from '@bisoru/core';
import type { Response } from 'express';
import type { AuthedRequest } from './http.js';
import { MissionsService } from './missions.service.js';
import { PrismaService } from './prisma.service.js';

@Injectable()
export class AwardsService implements OnApplicationBootstrap {
  constructor(private readonly db: PrismaService) {}

  async onApplicationBootstrap() {
    // Eski üyelerin kazanımlarını ilk geçişte sessizce aktar.
    const users = await this.db.$queryRaw<{ id: string }[]>`
     SELECT u.id FROM "User" u
     WHERE NOT EXISTS (SELECT 1 FROM "BadgeAward" a WHERE a."userId"=u.id)
       AND u.id IN (
         SELECT "userId" FROM "StudyDay" UNION SELECT "userId" FROM "Attempt" WHERE status='FINISHED'
         UNION SELECT "authorId" FROM "Comment" UNION SELECT "authorId" FROM "Thread"
         UNION SELECT "userId" FROM "DailyAnswer" UNION SELECT "userId" FROM "Mistake"
         UNION SELECT "ownerId" FROM "Resource" UNION SELECT "userId" FROM "Workspace" WHERE saved
       )`;
    for (const { id } of users) await this.sync(id, true);
  }

  async collection(userId: string, mine = true) {
    const [study, threads, awards, activity, [counts]] = await Promise.all([
      this.db.studyDay.findMany({ where: { userId }, select: { date: true, answered: true, seconds: true } }),
      this.db.thread.count({ where: { authorId: userId, removedAt: null } }),
      this.db.badgeAward.findMany({ where: { userId }, select: { badgeId: true, xp: true } }),
      this.db.activityXp.aggregate({ where: { userId }, _sum: { xp: true } }),
      this.db.$queryRaw<
        {
          finished: number;
          different: number;
          perfect: number;
          learned: number;
          notes: number;
          mastered: number;
          daily: number;
          saved: number;
          created: number;
          published: number;
          replies: number;
          accepted: number;
        }[]
      >`
        SELECT tests.*, reviews.*, resources.*, comments.*,
          (SELECT COUNT(*)::int FROM "DailyAnswer" WHERE "userId" = ${userId}) AS daily,
          (SELECT COUNT(*)::int FROM "Workspace" w JOIN "Resource" r ON r.id = w."resourceId"
            WHERE w."userId" = ${userId} AND w.saved AND r.visibility = 'PUBLIC') AS saved
        FROM (
          SELECT COUNT(*)::int AS finished, COUNT(DISTINCT a."resourceId")::int AS different,
            COUNT(*) FILTER (WHERE a.scored AND a.correct >= 5 AND a.correct = r."questionCount" AND a.wrong=0 AND a.blank=0)::int AS perfect
          FROM "Attempt" a JOIN "Resource" r ON r.id = a."resourceId"
          WHERE a."userId" = ${userId} AND a.status = 'FINISHED'
        ) tests
        CROSS JOIN (
          SELECT COUNT("learnedAt")::int AS learned, COUNT(*) FILTER (WHERE btrim(note) <> '')::int AS notes,
            COUNT(*) FILTER (WHERE box >= ${REVIEW_INTERVALS.length})::int AS mastered
          FROM "Mistake" WHERE "userId" = ${userId}
        ) reviews
        CROSS JOIN (
          SELECT COUNT(*) FILTER (WHERE visibility='PUBLIC')::int AS published,
            COUNT(*) FILTER (WHERE EXISTS (SELECT 1 FROM "Question" q WHERE q."resourceId"=r.id AND q.explanation IS NOT NULL))::int AS created
          FROM "Resource" r WHERE r."ownerId" = ${userId}
        ) resources
        CROSS JOIN (
          SELECT COUNT(*)::int AS replies,
            COUNT(*) FILTER (WHERE c.id=t."acceptedCommentId" AND t."authorId" IS DISTINCT FROM c."authorId")::int AS accepted
          FROM "Comment" c JOIN "Thread" t ON t.id=c."threadId"
          WHERE c."authorId" = ${userId} AND c."removedAt" IS NULL AND t."removedAt" IS NULL
        ) comments
      `,
    ]);
    const milestones = studyMilestones(study);
    const streak = currentStreak(study.filter((d) => d.answered > 0 || d.seconds >= 60).map((d) => d.date));
    const saved = new Map(awards.map((a) => [a.badgeId, a.xp]));
    const badges = badgesFor({ ...milestones, ...counts, threads }, mine, saved);
    return {
      saved,
      profile: {
        answered: milestones.answered,
        finished: counts.finished,
        streak,
        badges,
        experience: levelFor(badges.reduce((sum, b) => sum + (b.earned ? b.xp : 0), activity._sum.xp ?? 0)),
      },
    };
  }

  async sync(userId: string, announced = false) {
    const { profile, saved } = await this.collection(userId);
    const data = profile.badges
      .filter((b) => b.earned && !saved.has(b.id))
      .map((b) => ({ userId, badgeId: b.id, xp: b.xp, announced }));
    if (!data.length) return false;
    const result = await this.db.badgeAward.createMany({ data, skipDuplicates: true });
    return result.count > 0;
  }

  async refresh(userId: string) {
    // Etkinliğin kendisi tamamlandı. İkincil bir hata aynı işlemi tekrar göndertmemeli.
    try {
      return await this.sync(userId);
    } catch {
      Logger.warn('Rozetler güncellenemedi. Bir sonraki etkinlikte yeniden denenecek.', 'Awards');
    }
  }
}

@Injectable()
export class AwardInterceptor implements NestInterceptor {
  constructor(
    private readonly awards: AwardsService,
    private readonly missions: MissionsService,
  ) {}
  intercept(ctx: ExecutionContext, next: CallHandler) {
    const http = ctx.switchToHttp();
    const user = http.getRequest<AuthedRequest>().user;
    if (!user) return next.handle();
    return next.handle().pipe(
      concatMap(async (result) => {
        const unlocked = await this.awards.refresh(user.id);
        const path = http.getRequest<AuthedRequest>().path;
        let task = false;
        if (/\/(daily|pomodoro|attempts\/[^/]+(?:\/finish)?|mistakes\/[^/]+\/review)\/?$/.test(path)) {
          try {
            task = (await this.missions.update(user.id)).added > 0;
          } catch {
            Logger.warn('Görevler güncellenemedi.', 'Missions');
          }
        }
        const response = http.getResponse<Response>();
        if ((unlocked || task || result?.answerXp) && !response.headersSent) response.setHeader('X-Bisoru-Progress', '1');
        return result;
      }),
    );
  }
}
export const Awards = () => UseInterceptors(AwardInterceptor);
