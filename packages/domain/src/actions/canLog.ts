import type { Policy } from '../shared';

/** AR-01, AR-08: only an active configured code. */
export const isLoggableCode = (code: string, policy: Policy) =>
  policy.actions.some((action) => action.code === code && action.active);

/** A retired code keeps its label. A code no longer configured is shown as it is. */
export const actionLabel = (code: string, policy: Policy) =>
  policy.actions.find((action) => action.code === code)?.label ?? code;

/** AR-02. The caller says whether the vehicle is aging, which `inventory` decides. */
export const canLogAction = ({ isAging }: { isAging: boolean }) => isAging;
