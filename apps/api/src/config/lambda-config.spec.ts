import { GetParametersByPathCommand, SSMClient } from '@aws-sdk/client-ssm';
import { mockClient } from 'aws-sdk-client-mock';
import { loadLambdaConfig, SECRETS_PATH_VARIABLE } from './lambda-config';

const PLAIN_ENV = {
  [SECRETS_PATH_VARIABLE]: '/checkout-store/prod',
  PAYMENT_GATEWAY_BASE_URL: 'https://sandbox.example.com/v1',
  AWS_REGION: 'us-east-1',
  DYNAMODB_TABLE_PREFIX: 'checkout-store-prod',
};

const parameter = (name: string, value: string) => ({
  Name: `/checkout-store/prod/${name}`,
  Value: value,
});

describe('loadLambdaConfig', () => {
  const ssm = mockClient(SSMClient);

  beforeEach(() => {
    ssm.reset();
  });

  it('merges the environment with the secrets read from SSM, page by page', async () => {
    ssm
      .on(GetParametersByPathCommand, { Path: '/checkout-store/prod', NextToken: undefined })
      .resolves({
        Parameters: [
          parameter('PAYMENT_GATEWAY_PUBLIC_KEY', 'pub_test_1'),
          parameter('PAYMENT_GATEWAY_PRIVATE_KEY', 'prv_test_1'),
          parameter('UNRELATED', 'ignored'),
          { Value: 'without a name' },
        ],
        NextToken: 'page-2',
      })
      .on(GetParametersByPathCommand, { NextToken: 'page-2' })
      .resolves({
        Parameters: [
          parameter('PAYMENT_GATEWAY_INTEGRITY_SECRET', 'integrity'),
          parameter('PAYMENT_GATEWAY_EVENTS_SECRET', 'events'),
        ],
      });

    const result = await loadLambdaConfig(PLAIN_ENV, new SSMClient({}));

    expect(result.ok && result.value.paymentGateway).toMatchObject({
      publicKey: 'pub_test_1',
      privateKey: 'prv_test_1',
      integritySecret: 'integrity',
      eventsSecret: 'events',
    });
    expect(ssm.commandCalls(GetParametersByPathCommand)[0]?.args[0].input).toMatchObject({
      WithDecryption: true,
    });
  });

  it('reports the secrets that are missing in SSM', async () => {
    ssm.on(GetParametersByPathCommand).resolves({});

    const result = await loadLambdaConfig(PLAIN_ENV, new SSMClient({}));

    expect(result.ok ? [] : result.error).toContain('PAYMENT_GATEWAY_PRIVATE_KEY is required');
  });

  it('requires the SSM path', async () => {
    const { [SECRETS_PATH_VARIABLE]: _omitted, ...env } = PLAIN_ENV;

    await expect(loadLambdaConfig(env, new SSMClient({}))).resolves.toEqual({
      ok: false,
      error: [`${SECRETS_PATH_VARIABLE} is required`],
    });
  });

  it('reads the process environment and a default SSM client when none are given', async () => {
    const result = await loadLambdaConfig();

    expect(result).toEqual({ ok: false, error: [`${SECRETS_PATH_VARIABLE} is required`] });
  });
});
