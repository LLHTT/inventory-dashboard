// The only writer of activity_event. Insert only.
import { randomUUID } from 'node:crypto';
import type { ActivityLog } from '../activityLog';
import type { Clock } from '../clock';
import type { Database } from './connection';
import { activityEvent } from './schema/activity';

export const databaseActivityLog = (db: Database, clock: Clock): ActivityLog => ({
  async record(activity) {
    await db.insert(activityEvent).values({ ...activity, id: randomUUID(), createdAt: clock.now() });
  },
});
