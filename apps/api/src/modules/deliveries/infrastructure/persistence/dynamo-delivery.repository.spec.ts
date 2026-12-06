import { GetCommand } from '@aws-sdk/lib-dynamodb';
import { buildDelivery } from '../../../../../test/fixtures/deliveries';
import { setupDynamoMock } from '../../../../../test/fixtures/dynamodb';
import { ok } from '../../../../shared/result';
import { DynamoDeliveryRepository } from './dynamo-delivery.repository';

describe('DynamoDeliveryRepository', () => {
  const { dynamo, client } = setupDynamoMock();
  const repository = new DynamoDeliveryRepository(client, 'deliveries');

  beforeEach(() => dynamo.reset());

  it('finds a delivery by id', async () => {
    const delivery = buildDelivery();
    dynamo.on(GetCommand, { TableName: 'deliveries', Key: { id: delivery.id } }).resolves({
      Item: delivery,
    });

    await expect(repository.findById(delivery.id)).resolves.toEqual(ok(delivery));
  });

  it('returns null for a missing delivery', async () => {
    dynamo.on(GetCommand).resolves({});

    await expect(repository.findById('missing')).resolves.toEqual(ok(null));
  });
});
