import { ApiProperty } from '@nestjs/swagger';
import { ArrayNotEmpty, IsArray, IsEnum, IsString, IsUUID, MinLength } from 'class-validator';
import { ActorType, AuditEventType, CertificateStatus, DataField, DataRequestStatus } from '@prisma/client';

export class ErrorDto {
  @ApiProperty()
  code: string;

  @ApiProperty()
  message: string;
}

export class CreateDataRequestDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  companyId: string;

  @ApiProperty({ isArray: true, enum: DataField, enumName: 'DataField' })
  @IsArray()
  @ArrayNotEmpty()
  @IsEnum(DataField, { each: true })
  scope: DataField[];

  @ApiProperty()
  @IsString()
  @MinLength(3)
  purpose: string;
}

export class IssueCertificateDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  dataRef: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  payloadHash: string;

  @ApiProperty({ isArray: true, enum: DataField, enumName: 'DataField' })
  @IsArray()
  @ArrayNotEmpty()
  @IsEnum(DataField, { each: true })
  scope: DataField[];
}

export class DataRequestDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ format: 'uuid' })
  subjectId: string;

  @ApiProperty({ format: 'uuid' })
  companyId: string;

  @ApiProperty({ enum: DataRequestStatus, enumName: 'DataRequestStatus' })
  status: DataRequestStatus;

  @ApiProperty({ type: [String] })
  scope: string[];

  @ApiProperty()
  purpose: string;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: string;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  acceptedAt: string | null;
}

export class CertificateDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ format: 'uuid' })
  requestId: string;

  @ApiProperty({ format: 'uuid' })
  subjectId: string;

  @ApiProperty({ format: 'uuid' })
  companyId: string;

  @ApiProperty({ enum: CertificateStatus, enumName: 'CertificateStatus' })
  status: CertificateStatus;

  @ApiProperty({ type: [String] })
  scope: string[];

  @ApiProperty({ type: String, nullable: true })
  dataRef: string | null;

  @ApiProperty({ type: String, nullable: true })
  payloadHash: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  issuedAt: string;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  revokedAt: string | null;

  @ApiProperty({ description: 'Score de confiabilidade do certificado para a pessoa titular' })
  trustScore: number;
}

export class AuditEventDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ format: 'uuid' })
  requestId: string;

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  certificateId: string | null;

  @ApiProperty({ enum: AuditEventType, enumName: 'AuditEventType' })
  type: AuditEventType;

  @ApiProperty({ enum: ActorType, enumName: 'ActorType' })
  actorType: ActorType;

  @ApiProperty({ format: 'uuid' })
  actorId: string;

  @ApiProperty({ type: String, format: 'date-time' })
  at: string;
}

export class AuditEventListDto {
  @ApiProperty({ type: [AuditEventDto] })
  events: AuditEventDto[];
}
