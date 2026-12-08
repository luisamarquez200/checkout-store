import { Money } from '@shared/domain/money.value-object';
import { paymentGatewayError } from '@shared/domain-error';
import { err, ok } from '@shared/result';
import type { PaymentRequest } from '@modules/transactions/domain/payment-gateway.port';
import { HttpPaymentGatewayAdapter } from './http-payment-gateway.adapter';
import { unwrap } from '@test/support/unwrap';
import { buildIntegritySignature } from './integrity-signature';

const config = {
  baseUrl: 'https://gateway.test/v1',
  publicKey: 'pub_test_x',
  privateKey: 'prv_test_x',
  integritySecret: 'test_integrity_x',
  eventsSecret: 'test_events_x',
  timeoutMs: 1000,
};

const request: PaymentRequest = {
  reference: 'CS-REF-1',
  amount: unwrap(Money.create(26_300_000)),
  customerEmail: 'ana@example.com',
  cardToken: 'tok_test_1',
  installments: 2,
  acceptanceToken: 'acceptance',
  personalDataAuthToken: 'personal',
};

const jsonResponse = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

describe('HttpPaymentGatewayAdapter', () => {
  const setup = () => {
    const fetchFn = jest.fn<Promise<Response>, Parameters<typeof fetch>>();
    return { fetchFn, gateway: new HttpPaymentGatewayAdapter(config, fetchFn) };
  };

  describe('createPayment', () => {
    it('posts a signed card payment with the private key', async () => {
      const { fetchFn, gateway } = setup();
      fetchFn.mockResolvedValue(
        jsonResponse(201, { data: { id: 'ext-1', status: 'PENDING', status_message: null } }),
      );

      await expect(gateway.createPayment(request)).resolves.toEqual(
        ok({ externalId: 'ext-1', status: 'PENDING', statusMessage: undefined }),
      );

      const [url, init] = fetchFn.mock.calls[0] ?? [];
      expect(url).toBe('https://gateway.test/v1/transactions');
      expect(init?.method).toBe('POST');
      expect(init?.headers).toEqual({
        Authorization: 'Bearer prv_test_x',
        'Content-Type': 'application/json',
      });
      expect(init?.signal).toBeInstanceOf(AbortSignal);
      const body = init?.body;
      expect(typeof body === 'string' ? JSON.parse(body) : body).toEqual({
        reference: 'CS-REF-1',
        amount_in_cents: 26_300_000,
        currency: 'COP',
        signature: buildIntegritySignature('CS-REF-1', 26_300_000, 'COP', 'test_integrity_x'),
        customer_email: 'ana@example.com',
        acceptance_token: 'acceptance',
        accept_personal_auth: 'personal',
        payment_method: { type: 'CARD', token: 'tok_test_1', installments: 2 },
      });
    });

    it.each([400, 401, 422])('maps HTTP %i to a sanitized REJECTED error', async (status) => {
      const { fetchFn, gateway } = setup();
      fetchFn.mockResolvedValue(
        jsonResponse(status, { error: { type: 'INPUT_VALIDATION_ERROR', messages: { raw: 1 } } }),
      );

      await expect(gateway.createPayment(request)).resolves.toEqual(
        err(paymentGatewayError('REJECTED', 'The payment gateway rejected the payment request')),
      );
    });

    it.each([429, 500, 503])('maps HTTP %i to UNAVAILABLE', async (status) => {
      const { fetchFn, gateway } = setup();
      fetchFn.mockResolvedValue(jsonResponse(status, {}));

      await expect(gateway.createPayment(request)).resolves.toEqual(
        err(paymentGatewayError('UNAVAILABLE', 'The payment gateway is not available')),
      );
    });

    it.each([
      ['a timeout', new DOMException('timed out', 'TimeoutError')],
      ['a network failure', new TypeError('fetch failed')],
      ['a non error rejection', 'boom'],
    ])('maps %s to UNAVAILABLE', async (_case, failure) => {
      const { fetchFn, gateway } = setup();
      fetchFn.mockRejectedValue(failure);

      await expect(gateway.createPayment(request)).resolves.toMatchObject({
        ok: false,
        error: { kind: 'UNAVAILABLE' },
      });
    });

    it.each([
      ['a non JSON body', new Response('<html>', { status: 200 })],
      ['a body without data', jsonResponse(200, { foo: 1 })],
      ['a body without id', jsonResponse(200, { data: { status: 'APPROVED' } })],
      [
        'a non text status message',
        jsonResponse(200, { data: { id: 'x', status: 'APPROVED', status_message: 3 } }),
      ],
    ])('treats %s as UNAVAILABLE', async (_case, response) => {
      const { fetchFn, gateway } = setup();
      fetchFn.mockResolvedValue(response);

      await expect(gateway.createPayment(request)).resolves.toMatchObject({
        ok: false,
        error: { kind: 'UNAVAILABLE' },
      });
    });
  });

  describe('payload mapping', () => {
    it('keeps unknown statuses PENDING so polling settles them later', async () => {
      const { fetchFn, gateway } = setup();
      fetchFn.mockResolvedValue(jsonResponse(200, { data: { id: 'ext-1', status: 'NEW_STATUS' } }));

      await expect(gateway.getPayment('ext-1')).resolves.toEqual(
        ok({ externalId: 'ext-1', status: 'PENDING', statusMessage: undefined }),
      );
    });

    it.each([
      ['  Fondos insuficientes ', 'Fondos insuficientes'],
      ['   ', undefined],
      ['x'.repeat(300), 'x'.repeat(255)],
    ])('trims and truncates the status message %p', async (message, expected) => {
      const { fetchFn, gateway } = setup();
      fetchFn.mockResolvedValue(
        jsonResponse(200, { data: { id: 'ext-1', status: 'DECLINED', status_message: message } }),
      );

      const result = await gateway.getPayment('ext-1');

      expect(result.ok && result.value.statusMessage).toBe(expected);
    });
  });

  describe('getAcceptanceTokens', () => {
    const merchant = {
      data: {
        id: 1,
        name: 'Sandbox',
        presigned_acceptance: {
          acceptance_token: 'policy-jwt',
          permalink: 'https://gateway.test/policy.pdf',
          type: 'END_USER_POLICY',
        },
        presigned_personal_data_auth: {
          acceptance_token: 'personal-jwt',
          permalink: 'https://gateway.test/personal.pdf',
          type: 'PERSONAL_DATA_AUTH',
        },
      },
    };

    it('reads the presigned contracts with the public key only', async () => {
      const { fetchFn, gateway } = setup();
      fetchFn.mockResolvedValue(jsonResponse(200, merchant));

      await expect(gateway.getAcceptanceTokens()).resolves.toEqual(
        ok({
          endUserPolicy: { token: 'policy-jwt', permalink: 'https://gateway.test/policy.pdf' },
          personalDataAuthorization: {
            token: 'personal-jwt',
            permalink: 'https://gateway.test/personal.pdf',
          },
        }),
      );
      const [url, init] = fetchFn.mock.calls[0] ?? [];
      expect(url).toBe('https://gateway.test/v1/merchants/info');
      expect(init?.method).toBe('GET');
      expect(init?.headers).toEqual({ 'x-merchant-public-key': 'pub_test_x' });
    });

    it('treats a merchant without contracts as UNAVAILABLE', async () => {
      const { fetchFn, gateway } = setup();
      fetchFn.mockResolvedValue(jsonResponse(200, { data: { id: 1 } }));

      await expect(gateway.getAcceptanceTokens()).resolves.toEqual(
        err(paymentGatewayError('UNAVAILABLE', 'The payment gateway is not available')),
      );
    });
  });

  describe('getPayment', () => {
    it('reads the payment status with the private key', async () => {
      const { fetchFn, gateway } = setup();
      fetchFn.mockResolvedValue(
        jsonResponse(200, {
          data: { id: 'ext/1', status: 'DECLINED', status_message: 'Fondos insuficientes' },
        }),
      );

      await expect(gateway.getPayment('ext/1')).resolves.toEqual(
        ok({ externalId: 'ext/1', status: 'DECLINED', statusMessage: 'Fondos insuficientes' }),
      );
      const [url, init] = fetchFn.mock.calls[0] ?? [];
      expect(url).toBe('https://gateway.test/v1/transactions/ext%2F1');
      expect(init?.method).toBe('GET');
    });
  });

  describe('findPaymentByReference', () => {
    it('searches the payment by reference with the private key', async () => {
      const { fetchFn, gateway } = setup();
      fetchFn.mockResolvedValue(
        jsonResponse(200, {
          data: [{ id: 'ext-9', status: 'APPROVED', status_message: null }],
          meta: {},
        }),
      );

      await expect(gateway.findPaymentByReference('CS REF/1')).resolves.toEqual(
        ok({ externalId: 'ext-9', status: 'APPROVED', statusMessage: undefined }),
      );
      const [url, init] = fetchFn.mock.calls[0] ?? [];
      expect(url).toBe('https://gateway.test/v1/transactions?reference=CS%20REF%2F1');
      expect(init?.method).toBe('GET');
      expect(init?.headers).toEqual({
        Authorization: 'Bearer prv_test_x',
        'Content-Type': 'application/json',
      });
    });

    it('returns null when the gateway has no payment for the reference', async () => {
      const { fetchFn, gateway } = setup();
      fetchFn.mockResolvedValue(jsonResponse(200, { data: [], meta: {} }));

      await expect(gateway.findPaymentByReference('CS-REF-1')).resolves.toEqual(ok(null));
    });

    it.each([
      ['a body without a list', jsonResponse(200, { data: { id: 'ext-9', status: 'APPROVED' } })],
      ['a server error', jsonResponse(500, {})],
    ])('treats %s as UNAVAILABLE', async (_case, response) => {
      const { fetchFn, gateway } = setup();
      fetchFn.mockResolvedValue(response);

      await expect(gateway.findPaymentByReference('CS-REF-1')).resolves.toEqual(
        err(paymentGatewayError('UNAVAILABLE', 'The payment gateway is not available')),
      );
    });
  });

  it('uses the global fetch by default', async () => {
    const globalFetch = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse(200, { data: { id: 'ext-1', status: 'APPROVED' } }));

    await expect(new HttpPaymentGatewayAdapter(config).getPayment('ext-1')).resolves.toMatchObject({
      ok: true,
    });
    expect(globalFetch).toHaveBeenCalled();
    globalFetch.mockRestore();
  });
});
