import { useEffect, useEffectEvent, useState, type FormEvent } from 'react';
import { useLocation } from 'react-router';
import { Input } from '../../shared/design-system/ui';
import { WHOLE_NUMBER } from './search';

/** How long typing must pause before the days filter applies. */
const PAUSE = 500;

/** A number entry that applies after a pause, on Enter or when it is left. */
export function DaysInput({
  label,
  name,
  value,
  error,
  onApply,
  onUnreadable,
}: {
  label: string;
  name: string;
  value: string;
  error: string | undefined;
  onApply: (value: string) => void;
  /** Reports whether the control holds text it cannot read as a number. */
  onUnreadable: (unreadable: boolean) => void;
}) {
  const { key } = useLocation();
  const [entry, setEntry] = useState({ text: value, key, bad: false, box: 0 });
  // The control follows the address, so a change of address replaces what was typed.
  // Text it cannot read stays in the box until the box itself is replaced.
  if (entry.key !== key) {
    setEntry({ text: value, key, bad: false, box: entry.box + (entry.bad ? 1 : 0) });
  }
  const { text, bad } = entry;
  // A number control reports text it cannot read as empty. An address can still hold it.
  const unreadable = value !== '' && Number.isNaN(Number(value));

  // Empty because it cannot be read is not the same as cleared: it removes no filter.
  const applyNow = () => {
    if (!bad && text !== value) onApply(text);
  };
  const apply = useEffectEvent(applyNow);
  useEffect(() => {
    const timer = setTimeout(apply, PAUSE);
    return () => clearTimeout(timer);
  }, [text, bad]);

  // Told for as long as this control holds such text: not after it is replaced or removed.
  const report = useEffectEvent(onUnreadable);
  useEffect(() => {
    if (!bad) return;
    report(true);
    return () => report(false);
  }, [bad]);

  function read(event: FormEvent) {
    const { validity } = event.target as HTMLInputElement;
    setEntry((current) => ({ ...current, bad: validity.badInput }));
  }

  return (
    <div
      onInput={read}
      onBlur={applyNow}
      onKeyDown={(event) => event.key === 'Enter' && applyNow()}
    >
      <Input
        key={entry.box}
        label={label}
        name={name}
        type="number"
        value={text}
        error={
          bad ? WHOLE_NUMBER : error && unreadable ? `${error} “${value}” is not one.` : error
        }
        onChange={(next) => setEntry((current) => ({ ...current, text: next }))}
      />
    </div>
  );
}
