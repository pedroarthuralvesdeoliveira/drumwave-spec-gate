import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { Actor } from '../auth/actor';
import { toCertificateDto } from '../data-requests/data-requests.service';
import { CertificateDto } from '../data-requests/dto';
import { AppLogger } from '../logging/app-logger';
import { PrismaService } from '../prisma.service';

const NOT_FOUND = { code: 'certificate_not_found', message: 'Certificado não encontrado.' };

@Injectable()
export class CertificatesService {
  private readonly logger = new AppLogger('certificates');

  constructor(private readonly prisma: PrismaService) {}

  async get(actor: Actor, id: string): Promise<CertificateDto> {
    const certificate = await this.prisma.certificate.findUnique({ where: { id } });
    if (!certificate || (actor.id !== certificate.subjectId && actor.id !== certificate.companyId)) {
      throw new NotFoundException(NOT_FOUND);
    }
    return toCertificateDto(certificate);
  }

  async revoke(actor: Actor, id: string): Promise<CertificateDto> {
    const certificate = await this.prisma.certificate.findUnique({ where: { id } });
    if (!certificate) throw new NotFoundException(NOT_FOUND);
    if (actor.type !== 'SUBJECT' || actor.id !== certificate.subjectId) {
      throw new ForbiddenException({ code: 'not_certificate_owner', message: 'Só a pessoa titular revoga o certificado.' });
    }
    if (certificate.status === 'REVOKED') {
      throw new ConflictException({ code: 'already_revoked', message: 'O certificado já foi revogado.' });
    }

    const revoked = await this.prisma.$transaction(async (tx) => {
      // Revogou, a referência e o hash saem do registro na mesma transação: a leitura posterior não tem o que entregar.
      const updated = await tx.certificate.update({
        where: { id },
        data: { status: 'REVOKED', revokedAt: new Date(), dataRef: null, payloadHash: null },
      });
      await tx.auditEvent.create({
        data: {
          requestId: certificate.requestId,
          certificateId: id,
          type: 'CERTIFICATE_REVOKED',
          actorType: 'SUBJECT',
          actorId: actor.id,
        },
      });
      return updated;
    });
    this.logger.info('certificate.revoked', { certificateId: id, requestId: certificate.requestId, actorId: actor.id });
    return toCertificateDto(revoked);
  }
}
