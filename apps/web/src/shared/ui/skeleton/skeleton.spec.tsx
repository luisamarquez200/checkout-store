import { render } from '@testing-library/react';
import { Skeleton } from './skeleton';

describe('Skeleton', () => {
  it('is hidden from assistive technology', () => {
    const { container } = render(<Skeleton shape="image" />);

    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });

  it('defaults to a line of text', () => {
    const { container } = render(<Skeleton />);

    expect(container.firstElementChild).toBeInTheDocument();
  });
});
