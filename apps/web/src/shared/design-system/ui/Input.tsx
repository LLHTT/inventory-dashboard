import { Field } from './internal/Field';

export interface InputProps {
  label: string;
  type?: 'text' | 'number' | 'password';
  /** Several lines of text, such as a note. `type` does not apply. */
  multiline?: boolean;
  error?: string;
  disabled?: boolean;
  required?: boolean;
  autoComplete?: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
}

export function Input({
  label,
  type = 'text',
  multiline = false,
  error,
  onChange,
  ...attributes
}: InputProps) {
  return (
    <Field label={label} error={error}>
      {(field) =>
        multiline ? (
          <textarea
            {...field}
            {...attributes}
            rows={3}
            onChange={(event) => onChange(event.target.value)}
          />
        ) : (
          <input
            {...field}
            {...attributes}
            type={type}
            onChange={(event) => onChange(event.target.value)}
          />
        )
      }
    </Field>
  );
}
