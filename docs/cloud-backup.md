# Cloud backup

The phone stays the source of truth: every screen reads and writes SQLite, and
the app works fully offline. With an account (Conta e backup), the data is
copied to Supabase and comes back on any other phone signed in to the same
account.

## Setup

1. Create a Supabase project and run
   [`supabase/migrations/20261223000000_cloud_backup.sql`](../supabase/migrations/20261223000000_cloud_backup.sql)
   in its SQL Editor.
2. Copy the Project URL and the publishable key (`sb_publishable_…`) into
   `.env` for local runs, and into the repository variables
   `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for the
   preview and staging updates. The publishable key is meant to ship in the
   app; row-level security protects the data. Never put the secret key or the
   database password in the app or the repository.

Without these variables the app hides login and backup.

## What is synced

| Table                                      | Sent when                               |
| ------------------------------------------ | --------------------------------------- |
| `exercise`                                 | only custom exercises (`is_custom = 1`) |
| `routine`, `routine_exercise`              | always                                  |
| `activity` and the workout tables below it | once the workout is finished            |
| `personal_record`                          | always                                  |

Settings and the bundled exercise library are not synced. The list lives in
`src/features/sync/domain/tables.ts`; a test checks it against the SQLite
schema, so a new column fails CI until it is added there and to Supabase.

## How a sync works

```mermaid
sequenceDiagram
  participant App as SQLite (phone)
  participant Sync as runSync
  participant Cloud as Supabase
  Sync->>App: rows with updated_at ≥ push cursor
  Sync->>Cloud: upsert by id (user_id comes from the login)
  Note over Cloud: trigger keeps the newer updated_at<br/>and stamps server_updated_at
  Sync->>Cloud: rows with server_updated_at ≥ pull cursor − 1 min
  Sync->>App: insert or update when newer, in one transaction
```

- **Newest edit wins**, by `updated_at`, on both sides. Running a sync twice
  changes nothing.
- **Deletes are soft deletes** (`deleted_at`), so they travel like any edit.
- **Cursors** are kept per table in the local `sync_state` table. Signing in
  with another account starts again from zero.
- A pulled row whose parent is missing on the phone (for example an exercise
  from a newer app version) is skipped rather than failing the sync.

Syncs run on login, when the app opens or returns to the foreground (at most
every 5 minutes), after finishing a workout, and from "Sincronizar agora".

## Remote schema

Each Supabase table mirrors its SQLite table with the values as SQLite stores
them (timestamps in ms as `bigint`, booleans as 0/1, lists as JSON text), plus
`user_id` and `server_updated_at`. Row-level security limits every row to its
owner. Schema changes go in a new file under `supabase/migrations/`.
