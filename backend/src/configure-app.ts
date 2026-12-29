import {
  Catch,
  HttpException,
  type ArgumentsHost,
  type ExceptionFilter,
  type INestApplication,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';

const codes: Record<number, string> = {
  400: 'VALIDATION_ERROR',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  429: 'TOO_MANY_REQUESTS',
};

@Catch(HttpException)
class ApiErrorFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const status = exception.getStatus();
    const body = exception.getResponse();
    const fields =
      typeof body === 'object' && 'fields' in body ? body.fields : undefined;
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(status)
      .json({
        error: {
          code: codes[status] ?? 'HTTP_ERROR',
          message: exception.message,
          fields,
        },
      });
  }
}

export function configureApp(app: INestApplication) {
  const origin = app.get(ConfigService).getOrThrow<string>('FRONTEND_URL');
  app.setGlobalPrefix('api/v1');
  app.enableCors({ origin, credentials: true });
  app.enableCsrfProtection({ trustedOrigins: [origin] });
  app.useGlobalFilters(new ApiErrorFilter());
}
