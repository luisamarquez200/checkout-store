import { render, screen } from '@testing-library/react';
import { CardNumberField } from './card-number-field';

describe('CardNumberField', () => {
  it('shows the logo of the detected brand next to the number', () => {
    render(<CardNumberField label="Número" brand="MASTERCARD" value="5555" readOnly />);

    expect(screen.getByRole('textbox', { name: 'Número' })).toHaveAttribute('inputmode', 'numeric');
    expect(screen.getByRole('img', { name: 'MasterCard' })).toBeInTheDocument();
  });

  it('shows no logo while the brand is unknown', () => {
    render(<CardNumberField label="Número" brand={null} value="" readOnly />);

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});
