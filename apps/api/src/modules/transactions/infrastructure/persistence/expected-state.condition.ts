import type { ExpectedState } from '@modules/transactions/domain/transaction-repository.port';
import type { WriteCondition } from '@shared/infrastructure/dynamodb/dynamo.repository';

/** DynamoDB condition that only lets a write through while the stored state is the expected one. */
export const expectedStateCondition = ({
  status,
  fulfillmentStatus,
}: ExpectedState): WriteCondition => ({
  expression:
    fulfillmentStatus === undefined
      ? '#status = :status AND attribute_not_exists(#fulfillmentStatus)'
      : '#status = :status AND #fulfillmentStatus = :fulfillmentStatus',
  names: { '#status': 'status', '#fulfillmentStatus': 'fulfillmentStatus' },
  values:
    fulfillmentStatus === undefined
      ? { ':status': status }
      : { ':status': status, ':fulfillmentStatus': fulfillmentStatus },
});
