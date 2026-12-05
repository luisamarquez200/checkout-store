import type { INestApplication } from '@nestjs/common';

export const API_PREFIX = 'api/v1';

export function configureApp(app: INestApplication): INestApplication {
  app.setGlobalPrefix(API_PREFIX);
  return app;
}
