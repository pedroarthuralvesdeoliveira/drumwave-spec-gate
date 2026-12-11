import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ApiExceptionFilter } from './http/api-exception.filter';

/**
 * Convenções que valem para qualquer entrega: validação estrita de payload,
 * erros no formato do contrato e o documento OpenAPI servido em /openapi.json.
 * O gate sobe a aplicação por aqui, então não há como a entrega escapar destas regras.
 */
export function configureApp(app: INestApplication): void {
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
  app.useGlobalFilters(new ApiExceptionFilter());

  const config = new DocumentBuilder()
    .setTitle('DrumWave Lab · DW-101 Solicitação de dados com certificado')
    .setDescription('Contrato congelado do ticket DW-101.')
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document, { jsonDocumentUrl: 'openapi.json' });
}
