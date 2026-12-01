import { NOTE_LIMIT, type Config } from '@inventory/contracts';
import { useState } from 'react';
import { Card, StateView } from '../../shared/design-system/ui';
import { KeepFocus } from '../../shared/focus';
import { both, region, type Region } from '../../shared/query';
import { ActionForm, chosenAction, EMPTY_DRAFT, type Draft } from './ActionForm';
import { ActionHistory } from './ActionHistory';
import { failureMessage } from './failure';
import { FocusFallback } from './FocusFallback';
import { useLogAction } from './useLogAction';
import type { VehicleView } from './useVehicle';
import { VehicleDetails } from './VehicleDetails';

/**
 * Details, action form and history of one vehicle. The draft and the result of a save
 * live here, above the loading and error views, so that neither is lost with the data.
 * Mount it once per vehicle.
 */
export function VehicleSection({
  view,
  config,
  timeZone,
  onActionLogged,
}: {
  view: VehicleView;
  config: Region<Config>;
  timeZone: string;
  onActionLogged: () => void;
}) {
  const data = both(region(view.query), config);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [attempted, setAttempted] = useState(false);
  const [status, setStatus] = useState<HTMLDivElement | null>(null);
  const log = useLogAction(view.id, {
    onActionLogged,
    onSaved: () => {
      setDraft(EMPTY_DRAFT);
      setAttempted(false);
    },
  });
  const detail = data.state === 'ready' ? data.data[0] : null;
  const settings = data.state === 'ready' ? data.data[1] : null;

  function change(next: Draft) {
    log.forget();
    setDraft(next);
  }

  function submit() {
    if (!settings) return;
    log.forget();
    setAttempted(true);
    const chosen = chosenAction(draft, settings);
    if (!chosen || draft.note.length > NOTE_LIMIT) return;
    // The button is about to be disabled, which would drop the keyboard focus.
    status?.focus();
    log.save({
      actionCode: chosen.code,
      ...(draft.note.trim() ? { note: draft.note } : {}),
    });
  }

  return (
    <KeepFocus stacked>
      {data.state === 'loading' ? (
        <StateView state="loading" message="Loading vehicle…" />
      ) : data.state === 'error' ? (
        <StateView state="error" message="The vehicle could not be loaded." onRetry={data.retry} />
      ) : (
        detail && settings && <VehicleDetails detail={detail} config={settings} />
      )}
      {detail && settings && (
        <Card title="Log an action">
          {detail.canLogAction ? (
            <FocusFallback fallback={status}>
              <ActionForm
                draft={draft}
                config={settings}
                attempted={attempted}
                saving={log.saving}
                onChange={change}
                onSubmit={submit}
              />
            </FocusFallback>
          ) : (
            <p className="text-sm">
              {detail.vehicle.status === 'sold'
                ? 'This vehicle is sold.'
                : 'Actions can be logged only on aging vehicles.'}
            </p>
          )}
        </Card>
      )}
      <div
        ref={setStatus}
        tabIndex={-1}
        role="group"
        aria-label="Save status"
        // Takes no room, but stays announced, while there is nothing to say.
        className={log.saving || log.saved || log.error ? undefined : 'sr-only focus:not-sr-only'}
      >
        <p role="status" className="text-sm">
          {log.saving ? 'Saving…' : log.saved ? 'Action saved.' : ''}
        </p>
        {log.error && !log.saving && (
          <StateView state="error" message={failureMessage(log.error)} />
        )}
      </div>
      {detail && settings && (
        <ActionHistory detail={detail} config={settings} timeZone={timeZone} />
      )}
    </KeepFocus>
  );
}
