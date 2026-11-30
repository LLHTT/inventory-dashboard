import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { StateView } from '../../src/shared/design-system/ui';

describe('StateView', () => {
  it('announces loading as a status', () => {
    render(<StateView state="loading" message="Loading vehicles…" />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading vehicles…');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows the empty message', () => {
    render(<StateView state="empty" message="No vehicles match." />);

    expect(screen.getByText('No vehicles match.')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('announces an error as an alert, with no retry unless offered', () => {
    render(<StateView state="error" message="Vehicles could not be loaded." />);

    expect(screen.getByRole('alert')).toHaveTextContent('Vehicles could not be loaded.');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('retries from the error view', () => {
    const onRetry = vi.fn();
    render(<StateView state="error" message="Failed." onRetry={onRetry} />);
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
