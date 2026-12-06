import { z } from 'zod';
import { createHttpClient, HttpErrorKind } from './http-client';
import { err, ok } from './result';

const itemSchema = z.object({ id: z.string() });

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const setup = () => {
  const fetchFn = jest.fn<Promise<Response>, Parameters<typeof fetch>>();
  const client = createHttpClient({
    baseUrl: 'https://api.test/v1',
    timeoutMs: 1_000,
    defaultHeaders: () => ({ 'x-correlation-id': 'corr-1' }),
    fetchFn,
  });
  return { fetchFn, client };
};

describe('createHttpClient', () => {
  it('gets and validates a JSON body', async () => {
    const { fetchFn, client } = setup();
    fetchFn.mockResolvedValue(json(200, { id: 'p-1', extra: true }));

    await expect(client.get('/products/p-1', itemSchema)).resolves.toEqual(ok({ id: 'p-1' }));
    const [url, init] = fetchFn.mock.calls[0] ?? [];
    expect(url).toBe('https://api.test/v1/products/p-1');
    expect(init).toMatchObject({
      method: 'GET',
      headers: { Accept: 'application/json', 'x-correlation-id': 'corr-1' },
    });
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it('posts a JSON body with extra headers', async () => {
    const { fetchFn, client } = setup();
    fetchFn.mockResolvedValue(json(201, { id: 't-1' }));

    await client.post('/transactions', { quantity: 1 }, itemSchema, { Authorization: 'Bearer x' });

    const [, init] = fetchFn.mock.calls[0] ?? [];
    expect(init).toMatchObject({
      method: 'POST',
      body: '{"quantity":1}',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer x' },
    });
  });

  it.each([
    ['a list of messages', { message: ['email must be an email'] }, ['email must be an email']],
    ['a single message', { message: 'Not enough stock' }, ['Not enough stock']],
    ['an unknown shape', { error: { type: 'X' } }, []],
  ])('returns HTTP errors with %s', async (_case, body, messages) => {
    const { fetchFn, client } = setup();
    fetchFn.mockResolvedValue(json(409, body));

    await expect(client.get('/x', itemSchema)).resolves.toEqual(
      err({ kind: HttpErrorKind.HTTP, status: 409, messages }),
    );
  });

  it('rejects a body that does not match the schema', async () => {
    const { fetchFn, client } = setup();
    fetchFn.mockResolvedValue(new Response('<html>', { status: 200 }));

    await expect(client.get('/x', itemSchema)).resolves.toEqual(
      err({ kind: HttpErrorKind.INVALID_RESPONSE, status: 200, messages: [] }),
    );
  });

  it.each([
    ['a timeout', new DOMException('timed out', 'TimeoutError'), HttpErrorKind.TIMEOUT],
    ['a network failure', new TypeError('Failed to fetch'), HttpErrorKind.NETWORK],
    ['a non error rejection', 'boom', HttpErrorKind.NETWORK],
  ])('maps %s', async (_case, failure, kind) => {
    const { fetchFn, client } = setup();
    fetchFn.mockRejectedValue(failure);

    await expect(client.get('/x', itemSchema)).resolves.toEqual(
      err({ kind, status: undefined, messages: [] }),
    );
  });

  it('uses the global fetch and no extra headers by default', async () => {
    const globalFetch = jest.spyOn(globalThis, 'fetch').mockResolvedValue(json(200, { id: 'a' }));
    const client = createHttpClient({ baseUrl: 'https://api.test', timeoutMs: 1_000 });

    await expect(client.get('/a', itemSchema)).resolves.toEqual(ok({ id: 'a' }));
    globalFetch.mockRestore();
  });
});
