import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { QueryFailedError } from 'typeorm';

/**
 * Every error response has the same shape:
 * { statusCode, message, errors?, path, timestamp }
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let errors: string[] | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse() as any;
      if (typeof body === 'string') {
        message = body;
      } else if (Array.isArray(body?.message)) {
        // class-validator errors
        errors = body.message;
        message = 'Validation failed';
      } else {
        message = body?.message ?? exception.message;
      }
    } else if (exception instanceof QueryFailedError) {
      const code = (exception as any).code;
      if (code === '23505') {
        status = HttpStatus.CONFLICT;
        message = 'A record with this value already exists';
      } else if (code === '23503') {
        status = HttpStatus.CONFLICT;
        message = 'This record is referenced by other records';
      } else {
        this.logger.error(exception.message, exception.stack);
      }
    } else {
      this.logger.error(
        (exception as Error)?.message ?? String(exception),
        (exception as Error)?.stack,
      );
    }

    response.status(status).json({
      statusCode: status,
      message,
      ...(errors && { errors }),
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }
}
