import { render, screen } from '@testing-library/react';
import { Card } from './card';

describe('Card', () => {
  it('renders its content in the chosen element', () => {
    render(
      <Card as="article">
        <h2>Audífonos</h2>
      </Card>,
    );

    expect(screen.getByRole('article')).toContainElement(screen.getByRole('heading'));
  });

  it('defaults to a plain container', () => {
    render(<Card>contenido</Card>);

    expect(screen.getByText('contenido').tagName).toBe('DIV');
  });
});
