import { ConditionalCheckFailedException } from '@aws-sdk/client-dynamodb';
import { Logger } from '@nestjs/common';
import { type InfrastructureError, infrastructureError } from '@shared/domain-error';

const logger = new Logger('DynamoDB');

/** Logs only the error name: items may contain personal data that must not reach the logs. */
export const toInfrastructureError = (operation: string, error: unknown): InfrastructureError => {
  logger.error({ operation, error: error instanceof Error ? error.name : 'UnknownError' });
  return infrastructureError(`Persistence operation ${operation} failed`);
};

export const isConditionalCheckFailure = (error: unknown): boolean =>
  error instanceof ConditionalCheckFailedException;
