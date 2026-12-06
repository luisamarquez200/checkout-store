import type { IncomingMessage, ServerResponse } from 'node:http';
import { createLoggerModule } from './logger.module';

type LevelFn = (req: IncomingMessage, res: ServerResponse, error?: Error) => string;

const levelFnOf = (): LevelFn => {
  const options = createLoggerModule('info').providers?.find(
    (provider: unknown) =>
      typeof provider === 'object' && provider !== null && 'useValue' in provider,
  ) as unknown as {
    useValue: { pinoHttp: { customLogLevel: LevelFn; redact: { paths: string[] } } };
  };
  return options.useValue.pinoHttp.customLogLevel;
};

describe('createLoggerModule', () => {
  const level = levelFnOf();
  const req = {} as IncomingMessage;
  const res = (statusCode: number) => ({ statusCode }) as ServerResponse;

  it.each([
    [200, undefined, 'info'],
    [404, undefined, 'warn'],
    [502, undefined, 'error'],
    [200, new Error('boom'), 'error'],
  ])('logs status %i (error: %p) as %s', (status, error, expected) => {
    expect(level(req, res(status), error)).toBe(expected);
  });
});
