import { integer, text } from 'drizzle-orm/sqlite-core';
import { generateId } from '../../lib/id';

/** UUID primary key, generated on the device so rows can be synced later. */
export const id = () => text('id').primaryKey().$defaultFn(generateId);

/** Audit columns shared by every table. `deleted_at` enables soft deletes for future sync. */
export const timestamps = {
  createdAt: integer('created_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date())
    .$onUpdateFn(() => new Date()),
  deletedAt: integer('deleted_at', { mode: 'timestamp_ms' }),
};
