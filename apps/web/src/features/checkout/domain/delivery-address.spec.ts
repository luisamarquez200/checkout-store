import { formatDeliveryAddress } from './delivery-address';

describe('formatDeliveryAddress', () => {
  it('joins the address, city and region in one line', () => {
    expect(
      formatDeliveryAddress({
        addressLine: 'Calle 10 # 20-30',
        city: 'Medellín',
        region: 'Antioquia',
      }),
    ).toBe('Calle 10 # 20-30, Medellín, Antioquia');
  });

  it('skips blank parts', () => {
    expect(
      formatDeliveryAddress({ addressLine: ' Calle 10 ', city: '', region: 'Antioquia' }),
    ).toBe('Calle 10, Antioquia');
  });
});
