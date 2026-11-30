import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PageLayout } from '../../src/shared/design-system/ui';

describe('PageLayout', () => {
  it('puts the title and header content in the banner and the rest in main', () => {
    render(
      <PageLayout title="Inventory" meta="Synthetic data">
        Content
      </PageLayout>,
    );

    expect(screen.getByRole('banner')).toHaveTextContent('InventorySynthetic data');
    expect(screen.getByRole('heading', { level: 1, name: 'Inventory' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveTextContent('Content');
  });
});
