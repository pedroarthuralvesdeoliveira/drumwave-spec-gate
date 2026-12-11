import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Certificate, DataRequest, Prisma } from '@prisma/client';
import type { Actor } from '../auth/actor';
import { AppLogger } from '../logging/app-logger';
import { PrismaService } from '../prisma.service';
import { AuditEventListDto, CertificateDto, CreateDataRequestDto, DataRequestDto, IssueCertificateDto } from './dto';

export function toDataRequestDto(request: DataRequest): DataRequestDto {
  return {
    id: request.id,
    subjectId: request.subjectId,
    companyId: request.companyId,
    status: request.status,
    scope: request.scope,
    purpose: request.purpose,
    createdAt: request.createdAt.toISOString(),
    acceptedAt: request.acceptedAt ? request.acceptedAt.toISOString() : null,
  };
}

export function toCertificateDto(certificate: Certificate): CertificateDto {
  return {
    id: certificate.id,
    requestId: certificate.requestId,
    subjectId: certificate.subjectId,
    companyId: certificate.companyId,
    status: certificate.status,
    scope: certificate.scope,
    dataRef: certificate.dataRef,
    payloadHash: certificate.payloadHash,
    issuedAt: certificate.issuedAt.toISOString(),
    revokedAt: certificate.revokedAt ? certificate.revokedAt.toISOString() : null,
  };
}

const NOT_FOUND = { code: 'data_request_not_found', message: 'Solicitação não encontrada.' };

@Injectable()
export class DataRequestsService {
  private readonly logger = new AppLogger('data-requests');

  constructor(private readonly prisma: PrismaService) {}

