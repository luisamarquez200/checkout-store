import { CardBrand, detectCardBrand } from './card-brand';

describe('detectCardBrand', () => {
  it.each([
    ['4', CardBrand.VISA],
    ['4242 4242', CardBrand.VISA],
    ['51', CardBrand.MASTERCARD],
    ['5555 5555', CardBrand.MASTERCARD],
    ['2221', CardBrand.MASTERCARD],
    ['2720 99', CardBrand.MASTERCARD],
  ])('detects %p as %s', (value, brand) => {
    expect(detectCardBrand(value)).toBe(brand);
  });

  it.each(['', '3782', '6011', '2220', '2721', '50', '222'])('does not support %p', (value) => {
    expect(detectCardBrand(value)).toBeNull();
  });
});
