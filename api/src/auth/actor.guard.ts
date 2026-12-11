import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { PrismaService } from '../prisma.service';
import type { Actor } from './actor';

/** Autentica o ator pela chave de API. A POC não guarda sessão: cada pessoa e cada empresa tem a sua chave. */
@Injectable()
export class ActorGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & { actor?: Actor }>();
    const header = request.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      throw new UnauthorizedException({ code: 'missing_token', message: 'Informe o token de acesso.' });
    }
    const token = header.slice('Bearer '.length).trim();
    const subject = await this.prisma.subject.findUnique({ where: { apiKey: token } });
    if (subject) {
      request.actor = { type: 'SUBJECT', id: subject.id };
      return true;
    }
    const company = await this.prisma.company.findUnique({ where: { apiKey: token } });
    if (company) {
      request.actor = { type: 'COMPANY', id: company.id };
      return true;
    }
    throw new UnauthorizedException({ code: 'invalid_token', message: 'Token de acesso inválido.' });
  }
}
