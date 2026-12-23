# Database

Ironbook is offline-first: all data lives in a local SQLite database on the phone (`ironbook.db`), accessed through [Drizzle ORM](https://orm.drizzle.team/) on top of `expo-sqlite`. A cloud backend (Supabase) is planned for phase 2 and will sync the same relational model.

The schema is defined in TypeScript in [`src/db/schema/`](../src/db/schema). Migrations are generated from it into [`drizzle/`](../drizzle).

## Entity-relationship diagram

```mermaid
erDiagram
    exercise ||--o{ routine_exercise : "is planned in"
    routine ||--o{ routine_exercise : "has"
    activity ||--o| strength_session : "is detailed by"
    routine |o--o{ strength_session : "is followed by"
    strength_session ||--o{ session_exercise : "has"
    exercise ||--o{ session_exercise : "is performed in"
    session_exercise ||--o{ exercise_set : "has"
    exercise ||--o{ personal_record : "has"
    exercise_set |o--o{ personal_record : "sets"

    exercise {
        text id PK "UUID"
        text source_id UK "seed dataset id, null if custom"
        text name
        text primary_muscle
        json secondary_muscles "string[]"
        text equipment
        text measurement_type "weight_reps | reps | time"
        json instructions "string[]"
        json images "string[] (URLs)"
        text video_url
        boolean is_custom
    }

    routine {
        text id PK "UUID"
        text name "e.g. Treino A"
        integer position
        text color
        boolean is_archived
    }

    routine_exercise {
        text id PK "UUID"
        text routine_id FK
        text exercise_id FK
        integer position
        integer warmup_sets
        integer prep_sets
        integer target_sets
        integer reps_min
        integer reps_max
        integer rest_seconds
        text note
    }

    activity {
        text id PK "UUID"
        text type "strength (run in phase 3)"
        timestamp started_at
        timestamp ended_at
        text note
    }

    strength_session {
        text id PK "UUID"
        text activity_id FK, UK
        text routine_id FK "null for free workouts"
    }

    session_exercise {
        text id PK "UUID"
        text session_id FK
        text exercise_id FK
        integer position
        integer target_reps_min "copied from the routine"
        integer target_reps_max "copied from the routine"
        integer rest_seconds "copied from the routine"
        text note
    }

    exercise_set {
        text id PK "UUID"
        text session_exercise_id FK
        integer set_number
        real weight_kg "always kg"
        integer reps
        integer duration_seconds
        real rpe
        text type "warmup | preparation | normal | drop | failure"
        boolean is_completed
    }

    personal_record {
        text id PK "UUID"
        text exercise_id FK
        text type "max_weight | estimated_1rm | max_volume"
        real value
        text set_id FK
        timestamp achieved_at
    }

    settings {
        integer id PK "always 1"
        text weight_unit "kg | lb"
        integer default_rest_seconds
        integer week_starts_on "0 Sunday, 1 Monday"
    }
```

Every table except `settings` also has `created_at`, `updated_at` and `deleted_at` (omitted above for readability).

Bundled exercises use a fixed id, `fedb:` + their free-exercise-db id (migration `0003_stable_exercise_ids`), so routines and workouts synced between devices point at the same exercise. Custom exercises keep random UUIDs.

Weights are always stored in kilograms. `settings.weight_unit` (kg or lb) only changes how the app shows and reads weights (`src/features/settings/domain/weight-unit.ts`); the single settings row is created the first time the user changes a preference.

## How the model is organized

```mermaid
flowchart LR
    subgraph Plan["Plan (what you intend to do)"]
        routine --> routine_exercise
    end
    subgraph Log["Log (what you actually did)"]
        activity --> strength_session --> session_exercise --> exercise_set
    end
    subgraph Catalog
        exercise
    end
    subgraph Derived
        personal_record
    end
    routine_exercise -.-> exercise
    session_exercise -.-> exercise
    strength_session -. "optional" .-> routine
    exercise_set -. "computed on save" .-> personal_record
```

- **Plan vs. log.** Routines (`routine`, `routine_exercise`) describe the plan. Sessions copy what was actually done into their own tables, so editing or deleting a routine never changes past workouts.
- **`activity` is the root of every workout.** A strength workout is an `activity` plus a `strength_session`. Running (phase 3) will add a `run_session` linked to the same `activity`, so history and calendars show both kinds together. Nutrition (phase 4) will live in separate tables, joined to training only by date.
- **Warm-up, preparation and working sets.** A routine plans each exercise as `warmup_sets` light warm-up sets, then `prep_sets` preparation (feeder) sets approaching the working weight, then `target_sets` working sets with the rep range and rest. In a session every set is an `exercise_set` row whose `type` says which kind it is.
- **A workout's life cycle.** Starting a workout inserts the `activity` with `started_at` and no `ended_at`, then one `session_exercise` per routine exercise (with its rep target and rest copied over) and its planned `exercise_set` rows, prefilled with what was done last time. Every change is written immediately, so closing the app loses nothing, and the workout without `ended_at` is the one in progress (only one at a time). Saving sets `ended_at` and the note, deletes the sets that were not done, and stores new personal records. Discarding deletes the `activity`, which cascades to everything below it.
- **Metrics are computed, not stored.** Volume, estimated 1RM and weekly sets come from `exercise_set`, counting only working sets (`normal`, `drop`, `failure`), never `warmup` or `preparation`. Personal records are the exception: they are stored in `personal_record` when a session is saved, so they load fast.

## Conventions

| Convention                                                | Why                                                                                          |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| UUID primary keys generated on the device                 | Rows can be created offline and synced later without id clashes                              |
| `created_at` / `updated_at` / `deleted_at` on every table | Soft deletes and change tracking make phase 2 sync straightforward                           |
| Soft delete (`deleted_at`) for user data                  | Past sessions keep pointing to exercises and routines that were "deleted"                    |
| Weight always stored in kg                                | The kg/lb setting only affects display                                                       |
| Timestamps stored as integers (ms since epoch)            | Drizzle maps them to `Date`                                                                  |
| Lists stored as JSON text                                 | `secondary_muscles`, `instructions` and `images` are read whole and never queried by element |
| Table named `exercise_set`, not `set`                     | `SET` is an SQL keyword                                                                      |

Foreign keys are enforced (`PRAGMA foreign_keys = ON`). Deleting an `activity` cascades to its session, exercises and sets. Deleting a `routine` (hard delete) sets `strength_session.routine_id` to null.

Any edit that should reach the cloud backup must bump `updated_at`. `sync_state` is local bookkeeping for the backup (one row per synced table) and is not part of the diagram; see [Cloud backup](./cloud-backup.md).

## Migrations

1. Change the schema in `src/db/schema/`.
2. Run `npm run db:generate`. This writes a new SQL file to `drizzle/` and updates `drizzle/migrations.js`.
3. Commit the schema change and the generated files together.

The app applies pending migrations on startup (`DatabaseProvider`, using Drizzle's `useMigrations`). CI runs `npm run db:check`, which fails when the schema changed without a generated migration.

## Testing

Repositories accept a driver-agnostic `Database` type (`src/db/types.ts`). Tests use an in-memory `better-sqlite3` database with the same migrations (`createTestDatabase` in `src/db/testing.ts`), so queries run against real SQLite in Jest.
