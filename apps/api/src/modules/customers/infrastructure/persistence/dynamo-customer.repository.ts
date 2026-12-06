import type { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import type { Customer } from '@modules/customers/domain/customer.entity';
import type { CustomerRepositoryPort } from '@modules/customers/domain/customer-repository.port';
import type { Email } from '@modules/customers/domain/email.value-object';
import type { InfrastructureError } from '@shared/domain-error';
import { DynamoRepository } from '@shared/infrastructure/dynamodb/dynamo.repository';
import { CUSTOMERS_BY_EMAIL_INDEX } from '@shared/infrastructure/dynamodb/tables';
import { map, type Result } from '@shared/result';
import { customerItemMapper } from './customer-item.mapper';

export class DynamoCustomerRepository
  extends DynamoRepository<Customer>
  implements CustomerRepositoryPort
{
  constructor(client: DynamoDBDocumentClient, tableName: string) {
    super(client, tableName, customerItemMapper);
  }

  findById(id: string): Promise<Result<Customer | null, InfrastructureError>> {
    return this.getById(id);
  }

  findByEmail(email: Email): Promise<Result<Customer | null, InfrastructureError>> {
    return this.queryFirst(CUSTOMERS_BY_EMAIL_INDEX, 'email', email.value);
  }

  async save(customer: Customer): Promise<Result<Customer, InfrastructureError>> {
    return map(await this.put(customer), () => customer);
  }
}
