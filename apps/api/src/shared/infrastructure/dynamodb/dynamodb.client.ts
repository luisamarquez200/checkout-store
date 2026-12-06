import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import type { DynamoConfig } from '../../../config/app-config';

export const DYNAMODB_CLIENT = Symbol('DYNAMODB_CLIENT');

/** Local DynamoDB accepts any credentials; in AWS the Lambda role provides them. */
const LOCAL_CREDENTIALS = { accessKeyId: 'local', secretAccessKey: 'local' };

export const createDynamoDocumentClient = ({
  region,
  endpoint,
}: Pick<DynamoConfig, 'region' | 'endpoint'>): DynamoDBDocumentClient =>
  DynamoDBDocumentClient.from(
    new DynamoDBClient(
      endpoint ? { region, endpoint, credentials: LOCAL_CREDENTIALS } : { region },
    ),
    { marshallOptions: { removeUndefinedValues: true } },
  );
