import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import type { Response } from 'express';
import { AppLogger } from '../logging/app-logger';

const CODE_BY_STATUS: Record<number, string> = {
  400: 'bad_request',
  401: 'unauthorized',
  403: 'forbidden',
  404: 'not_found',
  409: 'conflict',
  422: 'unprocessable_entity',
};

const logger = new AppLogger('http');

/** Todo erro sai no formato do contrato: { code, message }. */
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    if (!(exception instanceof HttpException)) {
      logger.error('http.unhandled_error', { message: (exception as Error)?.message });
      response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({ code: 'internal_error', message: 'Erro interno.' });
      return;
    }
    const status = exception.getStatus();
    const body = exception.getResponse();
    let code = CODE_BY_STATUS[status] ?? 'error';
    let message = exception.message;
    if (typeof body === 'object' && body !== null) {
      const payload = body as Record<string, unknown>;
      if (typeof payload.code === 'string') code = payload.code;
      if (Array.isArray(payload.message)) message = payload.message.join('; ');
      else if (typeof payload.message === 'string') message = payload.message;
    }
    response.status(status).json({ code, message });
  }
}
