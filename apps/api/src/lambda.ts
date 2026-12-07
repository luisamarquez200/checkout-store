import 'reflect-metadata';
import type { RequestListener } from 'node:http';
import serverlessExpress from '@codegenie/serverless-express';
import { NestFactory } from '@nestjs/core';
import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2, Context, Handler } from 'aws-lambda';
import { AppModule } from '@app/app.module';
import { configureApp } from '@app/app.setup';
import { loadLambdaConfig } from '@config/lambda-config';

type HttpHandler = Handler<APIGatewayProxyEventV2, APIGatewayProxyResultV2>;

const isRequestListener = (value: unknown): value is RequestListener => typeof value === 'function';

/** Boots Nest once per container; warm invocations reuse it. */
const bootstrap = async (): Promise<HttpHandler> => {
  const config = await loadLambdaConfig();
  if (!config.ok) throw new Error(`Invalid configuration: ${config.error.join(', ')}`);

  // Nest declares its options as a class but documents plain objects as the way to pass them.
  // eslint-disable-next-line @typescript-eslint/no-unsafe-class-instance-assignment
  const app = await NestFactory.create(AppModule.forRoot(config.value), { bufferLogs: true });
  await configureApp(app).init();
  const expressApp: unknown = app.getHttpAdapter().getInstance();
  if (!isRequestListener(expressApp)) throw new Error('The HTTP adapter is not Express');
  return serverlessExpress<APIGatewayProxyEventV2, APIGatewayProxyResultV2>({ app: expressApp });
};

let server: Promise<HttpHandler> | undefined;

export const handler = async (
  event: APIGatewayProxyEventV2,
  context: Context,
): Promise<APIGatewayProxyResultV2> => {
  server ??= bootstrap();
  const result = await (await server)(event, context, () => undefined);
  if (!result) throw new Error('The HTTP handler returned no response');
  return result;
};
