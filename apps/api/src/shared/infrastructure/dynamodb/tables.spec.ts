import { buildTableDefinitions, buildTableNames } from './tables';

describe('dynamodb tables', () => {
  const names = buildTableNames('shop-test');

  it('prefixes every table name', () => {
    expect(names).toEqual({
      products: 'shop-test-products',
      customers: 'shop-test-customers',
      transactions: 'shop-test-transactions',
      deliveries: 'shop-test-deliveries',
    });
  });

  it('defines on-demand tables keyed by id', () => {
    const definitions = buildTableDefinitions(names);

    expect(definitions.map((definition) => definition.TableName)).toEqual(Object.values(names));
    definitions.forEach((definition) => {
      expect(definition.BillingMode).toBe('PAY_PER_REQUEST');
      expect(definition.KeySchema).toEqual([{ AttributeName: 'id', KeyType: 'HASH' }]);
    });
  });

  it('indexes transactions by reference and customers by email', () => {
    const [products, customers, transactions] = buildTableDefinitions(names);

    expect(products?.GlobalSecondaryIndexes).toBeUndefined();
    expect(customers?.GlobalSecondaryIndexes?.[0]).toMatchObject({
      IndexName: 'by-email',
      KeySchema: [{ AttributeName: 'email', KeyType: 'HASH' }],
    });
    expect(transactions?.GlobalSecondaryIndexes?.[0]).toMatchObject({
      IndexName: 'by-reference',
      KeySchema: [{ AttributeName: 'reference', KeyType: 'HASH' }],
    });
  });
});
