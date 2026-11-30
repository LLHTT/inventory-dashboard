import { cva } from 'class-variance-authority';
import { Button } from './Button';

const message = cva('text-sm', {
  variants: {
    state: {
      loading: 'text-muted-foreground',
      empty: 'text-muted-foreground',
      error: 'text-danger',
    },
  },
});

// How assistive technology announces each view.
const ROLES = { loading: 'status', empty: undefined, error: 'alert' } as const;

export type StateViewProps = { message: string } & (
  | { state: 'loading' | 'empty'; onRetry?: never }
  | { state: 'error'; onRetry?: () => void }
);

/** The loading, empty and error views of a data region (DS-11). */
export function StateView({ state, message: text, onRetry }: StateViewProps) {
  return (
    <div className="flex min-w-0 flex-col items-start gap-3 rounded-card border border-border bg-surface p-4">
      <p role={ROLES[state]} className={message({ state })}>
        {text}
      </p>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
