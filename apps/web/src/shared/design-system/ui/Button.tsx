import { cva, type VariantProps } from 'class-variance-authority';
import type { ReactNode } from 'react';

// Both variants carry a background and an edge, so they look the same on any surface.
const button = cva(
  'inline-flex items-center justify-center rounded-control border border-border-strong px-4 py-2 text-sm font-medium transition-shadow enabled:cursor-pointer enabled:hover:shadow-raised disabled:cursor-not-allowed disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-primary-foreground',
        secondary: 'bg-surface text-foreground',
      },
    },
    defaultVariants: { variant: 'primary' },
  },
);

export interface ButtonProps {
  variant?: NonNullable<VariantProps<typeof button>['variant']>;
  type?: 'button' | 'submit';
  disabled?: boolean;
  onClick?: () => void;
  children: ReactNode;
}

export function Button({ variant, type = 'button', disabled, onClick, children }: ButtonProps) {
  return (
    <button type={type} disabled={disabled} onClick={onClick} className={button({ variant })}>
      {children}
    </button>
  );
}
