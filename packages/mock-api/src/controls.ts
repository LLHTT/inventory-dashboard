// Demo controls: forced delays and errors (spec FR-024). They never touch a record.
import { errorCodeSchema, routes, type ErrorCode, type RouteId } from '@inventory/contracts';
import { withText, type Records } from './storage';

const ALL = '*';
type Target = RouteId | typeof ALL;

interface Settings {
  id: string;
  delay: Partial<Record<Target, number>>;
  fail: Partial<Record<Target, ErrorCode>>;
}

const none = (): Settings => ({ id: 'controls', delay: {}, fail: {} });
const isSettings = withText<Settings>('id');

function target(routeId: RouteId | undefined): Target {
  if (routeId === undefined) return ALL;
  if (!Object.hasOwn(routes, routeId)) throw new Error(`Unknown route "${routeId}".`);
  return routeId;
}

export function createControls(records: Records) {
  function read(): Settings {
    try {
      return records.read('controls', isSettings) ?? none();
    } catch {
      // Unreadable data is reported by the routes that need it; reset still works.
      return none();
    }
  }

  return {
    delay(milliseconds: number, routeId?: RouteId) {
      if (!(milliseconds >= 0)) throw new Error('A delay is 0 or more milliseconds.');
      const settings = read();
      settings.delay[target(routeId)] = milliseconds;
      records.write('controls', settings);
    },
    fail(code: ErrorCode, routeId?: RouteId) {
      const settings = read();
      settings.fail[target(routeId)] = errorCodeSchema.parse(code);
      records.write('controls', settings);
    },
    clear() {
      records.remove('controls');
    },
    /** What applies to one route; a setting for the route wins over one for all. */
    forRoute(routeId: RouteId) {
      const { delay, fail } = read();
      return { delay: delay[routeId] ?? delay[ALL] ?? 0, fail: fail[routeId] ?? fail[ALL] };
    },
  };
}

export type Controls = ReturnType<typeof createControls>;
