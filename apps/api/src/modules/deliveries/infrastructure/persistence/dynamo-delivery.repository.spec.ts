import { GetCommand } from '@aws-sdk/lib-dynamodb';
import { infrastructureError } from '@shared/domain-error';
import { err, ok } from '@shared/result';
import { aDelivery, anAddress } from '@test/builders/delivery.builder';
import { setupDynamoMock } from '@test/support/dynamodb-mock';
import { deliveryItemMapper, toAddressItem } from './delivery-item.mapper';
import { DynamoDeliveryRepository } from './dynamo-delivery.repository';

describe('DynamoDeliveryRepository', () => {
  const { dynamo, client } = setupDynamoMock();
  const repository = new DynamoDeliveryRepository(client, 'deliveries');
  const delivery = aDelivery().build();
  const item = deliveryItemMapper.toItem(delivery);

  beforeEach(() => dynamo.reset());

  it('maps a delivery to an item and back', () => {
    expect(item).toMatchObject({
      quantity: 1,
      status: 'PENDING',
      address: toAddressItem(anAddress()),
    });
    expect(deliveryItemMapper.fromItem(item)).toEqual(ok(delivery));
  });

  it('reports an item with an invalid quantity as corrupted', () => {
    expect(deliveryItemMapper.fromItem({ ...item, quantity: 0 })).toEqual(
      err(infrastructureError('Stored delivery is corrupted')),
    );
  });

  it('finds a delivery by id', async () => {
    dynamo.on(GetCommand).resolves({ Item: item });

    await expect(repository.findById(delivery.id)).resolves.toEqual(ok(delivery));
  });
});
