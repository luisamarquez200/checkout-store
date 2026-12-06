export interface Fees {
  baseFeeInCents: number;
  deliveryFeeInCents: number;
}

export interface OrderSummary {
  productAmountInCents: number;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  totalInCents: number;
}

/** Mirrors the backend formula to preview the charge; the backend amount is the one charged. */
export const summarizeOrder = (
  unitPriceInCents: number,
  quantity: number,
  { baseFeeInCents, deliveryFeeInCents }: Fees,
): OrderSummary => {
  const productAmountInCents = unitPriceInCents * quantity;
  return {
    productAmountInCents,
    baseFeeInCents,
    deliveryFeeInCents,
    totalInCents: productAmountInCents + baseFeeInCents + deliveryFeeInCents,
  };
};
