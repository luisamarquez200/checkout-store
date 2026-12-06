import { GetCommand, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { buildCustomer } from '../../../../../test/fixtures/customers';
import { setupDynamoMock } from '../../../../../test/fixtures/dynamodb';
import { infrastructureError } from '../../../../shared/domain-error';
import { err, ok } from '../../../../shared/result';
import { DynamoCustomerRepository } from './dynamo-customer.repository';

describe('DynamoCustomerRepository', () => {
  const { dynamo, client } = setupDynamoMock();
  const repository = new DynamoCustomerRepository(client, 'customers');
  const customer = buildCustomer();

  beforeEach(() => dynamo.reset());

  it('finds a customer by id', async () => {
    dynamo.on(GetCommand).resolves({ Item: customer });

    await expect(repository.findById(customer.id)).resolves.toEqual(ok(customer));
  });

  it('returns null for a missing id', async () => {
    dynamo.on(GetCommand).resolves({});

    await expect(repository.findById('missing')).resolves.toEqual(ok(null));
  });

  it('finds a customer by email through the index', async () => {
    dynamo.on(QueryCommand).resolves({ Items: [customer] });

    await expect(repository.findByEmail(customer.email)).resolves.toEqual(ok(customer));
    expect(dynamo.commandCalls(QueryCommand)[0]?.args[0].input).toMatchObject({
      IndexName: 'by-email',
      ExpressionAttributeValues: { ':email': customer.email },
    });
  });

  it('returns null for an unknown email', async () => {
    dynamo.on(QueryCommand).resolves({});

    await expect(repository.findByEmail('new@example.com')).resolves.toEqual(ok(null));
  });

  it('saves a customer', async () => {
    dynamo.on(PutCommand).resolves({});

    await expect(repository.save(customer)).resolves.toEqual(ok(customer));
    expect(dynamo.commandCalls(PutCommand)[0]?.args[0].input).toEqual({
      TableName: 'customers',
      Item: customer,
    });
  });

  it('wraps unexpected errors', async () => {
    dynamo.on(PutCommand).rejects(new Error('network'));

    await expect(repository.save(customer)).resolves.toEqual(
      err(infrastructureError('Persistence operation customers.save failed')),
    );
  });
});
