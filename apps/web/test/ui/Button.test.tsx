import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../../src/shared/design-system/ui';

const button = () => screen.getByRole('button', { name: 'Save' });

describe('Button', () => {
  it('is a primary, non-submitting button by default', () => {
    render(<Button>Save</Button>);

    expect(button()).toHaveAttribute('type', 'button');
    expect(button()).toHaveClass('bg-primary', 'text-primary-foreground', 'border-border-strong');
  });

  it('has a secondary variant with its own background and edge', () => {
    render(<Button variant="secondary">Save</Button>);

    expect(button()).toHaveClass('bg-surface', 'text-foreground', 'border-border-strong');
  });

  it('can submit a form', () => {
    render(<Button type="submit">Save</Button>);

    expect(button()).toHaveAttribute('type', 'submit');
  });

  it('calls onClick unless disabled', () => {
    const onClick = vi.fn();
    const { rerender } = render(<Button onClick={onClick}>Save</Button>);
    fireEvent.click(button());
    rerender(
      <Button onClick={onClick} disabled>
        Save
      </Button>,
    );
    fireEvent.click(button());

    expect(button()).toBeDisabled();
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
