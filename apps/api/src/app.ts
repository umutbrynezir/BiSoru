import 'reflect-metadata';
import { LeaguesService } from './leagues.service.js';
import { MissionsService } from './missions.service.js';
import { AwardsService, AwardInterceptor } from './awards.service.js';
import { LeaderboardController } from './leaderboard.controller.js';
import { Module, RequestMethod, type INestApplication } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Response } from 'express';
import helmet from 'helmet';
import { mkdirSync } from 'node:fs';
import { AiGateway } from './ai-gateway.js';
import { AiAdminController } from './ai-admin.controller.js';
import { LocalModel } from './local-model.service.js';
import { StudioController } from './studio.controller.js';
import { TutorController } from './tutor.controller.js';
import { AdminController, TakedownController } from './admin.controller.js';
import { AuthController, COOKIE, ImagesController, sha } from './auth.controller.js';
import { demoAdmin } from './demo-access.js';
import { env } from './env.js';
import { ForumController } from './forum.controller.js';
import { AccessGuard, ErrorFilter, type AuthedRequest } from './http.js';
import { PrismaService } from './prisma.service.js';
import { ResourcesController } from './resources.controller.js';
import { ScoringService } from './scoring.service.js';
import { SharedService } from './shared.service.js';
import { SolveController } from './solve.controller.js';
import { StatsController } from './stats.controller.js';
import { StorageService, uploadTmp } from './storage.service.js';

@Module({
  controllers: [LeaderboardController,StudioController,AiAdminController, TutorController, AuthController, ImagesController, ResourcesController, SolveController, StatsController, ForumController, TakedownController, AdminController],
  providers: [LeaguesService,MissionsService,AwardsService,AwardInterceptor,AiGateway, LocalModel, PrismaService, SharedService, ScoringService, StorageService, { provide: APP_GUARD, useClass: AccessGuard }, { provide: APP_FILTER, useClass: ErrorFilter }],
})
class AppModule {}

function readCookie(header: string | undefined, name: string) {
  for (const part of (header ?? '').split(';')) { const [k, v] = part.trim().split('='); if (k === name) return v; }
}

export async function createApp(logger = true): Promise<INestApplication> {
  mkdirSync(uploadTmp, { recursive: true });
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { ...(logger ? {} : { logger: ['error'] as const as never }), bodyParser: false });
  app.setGlobalPrefix('api', { exclude: [{ path: 'health', method: RequestMethod.GET }] });
  app.set('trust proxy', 'loopback');
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-origin' } }));
  app.useBodyParser('json', { limit: '4mb' });
  // Yanıtlar, yüklenen görseller ve PDF'ler arama sonucunda tek başına çıkmaz.
  app.use((_req: unknown, res: Response, next: NextFunction) => { res.setHeader('X-Robots-Tag', 'noindex'); next(); });
  const db = app.get(PrismaService);
  app.use(async (req: AuthedRequest, res: Response, next: NextFunction) => {
    try {
      // CSRF: durum değiştiren tarayıcı istekleri yalnızca kendi sitemizden gelebilir.
      if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.headers.origin && req.headers.origin !== env.webOrigin) {
        res.status(403).json({ message: 'İstek kaynağı reddedildi.' });
        return;
      }
      if (req.path.startsWith('/api/admin/')) res.setHeader('Cache-Control', 'private, no-store');
      const token = readCookie(req.headers.cookie, COOKIE);
      if (token) {
        const s = await db.session.findUnique({ where: { tokenHash: sha(token) }, include: { user: true } });
        if (s && s.expiresAt > new Date() && !s.user.bannedAt) { req.user = demoAdmin(s.tokenHash) ? { ...s.user, role: 'ADMIN' } : s.user; req.sessionHash = s.tokenHash; }
      }
      next();
    } catch (e) { next(e); }
  });
  app.enableShutdownHooks();
  return app;
}
