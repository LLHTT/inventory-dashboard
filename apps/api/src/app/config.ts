// GET /api/config: what the app reads from the policy (constitution VI). Active actions only.
import type { Config, PolicyConfig } from '@inventory/contracts';
import type { FastifyInstance } from 'fastify';
import { registerRoute } from '../shared/http/route';

export function registerConfig(app: FastifyInstance, policy: PolicyConfig): void {
  const config: Config = {
    agingThresholdDays: policy.aging_threshold_days,
    actions: policy.actions
      .filter((action) => action.active)
      .map(({ code, label, definition }) => ({ code, label, definition })),
    currency: policy.currency,
    locale: policy.display_format.locale,
  };
  registerRoute(app, 'config', async () => config);
}
