import { customType } from 'drizzle-orm/pg-core';

/**
 * A received line, kept as one JSON string. The driver already decodes it, and Drizzle's
 * own jsonb type would decode it a second time: the line "true" would come back as true.
 */
export const rawLine = customType<{ data: string; driverData: string }>({
  dataType: () => 'jsonb',
  toDriver: (line) => JSON.stringify(line),
  fromDriver: (line) => line,
});
