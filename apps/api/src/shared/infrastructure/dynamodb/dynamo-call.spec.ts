import { ConditionalCheckFailedException } from '@aws-sdk/client-dynamodb';
import { Logger } from '@nestjs/common';
import { infrastructureError } from '@shared/domain-error';
import { isConditionalCheckFailure, toInfrastructureError } from './dynamo-call';

describe('dynamo call helpers', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  it('turns thrown errors into a generic infrastructure error', () => {
    const result = toInfrastructureError('get', new Error('secret details'));

    expect(result).toEqual(infrastructureError('Persistence operation get failed'));
  });

  it('logs only the error name', () => {
    const logged = jest.spyOn(Logger.prototype, 'error');

    toInfrastructureError('put', new TypeError('item with email ana@example.com'));
    toInfrastructureError('put', 'not an error');

    expect(logged).toHaveBeenNthCalledWith(1, { operation: 'put', error: 'TypeError' });
    expect(logged).toHaveBeenNthCalledWith(2, { operation: 'put', error: 'UnknownError' });
  });

  it('detects conditional check failures', () => {
    const conditional = new ConditionalCheckFailedException({ message: 'failed', $metadata: {} });

    expect(isConditionalCheckFailure(conditional)).toBe(true);
    expect(isConditionalCheckFailure(new Error('other'))).toBe(false);
  });
});
