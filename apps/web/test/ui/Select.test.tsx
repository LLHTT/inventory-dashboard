import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Select } from '../../src/shared/design-system/ui';

const props = {
  label: 'Make',
  name: 'make',
  value: '',
  onChange: () => {},
  options: [
    { value: 'a', label: 'Example A' },
    { value: 'b', label: 'Example B' },
  ],
};
const control = () => screen.getByRole('combobox', { name: 'Make' });
const choices = () => screen.getAllByRole('option').map((option) => option.textContent);

describe('Select', () => {
  it('is a labelled native select with the given options', () => {
    render(<Select {...props} value="a" />);

    expect(control().tagName).toBe('SELECT');
    expect(choices()).toEqual(['Example A', 'Example B']);
  });

  it('adds the placeholder as the empty choice', () => {
    render(<Select {...props} placeholder="All makes" />);

    expect(choices()).toEqual(['All makes', 'Example A', 'Example B']);
    expect(control()).toHaveValue('');
  });

  it('links the error to the invalid control', () => {
    render(<Select {...props} error="Choose a make." />);

    expect(control()).toHaveAttribute('aria-invalid', 'true');
    expect(control()).toHaveAccessibleDescription('Choose a make.');
  });

  it('can be disabled', () => {
    render(<Select {...props} disabled />);

    expect(control()).toBeDisabled();
  });

  it('reports the new value', () => {
    const onChange = vi.fn();
    render(<Select {...props} onChange={onChange} />);
    fireEvent.change(control(), { target: { value: 'b' } });

    expect(onChange).toHaveBeenCalledWith('b');
  });
});
