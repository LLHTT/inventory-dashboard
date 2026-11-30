import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/app/App';
import { parseTokens } from '../src/shared/design-system/parseTokens';
import css from '../src/shared/design-system/tokens.css?raw';
import * as ui from '../src/shared/design-system/ui';

const shown = (attribute: string) =>
  new Set(
    [...document.querySelectorAll(`[${attribute}]`)].map((element) =>
      element.getAttribute(attribute),
    ),
  );

describe('design system gallery', () => {
  beforeEach(() => window.history.pushState({}, '', '/design-system'));
  afterEach(() => {
    window.history.pushState({}, '', '/');
    vi.restoreAllMocks();
  });

  it('renders at its path without a network call', () => {
    const fetch = vi.spyOn(globalThis, 'fetch');
    const { getByRole } = render(<App />);

    expect(getByRole('heading', { level: 1, name: 'Design system' })).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('shows every token', () => {
    render(<App />);
    const { primitives, theme } = parseTokens(css);
    const tokens = shown('data-token');
    const missing = [...primitives, ...theme]
      .map((token) => token.name)
      .filter((name) => !tokens.has(name));

    expect(missing, `DS-12: the gallery does not show ${missing}`).toEqual([]);
  });

  it('shows every component', () => {
    render(<App />);
    const components = shown('data-component');
    const missing = Object.keys(ui).filter((name) => !components.has(name));

    expect(missing, `DS-12: the gallery does not show ${missing}`).toEqual([]);
  });
});
