import { cva } from 'class-variance-authority';
import { useId, type ReactNode } from 'react';

export const control = cva(
  'w-full rounded-control border bg-surface px-3 py-2 text-sm text-foreground disabled:cursor-not-allowed disabled:bg-background',
  {
    variants: { invalid: { true: 'border-danger', false: 'border-border-strong' } },
  },
);

interface ControlProps {
  id: string;
  className: string;
  'aria-invalid': true | undefined;
  'aria-describedby': string | undefined;
}

/** The label and error message of a form control, linked for assistive technology. */
export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error: string | undefined;
  children: (props: ControlProps) => ReactNode;
}) {
  const id = useId();
  const errorId = `${id}-error`;
  const invalid = Boolean(error);

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children({
        id,
        className: control({ invalid }),
        'aria-invalid': invalid || undefined,
        'aria-describedby': invalid ? errorId : undefined,
      })}
      {invalid && (
        <p id={errorId} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
