import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export const SWAGGER_PATH = 'api/docs';

export const setupSwagger = (app: INestApplication): void => {
  const config = new DocumentBuilder()
    .setTitle('Checkout Store API')
    .setDescription(
      'Products with stock, credit card checkout through a sandbox payment gateway, deliveries and payment webhooks. Amounts are COP cents.',
    )
    .setVersion('1.0')
    .build();
  SwaggerModule.setup(SWAGGER_PATH, app, () => SwaggerModule.createDocument(app, config), {
    jsonDocumentUrl: `${SWAGGER_PATH}/json`,
  });
};
