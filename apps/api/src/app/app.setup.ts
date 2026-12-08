import type { INestApplication } from '@nestjs/common';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { APP_CONFIG, type AppConfig } from '@config/app-config';
import { HttpExceptionFilter } from '@shared/infrastructure/http/http-exception.filter';
import { setupSwagger } from '@shared/infrastructure/http/swagger';
import { createValidationPipe } from '@shared/infrastructure/http/validation.pipe';
import { CORRELATION_ID_HEADER } from '@shared/infrastructure/logging/logger.module';

export const API_PREFIX = 'api/v1';

export function configureApp(app: INestApplication): INestApplication {
  const config = app.get<AppConfig>(APP_CONFIG);

  app.useLogger(app.get(Logger));
  app.use(helmet());
  if (config.corsOrigins.length > 0) {
    app.enableCors({
      origin: config.corsOrigins,
      methods: ['GET', 'POST'],
      allowedHeaders: ['Content-Type', CORRELATION_ID_HEADER],
      exposedHeaders: [CORRELATION_ID_HEADER],
      maxAge: 600,
    });
  }
  app.setGlobalPrefix(API_PREFIX);
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new HttpExceptionFilter());
  setupSwagger(app);
  return app;
}
