import { type Transaction, TransactionStatus } from '@/features/transaction';
import { PRODUCT_ID } from './product.builder';

export const TRANSACTION_ID = '9b2f7c1e-3d4a-4b5c-8d6e-7f8091a2b3c4';

class TransactionBuilder {
  private transaction: Transaction = {
    id: TRANSACTION_ID,
    reference: 'CS-MIKX2Z1A-9F3A01BC',
    productId: PRODUCT_ID,
    quantity: 1,
    status: TransactionStatus.PENDING,
    currency: 'COP',
    amounts: {
      productAmountInCents: 34_990_000,
      baseFeeInCents: 500_000,
      deliveryFeeInCents: 800_000,
      totalInCents: 36_290_000,
    },
    card: { brand: 'VISA', lastFour: '4242' },
  };

  withStatus(status: TransactionStatus, statusMessage?: string): this {
    this.transaction = { ...this.transaction, status, statusMessage };
    return this;
  }

  outOfStock(): this {
    this.transaction = {
      ...this.transaction,
      status: TransactionStatus.APPROVED,
      fulfillmentStatus: 'OUT_OF_STOCK',
    };
    return this;
  }

  build(): Transaction {
    return { ...this.transaction };
  }
}

export const aTransaction = (): TransactionBuilder => new TransactionBuilder();
