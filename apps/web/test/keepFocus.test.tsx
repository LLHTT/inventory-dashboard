import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { KeepFocus } from '../src/shared/focus';

function Example() {
  const [done, setDone] = useState(false);
  return (
    <KeepFocus>
      {done ? <p>Loaded</p> : <button onClick={() => setDone(true)}>Try again</button>}
      {!done && <input aria-label="Elsewhere" />}
    </KeepFocus>
  );
}

const region = (text: HTMLElement) => text.parentElement!;

describe('KeepFocus', () => {
  it('cannot be focused by a click, so it shows no outline of its own', () => {
    render(<Example />);

    expect(region(screen.getByRole('button'))).not.toHaveAttribute('tabindex');
  });

  it('takes the focus of removed content without scrolling, until the focus leaves', () => {
    render(<Example />);
    const button = screen.getByRole('button');
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    button.focus();
    fireEvent.click(button);
    const taken = region(screen.getByText('Loaded'));

    expect(taken).toHaveFocus();
    expect(focus).toHaveBeenLastCalledWith({ preventScroll: true });
    taken.blur();
    expect(taken).not.toHaveAttribute('tabindex');
    focus.mockRestore();
  });
});
