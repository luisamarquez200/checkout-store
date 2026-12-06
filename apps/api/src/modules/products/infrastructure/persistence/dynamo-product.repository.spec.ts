import { GetCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';
import { infrastructureError } from '@shared/domain-error';
import { err, ok } from '@shared/result';
import { aProduct } from '@test/builders/product.builder';
import { setupDynamoMock } from '@test/support/dynamodb-mock';
import { DynamoProductRepository } from './dynamo-product.repository';
import { productItemMapper } from './product-item.mapper';

describe('DynamoProductRepository', () => {
  const { dynamo, client } = setupDynamoMock();
  const repository = new DynamoProductRepository(client, 'products');
  const keyboard = aProduct().withId('p-2').withName('Teclado').build();
  const headphones = aProduct().withId('p-1').withName('Audífonos').build();

  beforeEach(() => dynamo.reset());

  it('stores products as plain items and reads them back as the same entity', () => {
    const item = productItemMapper.toItem(headphones);

    expect(item).toEqual({
      id: 'p-1',
      name: 'Audífonos',
      description: headphones.description,
      priceInCents: 25_000_000,
      currency: 'COP',
      stock: 5,
      imageUrl: headphones.imageUrl,
    });
    expect(productItemMapper.fromItem(item)).toEqual(ok(headphones));
  });

  it('lists every page of products sorted by name', async () => {
    dynamo
      .on(ScanCommand)
      .resolvesOnce({
        Items: [productItemMapper.toItem(keyboard)],
        LastEvaluatedKey: { id: 'p-2' },
      })
      .resolvesOnce({ Items: [productItemMapper.toItem(headphones)] });

    await expect(repository.findAll()).resolves.toEqual(ok([headphones, keyboard]));
  });

  it('handles an empty table', async () => {
    dynamo.on(ScanCommand).resolves({});

    await expect(repository.findAll()).resolves.toEqual(ok([]));
  });

  it('finds a product by id', async () => {
    dynamo.on(GetCommand).resolves({ Item: productItemMapper.toItem(headphones) });

    await expect(repository.findById('p-1')).resolves.toEqual(ok(headphones));
    expect(dynamo.commandCalls(GetCommand)[0]?.args[0].input).toEqual({
      TableName: 'products',
      Key: { id: 'p-1' },
      ConsistentRead: false,
    });
  });

  it('returns null for a missing product', async () => {
    dynamo.on(GetCommand).resolves({});

    await expect(repository.findById('missing')).resolves.toEqual(ok(null));
  });

  it.each([
    ['fails the schema', { id: 'p-1', name: 'x' }],
    ['breaks a domain rule', { ...productItemMapper.toItem(headphones), stock: -3 }],
    ['has a fractional price', { ...productItemMapper.toItem(headphones), priceInCents: 1.5 }],
  ])('reports a stored item that %s as corrupted', async (_case, item) => {
    dynamo.on(ScanCommand).resolves({ Items: [item] });

    await expect(repository.findAll()).resolves.toEqual(
      err(infrastructureError('Stored product is corrupted')),
    );
  });

  it('wraps unexpected scan errors', async () => {
    dynamo.on(ScanCommand).rejects(new Error('network'));

    await expect(repository.findAll()).resolves.toEqual(
      err(infrastructureError('Persistence operation products.scan failed')),
    );
  });

  it('wraps unexpected get errors', async () => {
    dynamo.on(GetCommand).rejects(new Error('network'));

    await expect(repository.findById('p-1')).resolves.toEqual(
      err(infrastructureError('Persistence operation products.get failed')),
    );
  });
});
