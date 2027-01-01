import {
  BadRequestException, Catch, createParamDecorator, ForbiddenException, HttpException, HttpStatus, Injectable, Logger,
  SetMetadata, UnauthorizedException, type ArgumentsHost, type CanActivate, type ExceptionFilter, type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import { hasRole, type Role } from '@bisoru/core';
import type { z } from 'zod';
import type { User } from './generated/prisma/client.js';

export type AuthedRequest = Request & { user?: User; sessionHash?: string };

export function parse<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> {
  const r = schema.safeParse(input ?? {});
  if (r.success) return r.data;
  const issue = r.error.issues[0];
  throw new BadRequestException({ message: issue.message, field: issue.path.join('.') });
}

/** Oturum gerektirir. Rol verilirse en az o yetki aranır. */
export const Auth = (role: Role = 'STUDENT') => SetMetadata('min-role', role);
export const Limit = (max: number, windowSec: number) => SetMetadata('limit', { max, windowSec });

/** @Me() oturum açmış kullanıcıyı, oturum yoksa undefined döndürür. */
export const Me = createParamDecorator((_: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest<AuthedRequest>().user);

@Injectable()
export class AccessGuard implements CanActivate {
  // Tek süreç için yeterlidir. API birden çok kopyayla çalışacağında Redis'e taşınmalıdır.
  private hits = new Map<string, { n: number; reset: number }>();
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    const targets = [ctx.getHandler(), ctx.getClass()];
    const limit = this.reflector.getAllAndOverride<{ max: number; windowSec: number }>('limit', targets) ?? { max: 600, windowSec: 60 };
    this.consume(`${ctx.getClass().name}.${ctx.getHandler().name}:${req.user?.id ?? req.ip}`, limit);
    const role = this.reflector.getAllAndOverride<Role>('min-role', targets);
    if (!role) return true;
    if (!req.user) throw new UnauthorizedException('Devam etmek için giriş yap.');
    if (!hasRole(req.user.role, role)) throw new ForbiddenException('Bu işlem için yetkin yok.');
    return true;
  }

  private consume(key: string, { max, windowSec }: { max: number; windowSec: number }) {
    const now = Date.now();
    if (this.hits.size > 20_000) for (const [k, v] of this.hits) if (v.reset < now) this.hits.delete(k);
    const hit = this.hits.get(key);
    if (!hit || hit.reset < now) { this.hits.set(key, { n: 1, reset: now + windowSec * 1000 }); return; }
    if (++hit.n > max) throw new HttpException('Çok fazla istek gönderdin. Biraz bekleyip yeniden dene.', HttpStatus.TOO_MANY_REQUESTS);
  }
}

@Catch()
export class ErrorFilter implements ExceptionFilter {
  private readonly log = new Logger('Hata');
  catch(err: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    if (res.headersSent) { res.end(); return; }
    if (err instanceof HttpException) {
      const body = err.getResponse();
      res.status(err.getStatus()).json(typeof body === 'string' ? { message: body } : body);
      return;
    }
    this.log.error(err instanceof Error ? err.stack : String(err));
    res.status(500).json({ message: 'Beklenmeyen bir hata oldu. Yeniden dene.' });
  }
}
