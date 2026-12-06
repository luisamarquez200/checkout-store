import { HttpErrorKind } from '@/shared/lib/http-client';
import { err, ok } from '@/shared/lib/result';
import { A_CARD_SUMMARY } from '@test/builders/checkout.builder';
import { aTransaction, TRANSACTION_ID } from '@test/builders/transaction.builder';
import { FakeHttpClient } from '@test/fakes/fake-http-client';
import { createTransactionsApi } from './transactions.api';

const ORDER = {
  productId: 'p-1',
  quantity: 1,
  customer: { fullName: 'Ana Gómez', email: 'ana@example.com', phone: '3001234567' },
  deliveryAddress: { addressLine: 'Calle 10 # 20-30', city: 'Medellín', region: 'Antioquia' },
  payment: {
    cardToken: 'tok',
    acceptanceToken: 'a',
    personalDataAuthToken: 'b',
    installments: 1,
    card: A_CARD_SUMMARY,
  },
};

describe('createTransactionsApi', () => {
  it('creates the transaction with the order', async () => {
    const transaction = aTransaction().build();
    const http = new FakeHttpClient().answerWith(ok({ ...transaction, createdAt: 'ignored' }));

    await expect(createTransactionsApi(http).create(ORDER)).resolves.toEqual(ok(transaction));
    expect(http.requests[0]).toMatchObject({ method: 'POST', path: '/transactions', body: ORDER });
  });

  it('reads a transaction by id', async () => {
    const http = new FakeHttpClient().answerWith(ok(aTransaction().build()));

    await createTransactionsApi(http).get(TRANSACTION_ID);

    expect(http.requests[0]).toMatchObject({
      method: 'GET',
      path: `/transactions/${TRANSACTION_ID}`,
    });
  });

  it('rejects an unknown status', async () => {
    const http = new FakeHttpClient().answerWith(
      ok({ ...aTransaction().build(), status: 'MAYBE' }),
    );

    await expect(createTransactionsApi(http).get(TRANSACTION_ID)).resolves.toEqual(
      err({ kind: HttpErrorKind.INVALID_RESPONSE, messages: [] }),
    );
  });
});
