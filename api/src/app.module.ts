import { Controller, Get, Module } from '@nestjs/common';
import { ApiOkResponse, ApiProperty, ApiTags } from '@nestjs/swagger';
import { ActorGuard } from './auth/actor.guard';
import { CertificatesController } from './certificates/certificates.controller';
import { CertificatesService } from './certificates/certificates.service';
import { DataRequestsController } from './data-requests/data-requests.controller';
import { DataRequestsService } from './data-requests/data-requests.service';
import { PrismaService } from './prisma.service';

class HealthDto {
  @ApiProperty()
  status: string;
}

@ApiTags('health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOkResponse({ type: HealthDto })
  check(): HealthDto {
    return { status: 'ok' };
  }
}

@Module({
  controllers: [HealthController, DataRequestsController, CertificatesController],
  providers: [PrismaService, ActorGuard, DataRequestsService, CertificatesService],
  exports: [PrismaService],
})
export class AppModule {}
