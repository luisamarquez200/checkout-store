import { GetCommand, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { infrastructureError } from '@shared/domain-error';
import { err, ok } from '@shared/result';
import { aCustomer } from '@test/builders/customer.builder';
import { setupDynamoMock } from '@test/support/dynamodb-mock';
import { customerItemMapper } from './customer-item.mapper';
import { DynamoCustomerRepository } from './dynamo-customer.repository';

describe('DynamoCustomerRepository', () => {
  const { dynamo, client } = setupDynamoMock();
  const repository = new DynamoCustomerRepository(client, 'customers');
  const customer = aCustomer().build();
  const item = customerItemMapper.toItem(customer);

  beforeEach(() => dynamo.reset());

  it('maps a customer to an item with ISO dates and back', () => {
    expect(item).toEqual({
      id: customer.id,
      fullName: 'Ana Gómez',
      email: 'ana@example.com',
      phone: '3001234567',
      createdAt: customer.createdAt.toISOString(),
    });
    expect(customerItemMapper.fromItem(item)).toEqual(ok(customer));
  });

  it('reports an item with an invalid email as corrupted', () => {
    expect(customerItemMapper.fromItem({ ...item, email: 'bad' })).toEqual(
      err(infrastructureError('Stored customer is corrupted')),
    );
  });

  it('finds a customer by id', async () => {
    dynamo.on(GetCommand).resolves({ Item: item });

    await expect(repository.findById(customer.id)).resolves.toEqual(ok(customer));
  });

  it('finds a customer by email through the index', async () => {
    dynamo.on(QueryCommand).resolves({ Items: [item] });

    await expect(repository.findByEmail(customer.email)).resolves.toEqual(ok(customer));
    expect(dynamo.commandCalls(QueryCommand)[0]?.args[0].input).toEqual({
      TableName: 'customers',
      IndexName: 'by-email',
      KeyConditionExpression: '#key = :value',
      ExpressionAttributeNames: { '#key': 'email' },
      ExpressionAttributeValues: { ':value': 'ana@example.com' },
      Limit: 1,
    });
  });

  it('returns null for an unknown email', async () => {
    dynamo.on(QueryCommand).resolves({});

    await expect(repository.findByEmail(customer.email)).resolves.toEqual(ok(null));
  });

  it('wraps unexpected query errors', async () => {
    dynamo.on(QueryCommand).rejects(new Error('network'));

    await expect(repository.findByEmail(customer.email)).resolves.toEqual(
      err(infrastructureError('Persistence operation customers.query failed')),
    );
  });

  it('saves the customer item', async () => {
    dynamo.on(PutCommand).resolves({});

    await expect(repository.save(customer)).resolves.toEqual(ok(customer));
    expect(dynamo.commandCalls(PutCommand)[0]?.args[0].input).toMatchObject({
      TableName: 'customers',
      Item: item,
    });
  });

  it('wraps unexpected put errors', async () => {
    dynamo.on(PutCommand).rejects(new Error('network'));

    await expect(repository.save(customer)).resolves.toEqual(
      err(infrastructureError('Persistence operation customers.put failed')),
    );
  });
});
