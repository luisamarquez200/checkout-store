import type { CheckoutOrder } from '@/features/checkout';
import type { HttpClient, HttpResult } from '@/shared/lib/http-client';
import type { Transaction } from '@/features/transaction/domain/transaction';
import { transactionSchema } from './transaction.schema';

export interface TransactionsApi {
  create(order: CheckoutOrder): HttpResult<Transaction>;
  get(id: string): HttpResult<Transaction>;
}

export const createTransactionsApi = (http: HttpClient): TransactionsApi => ({
  create: (order) => http.post('/transactions', order, transactionSchema),
  get: (id) => http.get(`/transactions/${encodeURIComponent(id)}`, transactionSchema),
});
