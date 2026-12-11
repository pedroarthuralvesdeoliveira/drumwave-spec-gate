import { Body, Controller, Get, Headers, HttpCode, NotFoundException, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiCreatedResponse, ApiHeader, ApiOkResponse, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentActor, type Actor } from '../auth/actor';
import { ActorGuard } from '../auth/actor.guard';
import { DataRequestsService } from './data-requests.service';
import { AuditEventListDto, CertificateDto, CreateDataRequestDto, DataRequestDto, ErrorDto, IssueCertificateDto } from './dto';

const uuid = new ParseUUIDPipe({
  exceptionFactory: () => new NotFoundException({ code: 'not_found', message: 'Registro não encontrado.' }),
});

@ApiTags('data-requests')
@ApiBearerAuth()
@UseGuards(ActorGuard)
@Controller('v1/data-requests')
export class DataRequestsController {
  constructor(private readonly service: DataRequestsService) {}

  @Post()
  @ApiOperation({ summary: 'Pessoa cria uma solicitação de dados para uma empresa' })
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiBody({ type: CreateDataRequestDto })
  @ApiCreatedResponse({ description: 'Solicitação criada, ou a mesma solicitação devolvida pela chave de idempotência', type: DataRequestDto })
  @ApiResponse({ status: 400, description: 'Payload ou cabeçalho inválido', type: ErrorDto })
  @ApiResponse({ status: 401, description: 'Ator não autenticado', type: ErrorDto })
  @ApiResponse({ status: 404, description: 'Empresa não encontrada', type: ErrorDto })
  create(
    @CurrentActor() actor: Actor,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Body() dto: CreateDataRequestDto,
  ): Promise<DataRequestDto> {
    return this.service.create(actor, dto, idempotencyKey);
  }

  @Get()
  @ApiOperation({ summary: 'Lista as solicitações da pessoa autenticada' })
  @ApiOkResponse({ description: 'Solicitações da pessoa, da mais recente para a mais antiga', type: [DataRequestDto] })
  @ApiResponse({ status: 401, description: 'Ator não autenticado', type: ErrorDto })
  list(@CurrentActor() actor: Actor): Promise<DataRequestDto[]> {
    return this.service.list(actor);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Lê uma solicitação' })
  @ApiOkResponse({ description: 'Solicitação', type: DataRequestDto })
  @ApiResponse({ status: 401, description: 'Ator não autenticado', type: ErrorDto })
  @ApiResponse({ status: 404, description: 'Solicitação não encontrada', type: ErrorDto })
  get(@CurrentActor() actor: Actor, @Param('id', uuid) id: string): Promise<DataRequestDto> {
    return this.service.get(actor, id);
  }

  @Post(':id/acceptance')
  @HttpCode(200)
  @ApiOperation({ summary: 'Empresa destinatária aceita a solicitação' })
  @ApiOkResponse({ description: 'Solicitação aceita', type: DataRequestDto })
  @ApiResponse({ status: 401, description: 'Ator não autenticado', type: ErrorDto })
  @ApiResponse({ status: 403, description: 'Ator não é a empresa destinatária', type: ErrorDto })
  @ApiResponse({ status: 404, description: 'Solicitação não encontrada', type: ErrorDto })
  @ApiResponse({ status: 409, description: 'Solicitação já certificada', type: ErrorDto })
  accept(@CurrentActor() actor: Actor, @Param('id', uuid) id: string): Promise<DataRequestDto> {
    return this.service.accept(actor, id);
  }

  @Post(':id/certificates')
  @ApiOperation({ summary: 'Empresa destinatária emite o certificado do pedido aceito' })
  @ApiBody({ type: IssueCertificateDto })
  @ApiCreatedResponse({ description: 'Certificado emitido', type: CertificateDto })
  @ApiResponse({ status: 401, description: 'Ator não autenticado', type: ErrorDto })
  @ApiResponse({ status: 403, description: 'Ator não é a empresa destinatária', type: ErrorDto })
  @ApiResponse({ status: 404, description: 'Solicitação não encontrada', type: ErrorDto })
  @ApiResponse({ status: 409, description: 'Solicitação não aceita ou já certificada', type: ErrorDto })
  @ApiResponse({ status: 422, description: 'Escopo fora do que foi pedido', type: ErrorDto })
  certify(
    @CurrentActor() actor: Actor,
    @Param('id', uuid) id: string,
    @Body() dto: IssueCertificateDto,
  ): Promise<CertificateDto> {
    return this.service.certify(actor, id, dto);
  }

  @Get(':id/audit-events')
  @ApiOperation({ summary: 'Trilha de auditoria da solicitação' })
  @ApiOkResponse({ description: 'Eventos em ordem cronológica', type: AuditEventListDto })
  @ApiResponse({ status: 401, description: 'Ator não autenticado', type: ErrorDto })
  @ApiResponse({ status: 404, description: 'Solicitação não encontrada', type: ErrorDto })
  auditEvents(@CurrentActor() actor: Actor, @Param('id', uuid) id: string): Promise<AuditEventListDto> {
    return this.service.auditEvents(actor, id);
  }
}
