import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '@app/app.module';
import { configureApp } from '@app/app.setup';
import { loadConfig } from '@config/app-config';

async function bootstrap(): Promise<void> {
  const config = loadConfig();
  if (!config.ok) {
    process.stderr.write(`Invalid configuration:\n- ${config.error.join('\n- ')}\n`);
    process.exit(1);
  }

  // Nest declares its options as a class but documents plain objects as the way to pass them.
  // eslint-disable-next-line @typescript-eslint/no-unsafe-class-instance-assignment
  const app = await NestFactory.create(AppModule.forRoot(config.value), { bufferLogs: true });
  await configureApp(app).listen(config.value.port);
}

void bootstrap();
