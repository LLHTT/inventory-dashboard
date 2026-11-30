import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { KpiTile } from '../../src/shared/design-system/ui';

const tile = () => screen.getByRole('group', { name: 'Aging vehicles' });

describe('KpiTile', () => {
  it('shows the label, value and note', () => {
    render(<KpiTile label="Aging vehicles" value="2" note="1 without a price" />);

    expect(tile()).toHaveTextContent('Aging vehicles21 without a price');
  });

  it.each([
    ['1,234,567.00', ['1,', '234,', '567.00']],
    ['1.234.567,89 €', ['1.', '234.', '567,89 €']],
    ['1\u00a0234\u00a0567', ['1\u00a0', '234\u00a0', '567']],
    ['12.5%', ['12.5%']],
  ])('lets %s wrap only between digit groups, with the text unchanged', (value, groups) => {
    render(<KpiTile label="Aging vehicles" value={value} />);
    const figure = screen.getByText((_, element) => element?.textContent === value);
    const parts = [...figure.childNodes].filter((node) => node.nodeName !== 'WBR');

    expect(parts.map((node) => node.textContent)).toEqual(groups);
    expect(figure.querySelectorAll('wbr')).toHaveLength(groups.length - 1);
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
