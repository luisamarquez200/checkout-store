import { CreateTableCommand, ListTablesCommand } from '@aws-sdk/client-dynamodb';
import { createDynamoDocumentClient } from '../src/shared/infrastructure/dynamodb/dynamodb.client';
import {
  buildTableDefinitions,
  buildTableNames,
} from '../src/shared/infrastructure/dynamodb/tables';
import { readDynamoEnv } from './script-env';

async function main(): Promise<void> {
  const env = readDynamoEnv();
  const client = createDynamoDocumentClient(env);
  const { TableNames: existing = [] } = await client.send(new ListTablesCommand({}));

  for (const definition of buildTableDefinitions(buildTableNames(env.tablePrefix))) {
    if (existing.includes(definition.TableName ?? '')) {
      process.stdout.write(`= ${definition.TableName} already exists\n`);
      continue;
    }
    await client.send(new CreateTableCommand(definition));
    process.stdout.write(`+ ${definition.TableName} created\n`);
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`Table setup failed: ${String(error)}\n`);
  process.exitCode = 1;
});
