import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import { describe, expect, it } from 'vitest';
import { TextLink } from '../../src/shared/design-system/ui';

function Address() {
  const { pathname, state } = useLocation();
  return <p>{`${pathname} ${JSON.stringify(state)}`}</p>;
}

const renderLink = () =>
  render(
    <MemoryRouter>
      <TextLink to="/vehicles/1" state={{ search: '?page=2' }}>
        N-1
      </TextLink>
      <Address />
    </MemoryRouter>,
  );

describe('TextLink', () => {
  it('is a real link, underlined so that colour is not its only mark', () => {
    renderLink();
    const link = screen.getByRole('link', { name: 'N-1' });

    expect(link).toHaveAttribute('href', '/vehicles/1');
    expect(link).toHaveClass('text-link', 'underline');
  });

  it('changes the address inside the app and keeps its state', () => {
    renderLink();
    fireEvent.click(screen.getByRole('link', { name: 'N-1' }));

    expect(screen.getByText('/vehicles/1 {"search":"?page=2"}')).toBeInTheDocument();
  });
});
