import { NOTE_LIMIT, type Config } from '@inventory/contracts';
import type { FormEvent } from 'react';
import { Button, Input, Select } from '../../shared/design-system/ui';
import { formatters } from '../../shared/format';

/** The choice and note that are not saved yet. */
export interface Draft {
  actionCode: string;
  note: string;
}

export const EMPTY_DRAFT: Draft = { actionCode: '', note: '' };

/** A choice that is no longer offered counts as none. */
export const chosenAction = (draft: Draft, config: Config) =>
  config.actions.find((action) => action.code === draft.actionCode);

export function ActionForm({
  draft,
  config,
  attempted,
  saving,
  onChange,
  onSubmit,
}: {
  draft: Draft;
  config: Config;
  /** Whether saving has been tried, so that a missing choice is pointed out. */
  attempted: boolean;
  saving: boolean;
  onChange: (draft: Draft) => void;
  onSubmit: () => void;
}) {
  const format = formatters(config);
  const chosen = chosenAction(draft, config);
  const limit = format.number(NOTE_LIMIT);

  function submit(event: FormEvent) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <form noValidate onSubmit={submit} className="flex max-w-form flex-col gap-4">
      <Select
        label="Action"
        name="actionCode"
        placeholder="Choose an action"
        options={config.actions.map(({ code, label }) => ({ value: code, label }))}
        disabled={saving}
        value={chosen?.code ?? ''}
        onChange={(actionCode) => onChange({ ...draft, actionCode })}
        error={attempted && !chosen ? 'Choose an action.' : undefined}
      />
      {chosen && <p className="text-sm">{chosen.definition}</p>}
      <Input
        label="Note (optional)"
        name="note"
        multiline
        disabled={saving}
        value={draft.note}
        onChange={(note) => onChange({ ...draft, note })}
        // Never shortened: the manager decides what to leave out.
        error={
          draft.note.length > NOTE_LIMIT
            ? `The note is longer than ${limit} characters.`
            : undefined
        }
      />
      <p className="text-sm text-muted-foreground">
        {format.number(draft.note.length)} of {limit} characters
      </p>
      <div>
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save action'}
        </Button>
      </div>
    </form>
  );
}
