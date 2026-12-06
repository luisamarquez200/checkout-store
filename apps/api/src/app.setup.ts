import type { INestApplication } from '@nestjs/common';
import { HttpExceptionFilter } from './shared/infrastructure/http/http-exception.filter';
import { createValidationPipe } from './shared/infrastructure/http/validation.pipe';

export const API_PREFIX = 'api/v1';

export function configureApp(app: INestApplication): INestApplication {
  app.setGlobalPrefix(API_PREFIX);
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new HttpExceptionFilter());
  return app;
}
