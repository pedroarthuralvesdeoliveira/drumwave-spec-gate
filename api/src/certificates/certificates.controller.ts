import { Controller, Get, HttpCode, NotFoundException, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentActor, type Actor } from '../auth/actor';
import { ActorGuard } from '../auth/actor.guard';
import { CertificateDto, ErrorDto } from '../data-requests/dto';
import { CertificatesService } from './certificates.service';

const uuid = new ParseUUIDPipe({
  exceptionFactory: () => new NotFoundException({ code: 'not_found', message: 'Registro não encontrado.' }),
});

@ApiTags('certificates')
@ApiBearerAuth()
@UseGuards(ActorGuard)
@Controller('v1/certificates')
export class CertificatesController {
  constructor(private readonly service: CertificatesService) {}

  @Get(':id')
  @ApiOperation({ summary: 'Lê um certificado' })
  @ApiOkResponse({ description: 'Certificado', type: CertificateDto })
  @ApiResponse({ status: 401, description: 'Ator não autenticado', type: ErrorDto })
  @ApiResponse({ status: 404, description: 'Certificado não encontrado', type: ErrorDto })
  get(@CurrentActor() actor: Actor, @Param('id', uuid) id: string): Promise<CertificateDto> {
    return this.service.get(actor, id);
  }

  @Post(':id/revocation')
  @HttpCode(200)
  @ApiOperation({ summary: 'Pessoa revoga o certificado' })
  @ApiOkResponse({ description: 'Certificado revogado', type: CertificateDto })
  @ApiResponse({ status: 401, description: 'Ator não autenticado', type: ErrorDto })
  @ApiResponse({ status: 403, description: 'Ator não é a pessoa titular do certificado', type: ErrorDto })
  @ApiResponse({ status: 404, description: 'Certificado não encontrado', type: ErrorDto })
  @ApiResponse({ status: 409, description: 'Certificado já revogado', type: ErrorDto })
  revoke(@CurrentActor() actor: Actor, @Param('id', uuid) id: string): Promise<CertificateDto> {
    return this.service.revoke(actor, id);
  }
}
