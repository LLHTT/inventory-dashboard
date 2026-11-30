import { Field } from './internal/Field';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps {
  label: string;
  options: readonly SelectOption[];
  /** The label of the empty choice, such as "All makes". */
  placeholder?: string;
  error?: string;
  disabled?: boolean;
  name: string;
  value: string;
  onChange: (value: string) => void;
}

export function Select({
  label,
  options,
  placeholder,
  error,
  onChange,
  ...attributes
}: SelectProps) {
  return (
    <Field label={label} error={error}>
      {(field) => (
        <select {...field} {...attributes} onChange={(event) => onChange(event.target.value)}>
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}
