import { PaymentGatewayErrorKind, paymentGatewayError } from '@shared/domain-error';
import { err, ok } from '@shared/result';
import { ACCEPTANCE_TOKENS, FakePaymentGateway } from '@test/fakes/fake-payment-gateway';
import { GetAcceptanceTokensUseCase } from './get-acceptance-tokens.use-case';

describe('GetAcceptanceTokensUseCase', () => {
  it('returns the presigned contracts', async () => {
    const useCase = new GetAcceptanceTokensUseCase(new FakePaymentGateway());

    await expect(useCase.execute()).resolves.toEqual(ok(ACCEPTANCE_TOKENS));
  });

  it('propagates gateway failures', async () => {
    const gateway = new FakePaymentGateway().failWith(PaymentGatewayErrorKind.UNAVAILABLE, 'Down');

    await expect(new GetAcceptanceTokensUseCase(gateway).execute()).resolves.toEqual(
      err(paymentGatewayError(PaymentGatewayErrorKind.UNAVAILABLE, 'Down')),
    );
  });
});
