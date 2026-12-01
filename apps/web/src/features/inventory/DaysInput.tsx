import { useEffect, useEffectEvent, useState } from 'react';
import { useLocation } from 'react-router';
import { Input } from '../../shared/design-system/ui';

/** How long typing must pause before the days filter applies. */
const PAUSE = 500;

/** A number entry that applies after a pause, on Enter or when it is left. */
export function DaysInput({
  label,
  name,
  value,
  error,
  onApply,
}: {
  label: string;
  name: string;
  value: string;
  error: string | undefined;
  onApply: (value: string) => void;
}) {
  const { key } = useLocation();
  const [entry, setEntry] = useState({ text: value, key });
  // The control follows the address, so a change of address replaces what was typed.
  if (entry.key !== key) setEntry({ text: value, key });
  const { text } = entry;
  // A number control reports text it cannot read as empty. An address can still hold it.
  const unreadable = value !== '' && Number.isNaN(Number(value));

  const apply = useEffectEvent(() => {
    if (text !== value) onApply(text);
  });
  useEffect(() => {
    const timer = setTimeout(apply, PAUSE);
    return () => clearTimeout(timer);
  }, [text]);

  const applyNow = () => {
    if (text !== value) onApply(text);
  };

  return (
    <div onBlur={applyNow} onKeyDown={(event) => event.key === 'Enter' && applyNow()}>
      <Input
        label={label}
        name={name}
        type="number"
        value={text}
        error={error && unreadable ? `${error} “${value}” is not one.` : error}
        onChange={(next) => setEntry({ text: next, key })}
      />
    </div>
  );
}
