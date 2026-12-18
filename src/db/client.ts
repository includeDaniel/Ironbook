import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';

import { installCryptoPolyfill } from '@/lib/crypto-polyfill';

import * as schema from './schema';

installCryptoPolyfill();

export const DATABASE_NAME = 'ironbook.db';

const sqlite = openDatabaseSync(DATABASE_NAME, { enableChangeListener: true });
sqlite.execSync('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');

export const db = drizzle(sqlite, { schema });
