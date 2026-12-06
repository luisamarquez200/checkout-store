import { ConditionalCheckFailedException } from '@aws-sdk/client-dynamodb';
import { GetCommand, PutCommand, QueryCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { setupDynamoMock } from '../../../../../test/fixtures/dynamodb';
import { buildTransaction } from '../../../../../test/fixtures/transactions';
import { infrastructureError, notFound } from '../../../../shared/domain-error';
import { err, ok } from '../../../../shared/result';
import { DynamoTransactionRepository } from './dynamo-transaction.repository';

const conditionalFailure = () =>
  new ConditionalCheckFailedException({ message: 'condition failed', $metadata: {} });

describe('DynamoTransactionRepository', () => {
  const { dynamo, client } = setupDynamoMock();
  const repository = new DynamoTransactionRepository(client, 'transactions');
  const pending = buildTransaction();
  const updatedAt = '2026-03-01T12:00:00.000Z';

  beforeEach(() => dynamo.reset());

  const lastUpdateInput = () => dynamo.commandCalls(UpdateCommand).at(-1)?.args[0].input;

  describe('create', () => {
    it('puts the transaction only if the id is new', async () => {
      dynamo.on(PutCommand).resolves({});

      await expect(repository.create(pending)).resolves.toEqual(ok(pending));
      expect(dynamo.commandCalls(PutCommand)[0]?.args[0].input).toEqual({
        TableName: 'transactions',
        Item: pending,
        ConditionExpression: 'attribute_not_exists(id)',
      });
    });

    it('wraps unexpected errors', async () => {
      dynamo.on(PutCommand).rejects(new Error('network'));

      await expect(repository.create(pending)).resolves.toEqual(
        err(infrastructureError('Persistence operation transactions.create failed')),
      );
    });
  });

  describe('queries', () => {
    it('finds by id with a consistent read', async () => {
      dynamo.on(GetCommand).resolves({ Item: pending });

      await expect(repository.findById(pending.id)).resolves.toEqual(ok(pending));
      expect(dynamo.commandCalls(GetCommand)[0]?.args[0].input).toMatchObject({
        ConsistentRead: true,
      });
    });

    it('returns null for a missing id', async () => {
      dynamo.on(GetCommand).resolves({});

      await expect(repository.findById('missing')).resolves.toEqual(ok(null));
    });

    it('finds by reference through the index', async () => {
      dynamo.on(QueryCommand).resolves({ Items: [pending] });

      await expect(repository.findByReference(pending.reference)).resolves.toEqual(ok(pending));
      expect(dynamo.commandCalls(QueryCommand)[0]?.args[0].input).toMatchObject({
        IndexName: 'by-reference',
        ExpressionAttributeValues: { ':reference': pending.reference },
      });
    });

    it('returns null for an unknown reference', async () => {
      dynamo.on(QueryCommand).resolves({});

      await expect(repository.findByReference('unknown')).resolves.toEqual(ok(null));
    });
  });

  describe('attachExternalId', () => {
    it('sets the external id while the transaction is pending', async () => {
      const updated = { ...pending, externalId: 'ext-1', updatedAt };
      dynamo.on(UpdateCommand).resolves({ Attributes: updated });

      await expect(repository.attachExternalId(pending.id, 'ext-1', updatedAt)).resolves.toEqual(
        ok(updated),
      );
      expect(lastUpdateInput()).toEqual({
        TableName: 'transactions',
        Key: { id: pending.id },
        ReturnValues: 'ALL_NEW',
        UpdateExpression: 'SET #externalId = :externalId, #updatedAt = :updatedAt',
        ConditionExpression: '#status = :pending',
        ExpressionAttributeNames: {
          '#externalId': 'externalId',
          '#updatedAt': 'updatedAt',
          '#status': 'status',
        },
        ExpressionAttributeValues: {
          ':externalId': 'ext-1',
          ':updatedAt': updatedAt,
          ':pending': 'PENDING',
        },
      });
    });

    it('returns the current transaction when it is no longer pending', async () => {
      const approved = buildTransaction({ status: 'APPROVED' });
      dynamo.on(UpdateCommand).rejects(conditionalFailure());
      dynamo.on(GetCommand).resolves({ Item: approved });

      await expect(repository.attachExternalId(pending.id, 'ext-1', updatedAt)).resolves.toEqual(
        ok(approved),
      );
    });

    it('returns NOT_FOUND when the transaction does not exist', async () => {
      dynamo.on(UpdateCommand).rejects(conditionalFailure());
      dynamo.on(GetCommand).resolves({});

      await expect(repository.attachExternalId('missing', 'ext-1', updatedAt)).resolves.toEqual(
        err(notFound('Transaction', 'missing')),
      );
    });

    it('wraps unexpected errors', async () => {
      dynamo.on(UpdateCommand).rejects(new Error('network'));

      await expect(repository.attachExternalId(pending.id, 'ext-1', updatedAt)).resolves.toEqual(
        err(infrastructureError('Persistence operation transactions.update failed')),
      );
    });
  });

  describe('finalizeIfPending', () => {
    it('transitions a pending transaction, skipping undefined fields', async () => {
      const declined = { ...pending, status: 'DECLINED' as const, updatedAt };
      dynamo.on(UpdateCommand).resolves({ Attributes: declined });

      const result = await repository.finalizeIfPending(pending.id, {
        status: 'DECLINED',
        externalId: undefined,
        statusMessage: 'Insufficient funds',
        updatedAt,
      });

      expect(result).toEqual(ok({ transitioned: true, transaction: declined }));
      expect(lastUpdateInput()).toMatchObject({
        UpdateExpression:
          'SET #status = :status, #statusMessage = :statusMessage, #updatedAt = :updatedAt',
        ConditionExpression: '#status = :pending',
      });
    });

    it('reports no transition when the transaction was already final', async () => {
      const approved = buildTransaction({ status: 'APPROVED' });
      dynamo.on(UpdateCommand).rejects(conditionalFailure());
      dynamo.on(GetCommand).resolves({ Item: approved });

      await expect(
        repository.finalizeIfPending(pending.id, { status: 'APPROVED', updatedAt }),
      ).resolves.toEqual(ok({ transitioned: false, transaction: approved }));
    });

    it('returns NOT_FOUND when the transaction does not exist', async () => {
      dynamo.on(UpdateCommand).rejects(conditionalFailure());
      dynamo.on(GetCommand).resolves({});

      await expect(
        repository.finalizeIfPending('missing', { status: 'APPROVED', updatedAt }),
      ).resolves.toEqual(err(notFound('Transaction', 'missing')));
    });

    it('wraps unexpected errors', async () => {
      dynamo.on(UpdateCommand).rejects(new Error('network'));

      await expect(
        repository.finalizeIfPending(pending.id, { status: 'APPROVED', updatedAt }),
      ).resolves.toMatchObject({ ok: false, error: { type: 'INFRASTRUCTURE_ERROR' } });
    });
  });

  describe('markOutOfStock', () => {
    it('flags an approved transaction that was not fulfilled', async () => {
      const flagged = buildTransaction({ status: 'APPROVED', fulfillmentStatus: 'OUT_OF_STOCK' });
      dynamo.on(UpdateCommand).resolves({ Attributes: flagged });

      await expect(repository.markOutOfStock(pending.id, updatedAt)).resolves.toEqual(ok(flagged));
      expect(lastUpdateInput()).toMatchObject({
        ConditionExpression: '#status = :approved AND attribute_not_exists(#fulfillmentStatus)',
        ExpressionAttributeValues: {
          ':fulfillmentStatus': 'OUT_OF_STOCK',
          ':approved': 'APPROVED',
        },
      });
    });

    it('returns the current transaction when the condition fails', async () => {
      const fulfilled = buildTransaction({ status: 'APPROVED', fulfillmentStatus: 'FULFILLED' });
      dynamo.on(UpdateCommand).rejects(conditionalFailure());
      dynamo.on(GetCommand).resolves({ Item: fulfilled });

      await expect(repository.markOutOfStock(pending.id, updatedAt)).resolves.toEqual(
        ok(fulfilled),
      );
    });

    it('propagates infrastructure errors', async () => {
      dynamo.on(UpdateCommand).rejects(new Error('network'));

      await expect(repository.markOutOfStock(pending.id, updatedAt)).resolves.toMatchObject({
        ok: false,
      });
    });

    it('propagates errors while reading the current transaction', async () => {
      dynamo.on(UpdateCommand).rejects(conditionalFailure());
      dynamo.on(GetCommand).rejects(new Error('network'));

      await expect(
        repository.finalizeIfPending(pending.id, { status: 'APPROVED', updatedAt }),
      ).resolves.toEqual(
        err(infrastructureError('Persistence operation transactions.findById failed')),
      );
    });
  });
});
