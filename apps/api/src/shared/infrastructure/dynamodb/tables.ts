import type { CreateTableCommandInput } from '@aws-sdk/client-dynamodb';

export const TRANSACTIONS_BY_REFERENCE_INDEX = 'by-reference';
export const CUSTOMERS_BY_EMAIL_INDEX = 'by-email';

export interface TableNames {
  products: string;
  customers: string;
  transactions: string;
  deliveries: string;
}

export const buildTableNames = (prefix: string): TableNames => ({
  products: `${prefix}-products`,
  customers: `${prefix}-customers`,
  transactions: `${prefix}-transactions`,
  deliveries: `${prefix}-deliveries`,
});

const table = (
  TableName: string,
  index?: { name: string; attribute: string },
): CreateTableCommandInput => ({
  TableName,
  BillingMode: 'PAY_PER_REQUEST',
  KeySchema: [{ AttributeName: 'id', KeyType: 'HASH' }],
  AttributeDefinitions: [
    { AttributeName: 'id', AttributeType: 'S' },
    ...(index ? [{ AttributeName: index.attribute, AttributeType: 'S' as const }] : []),
  ],
  ...(index && {
    GlobalSecondaryIndexes: [
      {
        IndexName: index.name,
        KeySchema: [{ AttributeName: index.attribute, KeyType: 'HASH' }],
        Projection: { ProjectionType: 'ALL' },
      },
    ],
  }),
});

/** Table layout shared by the local setup script; the CDK stack mirrors it in AWS. */
export const buildTableDefinitions = (names: TableNames): CreateTableCommandInput[] => [
  table(names.products),
  table(names.customers, { name: CUSTOMERS_BY_EMAIL_INDEX, attribute: 'email' }),
  table(names.transactions, { name: TRANSACTIONS_BY_REFERENCE_INDEX, attribute: 'reference' }),
  table(names.deliveries),
];
