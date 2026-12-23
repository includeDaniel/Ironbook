import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import * as schema from './schema';

const MIGRATIONS = path.resolve(__dirname, '../../drizzle');

/** A copy of the migrations folder that stops before `tag`. */
function migrationsBefore(tag: string): string {
  const folder = mkdtempSync(path.join(tmpdir(), 'migrations-'));
  cpSync(MIGRATIONS, folder, { recursive: true });
  const journalPath = path.join(folder, 'meta/_journal.json');
  const journal = JSON.parse(readFileSync(journalPath, 'utf8'));
  const index = journal.entries.findIndex((entry: { tag: string }) => entry.tag === tag);
  journal.entries = journal.entries.slice(0, index);
  writeFileSync(journalPath, JSON.stringify(journal));
  return folder;
}

describe('0003_stable_exercise_ids', () => {
  it('moves bundled exercises and every reference to fixed ids', () => {
    const sqlite = new Database(':memory:');
    sqlite.pragma('foreign_keys = ON');
    const db = drizzle(sqlite, { schema });
    migrate(db, { migrationsFolder: migrationsBefore('0003_stable_exercise_ids') });

    const now = Date.now();
    sqlite.exec(`
      INSERT INTO exercise (id, source_id, name, primary_muscle, secondary_muscles, instructions,
          images, is_custom, created_at, updated_at)
        VALUES ('random-1', 'Pushups', 'Flexão', 'chest', '[]', '[]', '[]', 0, ${now}, ${now}),
               ('custom-1', NULL, 'Meu exercício', 'chest', '[]', '[]', '[]', 1, ${now}, ${now});
      INSERT INTO routine (id, name, created_at, updated_at) VALUES ('r1', 'A', ${now}, ${now});
      INSERT INTO routine_exercise (id, routine_id, exercise_id, position, created_at, updated_at)
        VALUES ('re1', 'r1', 'random-1', 0, ${now}, ${now}),
               ('re2', 'r1', 'custom-1', 1, ${now}, ${now});
      INSERT INTO activity (id, type, started_at, ended_at, created_at, updated_at)
        VALUES ('a1', 'strength', ${now}, ${now}, ${now}, ${now});
      INSERT INTO strength_session (id, activity_id, created_at, updated_at)
        VALUES ('s1', 'a1', ${now}, ${now});
      INSERT INTO session_exercise (id, session_id, exercise_id, position, created_at, updated_at)
        VALUES ('se1', 's1', 'random-1', 0, ${now}, ${now});
      INSERT INTO personal_record (id, exercise_id, type, value, achieved_at, created_at, updated_at)
        VALUES ('pr1', 'random-1', 'max_weight', 60, ${now}, ${now}, ${now});
    `);

    migrate(db, { migrationsFolder: MIGRATIONS });

    const ids = (table: string) =>
      sqlite.prepare(`SELECT exercise_id AS id FROM ${table} ORDER BY id`).all();
    expect(sqlite.prepare('SELECT id FROM exercise ORDER BY id').all()).toEqual([
      { id: 'custom-1' },
      { id: 'fedb:Pushups' },
    ]);
    expect(ids('routine_exercise')).toEqual([{ id: 'custom-1' }, { id: 'fedb:Pushups' }]);
    expect(ids('session_exercise')).toEqual([{ id: 'fedb:Pushups' }]);
    expect(ids('personal_record')).toEqual([{ id: 'fedb:Pushups' }]);
    expect(sqlite.pragma('foreign_key_check')).toEqual([]);
  });
});
