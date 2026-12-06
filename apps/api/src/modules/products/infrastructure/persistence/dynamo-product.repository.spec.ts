import { GetCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';
import { setupDynamoMock } from '../../../../../test/fixtures/dynamodb';
import { buildProduct } from '../../../../../test/fixtures/products';
import { err, ok } from '../../../../shared/result';
import { infrastructureError } from '../../../../shared/domain-error';
import { DynamoProductRepository } from './dynamo-product.repository';

describe('DynamoProductRepository', () => {
  const { dynamo, client } = setupDynamoMock();
  const repository = new DynamoProductRepository(client, 'products');

  beforeEach(() => dynamo.reset());

  it('scans every page and sorts products by name', async () => {
    const zeta = buildProduct({ id: 'p-2', name: 'Zeta' });
    const alpha = buildProduct({ id: 'p-1', name: 'Alpha' });
    dynamo
      .on(ScanCommand)
      .resolvesOnce({ Items: [zeta], LastEvaluatedKey: { id: 'p-2' } })
      .resolvesOnce({ Items: [alpha] });

    await expect(repository.findAll()).resolves.toEqual(ok([alpha, zeta]));
    expect(dynamo.commandCalls(ScanCommand)).toHaveLength(2);
  });

  it('handles empty pages', async () => {
    dynamo.on(ScanCommand).resolves({});

    await expect(repository.findAll()).resolves.toEqual(ok([]));
  });

  it('finds a product by id', async () => {
    const product = buildProduct();
    dynamo.on(GetCommand, { TableName: 'products', Key: { id: product.id } }).resolves({
      Item: product,
    });

    await expect(repository.findById(product.id)).resolves.toEqual(ok(product));
  });

  it('returns null for a missing product', async () => {
    dynamo.on(GetCommand).resolves({});

    await expect(repository.findById('missing')).resolves.toEqual(ok(null));
  });

  it('wraps unexpected errors', async () => {
    dynamo.on(GetCommand).rejects(new Error('network'));

    await expect(repository.findById('p-1')).resolves.toEqual(
      err(infrastructureError('Persistence operation products.findById failed')),
    );
  });
});
