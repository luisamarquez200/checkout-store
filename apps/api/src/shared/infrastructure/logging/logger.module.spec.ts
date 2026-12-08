import { correlationIdFrom, logLevelFor } from './logger.module';

describe('logLevelFor', () => {
  it.each([
    [200, undefined, 'info'],
    [404, undefined, 'warn'],
    [502, undefined, 'error'],
    [200, new Error('boom'), 'error'],
  ])('logs status %i (error: %p) as %s', (status, error, expected) => {
    expect(logLevelFor(status, error)).toBe(expected);
  });
});

describe('correlationIdFrom', () => {
  const generate = () => 'generated-id';

  it('reuses a well-formed incoming id', () => {
    expect(correlationIdFrom('abc-123', generate)).toBe('abc-123');
  });

  it.each([undefined, ['a', 'b'], 'with spaces', 'x'.repeat(65)])(
    'generates a new id instead of %p',
    (header) => {
      expect(correlationIdFrom(header, generate)).toBe('generated-id');
    },
  );

  it('generates uuids by default', () => {
    expect(correlationIdFrom(undefined)).toMatch(/^[0-9a-f-]{36}$/);
  });
});
