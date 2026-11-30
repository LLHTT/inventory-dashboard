import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Input } from '../../src/shared/design-system/ui';

const props = { label: 'Minimum days', name: 'minDays', value: '', onChange: () => {} };
const control = () => screen.getByLabelText('Minimum days');

describe('Input', () => {
  it('is a labelled, valid text field by default', () => {
    render(<Input {...props} />);

    expect(control()).toHaveAttribute('type', 'text');
    expect(control()).not.toHaveAttribute('aria-invalid');
    expect(control()).not.toHaveAccessibleDescription();
  });

  it.each(['number', 'password'] as const)('supports the %s type', (type) => {
    render(<Input {...props} type={type} />);

    expect(control()).toHaveAttribute('type', type);
  });

  it('can take several lines', () => {
    render(<Input {...props} multiline />);

    expect(control().tagName).toBe('TEXTAREA');
  });

  it('links the error to the invalid control', () => {
    render(<Input {...props} error="Enter a whole number." />);

    expect(control()).toHaveAttribute('aria-invalid', 'true');
    expect(control()).toHaveAccessibleDescription('Enter a whole number.');
  });

  it('can be disabled', () => {
    render(<Input {...props} disabled />);

    expect(control()).toBeDisabled();
  });

  it.each([false, true])('reports the new value (multiline: %s)', (multiline) => {
    const onChange = vi.fn();
    render(<Input {...props} multiline={multiline} onChange={onChange} />);
    fireEvent.change(control(), { target: { value: '91' } });

    expect(onChange).toHaveBeenCalledWith('91');
  });
});
