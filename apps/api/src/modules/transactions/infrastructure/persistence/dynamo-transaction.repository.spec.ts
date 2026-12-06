import { ConditionalCheckFailedException } from '@aws-sdk/client-dynamodb';
import { GetCommand, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import {
  AWAITING_FULFILLMENT_STATE,
  PENDING_STATE,
} from '@modules/transactions/domain/transaction-repository.port';
import { TransactionStatus } from '@modules/transactions/domain/transaction.entity';
import { infrastructureError, notFound } from '@shared/domain-error';
import { err, ok } from '@shared/result';
import { DELIVERY_ID } from '@test/builders/delivery.builder';
import { aTransaction, REFERENCE } from '@test/builders/transaction.builder';
import { LATER } from '@test/support/time';
import { setupDynamoMock } from '@test/support/dynamodb-mock';
import { unwrap } from '@test/support/unwrap';
import { DynamoTransactionRepository } from './dynamo-transaction.repository';
import { expectedStateCondition } from './expected-state.condition';
import { transactionItemMapper } from './transaction-item.mapper';

const conditionalFailure = () =>
  new ConditionalCheckFailedException({ message: 'condition failed', $metadata: {} });

describe('DynamoTransactionRepository', () => {
  const { dynamo, client } = setupDynamoMock();
  const repository = new DynamoTransactionRepository(client, 'transactions');
  const pending = aTransaction().build();
  const approved = unwrap(pending.finalize({ status: TransactionStatus.APPROVED }, LATER));

  beforeEach(() => dynamo.reset());

  describe('item mapping', () => {
    it('stores amounts in cents and dates as ISO strings, and reads them back', () => {
      const fulfilled = aTransaction().fulfilled(DELIVERY_ID).build();
      const item = transactionItemMapper.toItem(fulfilled);

      expect(item).toMatchObject({
        reference: REFERENCE,
        quantity: 1,
        amounts: {
          productInCents: 25_000_000,
          baseFeeInCents: 500_000,
          deliveryFeeInCents: 800_000,
          totalInCents: 26_300_000,
        },
        currency: 'COP',
        card: { brand: 'VISA', lastFour: '4242' },
        fulfillmentStatus: 'FULFILLED',
        deliveryId: DELIVERY_ID,
        createdAt: fulfilled.createdAt.toISOString(),
      });
      expect(transactionItemMapper.fromItem(item)).toEqual(ok(fulfilled));
    });

    it.each([
      ['an unknown status', { status: 'LOST' }],
      ['a malformed reference', { reference: 'lower case' }],
      [
        'a negative amount',
        {
          amounts: {
            productInCents: -1,
            baseFeeInCents: 0,
            deliveryFeeInCents: 0,
            totalInCents: 0,
          },
        },
      ],
    ])('reports an item with %s as corrupted', (_case, changes) => {
      const item = { ...transactionItemMapper.toItem(pending), ...changes };

      expect(transactionItemMapper.fromItem(item)).toEqual(
        err(infrastructureError('Stored transaction is corrupted')),
      );
    });
  });

  describe('create', () => {
    it('puts the transaction only if the id is new', async () => {
      dynamo.on(PutCommand).resolves({});

      await expect(repository.create(pending)).resolves.toEqual(ok(pending));
      expect(dynamo.commandCalls(PutCommand)[0]?.args[0].input).toMatchObject({
        TableName: 'transactions',
        Item: transactionItemMapper.toItem(pending),
        ConditionExpression: 'attribute_not_exists(id)',
      });
    });

    it('fails when the id already exists', async () => {
      dynamo.on(PutCommand).rejects(conditionalFailure());

      await expect(repository.create(pending)).resolves.toEqual(
        err(infrastructureError(`Transaction ${pending.id} already exists`)),
      );
    });

    it('wraps unexpected errors', async () => {
      dynamo.on(PutCommand).rejects(new Error('network'));

      await expect(repository.create(pending)).resolves.toEqual(
        err(infrastructureError('Persistence operation transactions.put failed')),
      );
    });
  });

  describe('queries', () => {
    it('finds by id with a consistent read', async () => {
      dynamo.on(GetCommand).resolves({ Item: transactionItemMapper.toItem(pending) });

      await expect(repository.findById(pending.id)).resolves.toEqual(ok(pending));
      expect(dynamo.commandCalls(GetCommand)[0]?.args[0].input).toMatchObject({
        ConsistentRead: true,
      });
    });

    it('finds by reference through the index', async () => {
      dynamo.on(QueryCommand).resolves({ Items: [transactionItemMapper.toItem(pending)] });

      await expect(repository.findByReference(REFERENCE)).resolves.toEqual(ok(pending));
      expect(dynamo.commandCalls(QueryCommand)[0]?.args[0].input).toMatchObject({
        IndexName: 'by-reference',
        ExpressionAttributeValues: { ':value': REFERENCE },
      });
    });
  });

  describe('saveIf', () => {
    it('writes only while the stored state is the expected one', async () => {
      dynamo.on(PutCommand).resolves({});

      await expect(repository.saveIf(approved, PENDING_STATE)).resolves.toEqual(
        ok({ saved: true, transaction: approved }),
      );
      expect(dynamo.commandCalls(PutCommand)[0]?.args[0].input).toMatchObject({
        ConditionExpression: '#status = :status AND attribute_not_exists(#fulfillmentStatus)',
        ExpressionAttributeValues: { ':status': 'PENDING' },
      });
    });

    it('returns the stored transaction when another writer got there first', async () => {
      const declined = aTransaction().withStatus(TransactionStatus.DECLINED).build();
      dynamo.on(PutCommand).rejects(conditionalFailure());
      dynamo.on(GetCommand).resolves({ Item: transactionItemMapper.toItem(declined) });

      await expect(repository.saveIf(approved, PENDING_STATE)).resolves.toEqual(
        ok({ saved: false, current: declined }),
      );
    });

    it('returns NOT_FOUND when the transaction disappeared', async () => {
      dynamo.on(PutCommand).rejects(conditionalFailure());
      dynamo.on(GetCommand).resolves({});

      await expect(repository.saveIf(approved, PENDING_STATE)).resolves.toEqual(
        err(notFound('Transaction', approved.id)),
      );
    });

    it('propagates errors while reloading after a failed condition', async () => {
      dynamo.on(PutCommand).rejects(conditionalFailure());
      dynamo.on(GetCommand).rejects(new Error('network'));

      await expect(repository.saveIf(approved, PENDING_STATE)).resolves.toEqual(
        err(infrastructureError('Persistence operation transactions.get failed')),
      );
    });

    it('wraps unexpected write errors', async () => {
      dynamo.on(PutCommand).rejects(new Error('network'));

      await expect(repository.saveIf(approved, PENDING_STATE)).resolves.toEqual(
        err(infrastructureError('Persistence operation transactions.put failed')),
      );
    });
  });

  it('builds a condition on the fulfillment status when one is expected', () => {
    expect(
      expectedStateCondition({ ...AWAITING_FULFILLMENT_STATE, fulfillmentStatus: 'FULFILLED' }),
    ).toEqual({
      expression: '#status = :status AND #fulfillmentStatus = :fulfillmentStatus',
      names: { '#status': 'status', '#fulfillmentStatus': 'fulfillmentStatus' },
      values: { ':status': 'APPROVED', ':fulfillmentStatus': 'FULFILLED' },
    });
  });
});
