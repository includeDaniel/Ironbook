import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';

import type * as schema from './schema';

/**
 * Driver-agnostic database type. The app uses expo-sqlite; tests use better-sqlite3.
 * Both are synchronous SQLite drivers, so repositories work with either.
 */
export type Database = BaseSQLiteDatabase<'sync', any, typeof schema>;
