import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { Response } from 'express';
import { ApiException } from '../exceptions/api.exception.js';

/**
 * Keeps the original error contract:
 * - `{ error: string }` or `{ error: string, code: string }`
 * - unknown routes return `{ error: 'Route not found' }`
 * - unexpected errors return the generic 500 message
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    if (exception instanceof ApiException) {
      response.status(exception.getStatus()).send({
        error: exception.message,
        ...(exception.code ? { code: exception.code } : {}),
      });
      return;
    }

    if (exception instanceof NotFoundException) {
      response.status(HttpStatus.NOT_FOUND).send({ error: 'Route not found' });
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const message =
        typeof body === 'string'
          ? body
          : ((body as { message?: string | string[] }).message ??
            exception.message);

      response.status(status).send({
        error: Array.isArray(message) ? message.join(', ') : message,
      });
      return;
    }

    this.logger.error(
      exception instanceof Error ? exception.stack : String(exception),
    );
    response
      .status(HttpStatus.INTERNAL_SERVER_ERROR)
      .send({ error: 'Something went wrong on our side. Please try again.' });
  }
}
