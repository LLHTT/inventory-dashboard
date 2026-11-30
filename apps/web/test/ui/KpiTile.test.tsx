import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { KpiTile } from '../../src/shared/design-system/ui';

const tile = () => screen.getByRole('group', { name: 'Aging vehicles' });

describe('KpiTile', () => {
  it('shows the label, value and note', () => {
    render(<KpiTile label="Aging vehicles" value="2" note="1 without a price" />);

    expect(tile()).toHaveTextContent('Aging vehicles21 without a price');
  });

  it('keeps a figure on one line and lets the keyboard scroll to the rest', () => {
    render(<KpiTile label="Aging vehicles" value="1,234,567,890.00" />);

    expect(screen.getByText('1,234,567,890.00')).toHaveClass('whitespace-nowrap');
    expect(tile()).toHaveAttribute('tabindex', '0');
    expect(tile()).toHaveClass('overflow-x-auto');
  });

  it('shows a value of zero as zero', () => {
    render(<KpiTile label="Aging vehicles" value="0" />);

    expect(tile()).toHaveTextContent('Aging vehicles0');
    expect(tile()).not.toHaveTextContent('No value');
  });

  it('shows "No value" for null, never zero', () => {
    render(<KpiTile label="Aging vehicles" value={null} />);

    expect(tile()).toHaveTextContent('Aging vehicles—No value');
    expect(tile()).not.toHaveTextContent('0');
  });
});
