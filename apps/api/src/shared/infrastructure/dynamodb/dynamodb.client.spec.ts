import { createDynamoDocumentClient } from './dynamodb.client';

describe('createDynamoDocumentClient', () => {
  it('points to a local endpoint with dummy credentials', async () => {
    const client = createDynamoDocumentClient({
      region: 'us-east-1',
      endpoint: 'http://localhost:8000',
    });

    await expect(client.config.credentials()).resolves.toMatchObject({ accessKeyId: 'local' });
    const endpoint = await client.config.endpoint?.();
    expect(endpoint?.hostname).toBe('localhost');
  });

  it('uses the default AWS endpoint when none is configured', () => {
    const client = createDynamoDocumentClient({ region: 'us-east-1' });

    expect(client.config.endpoint).toBeUndefined();
  });
});
