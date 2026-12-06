import 'reflect-metadata';
import { existsSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '@app/app.module';
import { configureApp } from '@app/app.setup';
import { loadConfig } from '@config/app-config';

async function bootstrap(): Promise<void> {
  if (existsSync('.env')) process.loadEnvFile('.env');

  const config = loadConfig(process.env);
  if (!config.ok) {
    process.stderr.write(`Invalid configuration:\n- ${config.error.join('\n- ')}\n`);
    process.exit(1);
  }

  const app = configureApp(
    await NestFactory.create(AppModule.forRoot(config.value), { bufferLogs: true }),
  );
  await app.listen(config.value.port);
}

void bootstrap();
