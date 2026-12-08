import { Logger } from '@nestjs/common';
import type { z } from 'zod';
import { type InfrastructureError, infrastructureError } from '@shared/domain-error';
import { err, type Result } from '@shared/result';

export type Item = Record<string, unknown>;

/** Translates an entity to its DynamoDB item and back; stored items are untrusted input. */
export interface ItemMapper<TEntity> {
  toItem(entity: TEntity): Item;
  fromItem(item: unknown): Result<TEntity, InfrastructureError>;
}

const logger = new Logger('ItemMapper');

const corrupted = (entity: string): InfrastructureError => {
  logger.error({ message: 'Corrupted item', entity });
  return infrastructureError(`Stored ${entity} is corrupted`);
};

export const parseItem = <TSchema extends z.ZodType, TEntity>(
  entity: string,
  schema: TSchema,
  item: unknown,
  build: (data: z.output<TSchema>) => Result<TEntity, unknown>,
): Result<TEntity, InfrastructureError> => {
  const parsed = schema.safeParse(item);
  if (!parsed.success) return err(corrupted(entity));
  const built = build(parsed.data);
  return built.ok ? built : err(corrupted(entity));
};
