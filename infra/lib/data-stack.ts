import { RemovalPolicy, Stack, type StackProps } from 'aws-cdk-lib';
import { AttributeType, Billing, TableV2 } from 'aws-cdk-lib/aws-dynamodb';
import type { Construct } from 'constructs';
import { TABLE_PREFIX } from './settings';

export interface DataTables {
  products: TableV2;
  customers: TableV2;
  transactions: TableV2;
  deliveries: TableV2;
}

/** Same layout as apps/api/src/shared/infrastructure/dynamodb/tables.ts (PK `id` + GSIs). */
export class DataStack extends Stack {
  readonly tables: DataTables;

  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    const table = (name: string, index?: { name: string; attribute: string }) =>
      new TableV2(this, name, {
        tableName: `${TABLE_PREFIX}-${name}`,
        partitionKey: { name: 'id', type: AttributeType.STRING },
        billing: Billing.onDemand(),
        pointInTimeRecoverySpecification: { pointInTimeRecoveryEnabled: true },
        // Demo environment: `cdk destroy` leaves nothing behind.
        removalPolicy: RemovalPolicy.DESTROY,
        globalSecondaryIndexes: index && [
          {
            indexName: index.name,
            partitionKey: { name: index.attribute, type: AttributeType.STRING },
          },
        ],
      });

    this.tables = {
      products: table('products'),
      customers: table('customers', { name: 'by-email', attribute: 'email' }),
      transactions: table('transactions', { name: 'by-reference', attribute: 'reference' }),
      deliveries: table('deliveries'),
    };
  }
}
