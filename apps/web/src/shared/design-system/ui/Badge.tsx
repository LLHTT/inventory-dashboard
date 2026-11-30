import { cva, type VariantProps } from 'class-variance-authority';

const badge = cva(
  'inline-flex rounded-pill border px-2 py-0.5 text-xs font-semibold whitespace-nowrap',
  {
    variants: {
      tone: {
        neutral: 'border-border-strong bg-surface text-foreground',
        warning: 'border-warning bg-surface text-warning',
        aging: 'border-aging bg-aging text-aging-foreground',
      },
    },
    defaultVariants: { tone: 'neutral' },
  },
);

export interface BadgeProps {
  tone?: NonNullable<VariantProps<typeof badge>['tone']>;
  /** The meaning, in words. Colour alone never carries it. */
  children: string;
}

export function Badge({ tone, children }: BadgeProps) {
  return <span className={badge({ tone })}>{children}</span>;
}
