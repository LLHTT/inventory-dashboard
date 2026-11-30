import type { Config } from '@inventory/contracts';
import { HttpResponse } from 'msw/http';
import type { Resolver } from '../context';
import { signedIn } from './session';

export const config: Resolver = (context, input) => {
  signedIn(context, input);
  const policy = context.policy();
  return HttpResponse.json<Config>({
    agingThresholdDays: policy.aging_threshold_days,
    actions: policy.actions
      .filter((action) => action.active)
      .map(({ code, label, definition }) => ({ code, label, definition })),
    currency: policy.currency,
    locale: policy.display_format.locale,
  });
};
