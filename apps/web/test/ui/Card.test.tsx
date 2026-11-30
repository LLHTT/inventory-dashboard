import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Card } from '../../src/shared/design-system/ui';

describe('Card', () => {
  it('is a section named by its level 2 title', () => {
    render(<Card title="History">Events</Card>);

    expect(screen.getByRole('region', { name: 'History' })).toHaveTextContent('Events');
    expect(screen.getByRole('heading', { level: 2, name: 'History' })).toBeInTheDocument();
  });

  it('has no heading without a title', () => {
    render(<Card>Events</Card>);

    expect(screen.getByText('Events')).toBeInTheDocument();
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });
});
