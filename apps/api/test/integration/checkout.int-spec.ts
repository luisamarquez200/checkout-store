import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { buildSignedEvent } from '@test/builders/payment-event.builder';
import { aProduct } from '@test/builders/product.builder';
import { httpServerOf } from '@test/support/test-app';
import { type IntegrationApp, startIntegrationApp } from './support/integration-app';
import {
  buildOrder,
  SANDBOX_CARDS,
  type SandboxCard,
  tokenizeCard,
  transactionBodySchema,
  waitForFinalStatus,
} from './support/sandbox';

const PRICE_IN_CENTS = 25_000_000;
const TOTAL_IN_CENTS = 26_300_000;

describe('checkout against DynamoDB local and the gateway sandbox', () => {
  let ctx: IntegrationApp | undefined;

  beforeAll(async () => {
    ctx = await startIntegrationApp();
  });

  afterAll(async () => {
    await ctx?.close();
  });

  const integration = (): IntegrationApp => {
    if (!ctx) throw new Error('The integration app did not start');
    return ctx;
  };
  const server = () => httpServerOf(integration().app);

  const productWithStock = async (stock: number): Promise<string> => {
    const id = randomUUID();
    await integration().putProduct(
      aProduct().withId(id).withPriceInCents(PRICE_IN_CENTS).withStock(stock).build(),
    );
    return id;
  };

  const pay = async (productId: string, card: SandboxCard) => {
    const order = await buildOrder(server(), integration().config.paymentGateway, {
      productId,
      card,
    });
    const response = await request(server()).post('/api/v1/transactions').send(order).expect(201);
    return transactionBodySchema.parse(response.body);
  };

  it('approves a payment, takes the stock and creates the delivery', async () => {
    const productId = await productWithStock(3);

    const created = await pay(productId, SANDBOX_CARDS.APPROVED);
    const final = await waitForFinalStatus(server(), created.id);

    expect(created.amounts.totalInCents).toBe(TOTAL_IN_CENTS);
    expect(final).toMatchObject({ status: 'APPROVED', fulfillmentStatus: 'FULFILLED' });
    expect(await integration().stockOf(productId)).toBe(2);
    await request(server())
      .get(`/api/v1/deliveries/${final.deliveryId ?? ''}`)
      .expect(200);
  });

  it('keeps the stock when the payment is declined', async () => {
    const productId = await productWithStock(3);

    const final = await waitForFinalStatus(
      server(),
      (await pay(productId, SANDBOX_CARDS.DECLINED)).id,
    );

    expect(final.status).toBe('DECLINED');
    expect(final.deliveryId).toBeUndefined();
    expect(await integration().stockOf(productId)).toBe(3);
  });

  it('cannot tokenize a card that is not a sandbox test card', async () => {
    await expect(
      tokenizeCard(integration().config.paymentGateway, SANDBOX_CARDS.NOT_A_TEST_CARD),
    ).rejects.toMatchObject({ status: 422 });
  });

  it('refuses to charge a product without stock', async () => {
    const productId = await productWithStock(0);
    const order = await buildOrder(server(), integration().config.paymentGateway, {
      productId,
      card: SANDBOX_CARDS.APPROVED,
    });

    await request(server()).post('/api/v1/transactions').send(order).expect(409);
  });

  it('never sells the last unit twice when two payments are approved', async () => {
    const productId = await productWithStock(1);

    const [first, second] = await Promise.all([
      pay(productId, SANDBOX_CARDS.APPROVED),
      pay(productId, SANDBOX_CARDS.APPROVED),
    ]);
    const finals = await Promise.all([
      waitForFinalStatus(server(), first.id),
      waitForFinalStatus(server(), second.id),
    ]);

    expect(finals.map((t) => t.fulfillmentStatus).sort()).toEqual(['FULFILLED', 'OUT_OF_STOCK']);
    expect(await integration().stockOf(productId)).toBe(0);
  });

  it('takes the stock once when the webhook arrives twice and polling also runs', async () => {
    const productId = await productWithStock(2);
    const created = await pay(productId, SANDBOX_CARDS.APPROVED);
    const event = buildSignedEvent({
      secret: integration().config.paymentGateway.eventsSecret,
      timestamp: Math.floor(Date.now() / 1000),
      transaction: {
        id: created.externalId,
        reference: created.reference,
        status: 'APPROVED',
        amount_in_cents: created.amounts.totalInCents,
        currency: 'COP',
      },
    });

    await request(server()).post('/api/v1/webhooks/payments').send(event).expect(200);
    await request(server()).post('/api/v1/webhooks/payments').send(event).expect(200);
    const final = await waitForFinalStatus(server(), created.id);

    expect(final).toMatchObject({ status: 'APPROVED', fulfillmentStatus: 'FULFILLED' });
    expect(await integration().stockOf(productId)).toBe(1);
  });

  it('rejects a webhook signed with another secret', async () => {
    const event = buildSignedEvent({
      secret: 'not-the-events-secret',
      transaction: {
        id: 'x',
        reference: 'y',
        status: 'APPROVED',
        amount_in_cents: 1,
        currency: 'COP',
      },
    });

    await request(server()).post('/api/v1/webhooks/payments').send(event).expect(400);
  });
});
