import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Badge } from '../../src/shared/design-system/ui';

describe('Badge', () => {
  it.each([
    [undefined, 'bg-surface'],
    ['neutral', 'bg-surface'],
    ['warning', 'text-warning'],
    ['aging', 'bg-aging'],
  ] as const)('shows its text with the %s tone', (tone, style) => {
    render(<Badge tone={tone}>Aging</Badge>);

    expect(screen.getByText('Aging')).toHaveClass(style);
  });
});
