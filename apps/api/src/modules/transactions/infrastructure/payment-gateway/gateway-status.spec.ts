import { toStatusMessage, toTransactionStatus } from './gateway-status';

describe('gateway status mapping', () => {
  it.each(['PENDING', 'APPROVED', 'DECLINED', 'VOIDED', 'ERROR'])('keeps %s', (status) => {
    expect(toTransactionStatus(status)).toBe(status);
  });

  it.each(['SOMETHING_NEW', undefined, 42])('treats %p as PENDING', (status) => {
    expect(toTransactionStatus(status)).toBe('PENDING');
  });

  it('trims and truncates status messages', () => {
    expect(toStatusMessage('  Fondos insuficientes ')).toBe('Fondos insuficientes');
    expect(toStatusMessage('x'.repeat(300))).toHaveLength(255);
  });

  it.each([null, '', '   ', 3])('drops empty status messages (%p)', (value) => {
    expect(toStatusMessage(value)).toBeUndefined();
  });
});