  async create(actor: Actor, dto: CreateDataRequestDto, idempotencyKey?: string): Promise<DataRequestDto> {
    if (actor.type !== 'SUBJECT') {
      throw new ForbiddenException({ code: 'only_subject', message: 'Só a pessoa titular cria uma solicitação.' });
    }
    const key = idempotencyKey?.trim();
    if (!key) {
      throw new BadRequestException({ code: 'idempotency_key_required', message: 'O cabeçalho Idempotency-Key é obrigatório.' });
    }
    const company = await this.prisma.company.findUnique({ where: { id: dto.companyId }, select: { id: true } });
    if (!company) {
      throw new NotFoundException({ code: 'company_not_found', message: 'Empresa não encontrada.' });
    }

    const where = { subjectId_idempotencyKey: { subjectId: actor.id, idempotencyKey: key } };
    const existing = await this.prisma.dataRequest.findUnique({ where });
    if (existing) return toDataRequestDto(existing);

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const request = await tx.dataRequest.create({
          data: {
            subjectId: actor.id,
            companyId: dto.companyId,
            scope: dto.scope,
            purpose: dto.purpose,
            idempotencyKey: key,
          },
        });
        await tx.auditEvent.create({
          data: { requestId: request.id, type: 'REQUEST_CREATED', actorType: 'SUBJECT', actorId: actor.id },
        });
        return request;
      });
      this.logger.info('data_request.created', { requestId: created.id, actorId: actor.id, companyId: dto.companyId });
      return toDataRequestDto(created);
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        // Duas chamadas com a mesma chave chegaram juntas: devolve a que venceu.
        const raced = await this.prisma.dataRequest.findUniqueOrThrow({ where });
        return toDataRequestDto(raced);
      }
      throw error;
    }
  }

  async get(actor: Actor, id: string): Promise<DataRequestDto> {
    const request = await this.prisma.dataRequest.findUnique({ where: { id } });
    if (!request || !this.isInvolved(actor, request)) throw new NotFoundException(NOT_FOUND);
    return toDataRequestDto(request);
  }

  async accept(actor: Actor, id: string): Promise<DataRequestDto> {
    const request = await this.prisma.dataRequest.findUnique({ where: { id } });
    if (!request) throw new NotFoundException(NOT_FOUND);
    if (actor.type !== 'COMPANY' || actor.id !== request.companyId) {
      throw new ForbiddenException({ code: 'not_recipient_company', message: 'Só a empresa destinatária pode aceitar a solicitação.' });
    }
    if (request.status === 'CERTIFIED') {
      throw new ConflictException({ code: 'already_certified', message: 'A solicitação já foi certificada.' });
    }
    if (request.status === 'ACCEPTED') return toDataRequestDto(request);

    const accepted = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.dataRequest.update({
        where: { id },
        data: { status: 'ACCEPTED', acceptedAt: new Date() },
      });
      await tx.auditEvent.create({
        data: { requestId: id, type: 'REQUEST_ACCEPTED', actorType: 'COMPANY', actorId: actor.id },
      });
      return updated;
    });
    this.logger.info('data_request.accepted', { requestId: id, actorId: actor.id });
    return toDataRequestDto(accepted);
  }

  async certify(actor: Actor, id: string, dto: IssueCertificateDto): Promise<CertificateDto> {
    const request = await this.prisma.dataRequest.findUnique({ where: { id } });
    if (!request) throw new NotFoundException(NOT_FOUND);
    if (actor.type !== 'COMPANY' || actor.id !== request.companyId) {
      throw new ForbiddenException({ code: 'not_recipient_company', message: 'Só a empresa destinatária pode certificar.' });
    }
    if (request.status !== 'ACCEPTED') {
      throw new ConflictException(
        request.status === 'CERTIFIED'
          ? { code: 'already_certified', message: 'A solicitação já foi certificada.' }
          : { code: 'request_not_accepted', message: 'A solicitação precisa ser aceita antes da certificação.' },
      );
    }
    const outside = dto.scope.filter((field) => !request.scope.includes(field));
    if (outside.length) {
      throw new UnprocessableEntityException({
        code: 'scope_outside_request',
        message: `Campos fora do escopo pedido: ${outside.join(', ')}.`,
      });
    }

    try {
      const certificate = await this.prisma.$transaction(async (tx) => {
        // Trava a solicitação para que duas emissões simultâneas não passem as duas.
        await tx.$queryRaw`SELECT id FROM data_requests WHERE id = ${id}::uuid FOR UPDATE`;
        const current = await tx.dataRequest.findUniqueOrThrow({ where: { id } });
        if (current.status !== 'ACCEPTED') {
          throw new ConflictException({ code: 'already_certified', message: 'A solicitação já foi certificada.' });
        }
        const created = await tx.certificate.create({
          data: {
            requestId: id,
            subjectId: current.subjectId,
            companyId: current.companyId,
            scope: dto.scope,
            dataRef: dto.dataRef,
            payloadHash: dto.payloadHash,
          },
        });
        await tx.dataRequest.update({ where: { id }, data: { status: 'CERTIFIED' } });
        await tx.auditEvent.create({
          data: {
            requestId: id,
            certificateId: created.id,
            type: 'CERTIFICATE_ISSUED',
            actorType: 'COMPANY',
            actorId: actor.id,
          },
        });
        return created;
      });
      this.logger.info('certificate.issued', { certificateId: certificate.id, requestId: id, actorId: actor.id });
      return toCertificateDto(certificate);
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException({ code: 'already_certified', message: 'A solicitação já foi certificada.' });
      }
      throw error;
    }
  }

  async auditEvents(actor: Actor, id: string): Promise<AuditEventListDto> {
    const request = await this.prisma.dataRequest.findUnique({ where: { id } });
    if (!request || !this.isInvolved(actor, request)) throw new NotFoundException(NOT_FOUND);
    const events = await this.prisma.auditEvent.findMany({
      where: { requestId: id },
      orderBy: [{ at: 'asc' }, { id: 'asc' }],
    });
    return {
      events: events.map((event) => ({
        id: event.id,
        requestId: event.requestId,
        certificateId: event.certificateId,
        type: event.type,
        actorType: event.actorType,
        actorId: event.actorId,
        at: event.at.toISOString(),
      })),
    };
  }

  private isInvolved(actor: Actor, request: DataRequest): boolean {
    return actor.id === request.subjectId || actor.id === request.companyId;
  }

  private isUniqueViolation(error: unknown): boolean {
    return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
  }
}
