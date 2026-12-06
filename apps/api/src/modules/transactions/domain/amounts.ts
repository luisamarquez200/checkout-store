import { type InvalidInputError, invalidInput } from '../../../shared/domain-error';
import { err, ok, type Result } from '../../../shared/result';

export interface Fees {
  baseFeeInCents: number;
  deliveryFeeInCents: number;
}

export interface TransactionAmounts extends Fees {
  productAmountInCents: number;
  totalInCents: number;
}

const isNonNegativeInteger = (value: number): boolean => Number.isSafeInteger(value) && value >= 0;

export const calculateAmounts = (
  unitPriceInCents: number,
  quantity: number,
  fees: Fees,
): Result<TransactionAmounts, InvalidInputError> => {
  const amounts = [unitPriceInCents, fees.baseFeeInCents, fees.deliveryFeeInCents];
  if (!amounts.every(isNonNegativeInteger) || !Number.isSafeInteger(quantity) || quantity < 1) {
    return err(invalidInput(['amounts must be non-negative integers in cents']));
  }

  const productAmountInCents = unitPriceInCents * quantity;
  const totalInCents = productAmountInCents + fees.baseFeeInCents + fees.deliveryFeeInCents;
  if (!Number.isSafeInteger(totalInCents)) {
    return err(invalidInput(['total amount is too large']));
  }

  return ok({ productAmountInCents, ...fees, totalInCents });
};
