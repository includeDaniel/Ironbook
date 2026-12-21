# Architecture

Ironbook is a React Native app built with [Expo](https://expo.dev) (SDK 58) and TypeScript. It runs on iOS and Android, works fully offline, and stores everything in a local SQLite database.

> Some parts below arrive in follow-up PRs (theme, exercise library, routines). The diagrams show the intended structure, and each section says what exists today.

## Layers

```mermaid
flowchart TD
    subgraph App["src/app (Expo Router)"]
        routes["Routes and layouts<br/>one file per screen"]
    end

    subgraph Features["src/features/*"]
        ui["ui/<br/>screens, components, hooks"]
        data["data/<br/>repositories, seed data"]
        domain["domain/<br/>pure TypeScript rules"]
    end

    subgraph Shared["Shared"]
        components["src/components<br/>design system"]
        theme["src/theme<br/>tokens from Figma"]
    end

    subgraph DB["src/db"]
        schema["schema/<br/>Drizzle tables"]
        client["client.ts<br/>expo-sqlite connection"]
        provider["DatabaseProvider<br/>runs migrations"]
    end

    sqlite[("SQLite<br/>ironbook.db")]

    routes --> ui
    ui --> components
    ui --> domain
    ui --> data
    components --> theme
    data --> domain
    data --> schema
    data --> client
    client --> sqlite
    provider --> client
```

| Layer               | Responsibility                                                                 | Depends on                      |
| ------------------- | ------------------------------------------------------------------------------ | ------------------------------- |
| `src/app`           | Routing only. Each route file reads params and renders a feature screen.       | Feature UI                      |
| `features/*/ui`     | Screens, feature components and hooks that call repositories.                  | Domain, data, shared components |
| `features/*/data`   | Repositories: all SQL for the feature, behind plain functions.                 | Domain, `src/db`                |
| `features/*/domain` | Business rules with no React or database imports (metrics, formatting, rules). | Nothing                         |
| `src/components`    | Reusable UI (`AppText`, `Screen`, `Button`…) styled with theme tokens.         | Theme                           |
| `src/theme`         | Colors, typography and spacing taken from the Figma file.                      | Nothing                         |
| `src/db`            | Schema, connection, migrations and the shared `Database` type.                 | Drizzle, expo-sqlite            |

Rules that keep this structure:

- **Domain code is pure.** It is the easiest layer to test and holds the logic that matters most (volume, estimated 1RM, personal records), so it is written test-first.
- **Only repositories talk to the database.** Screens never build queries. This keeps SQL in one place per feature and lets tests swap the driver.
- **Features don't import each other's UI.** When two features meet (for example, picking an exercise for a routine), the route file wires them together.
- **Nothing but routes lives in `src/app`.** Every file there becomes a screen, so tests and components go elsewhere.

## Folder structure

```
src/
  app/                  routes (Expo Router)
  components/           shared UI
  db/
    schema/             Drizzle table definitions
    client.ts           expo-sqlite connection
    database-provider.tsx
    testing.ts          in-memory database for tests
    types.ts            driver-agnostic Database type
  features/
    home/               Início: next workout and this week
    history/            Histórico: calendar, saved workouts, delete
    progress/           Progresso: volume, frequency, muscle groups, exercise 1RM
    workouts/           live workout and summary (data, domain, ui)
    exercises/          library and custom exercises (data, domain, ui)
    routines/           Fichas (data, domain, ui)
  lib/                  small utilities (ids, polyfills)
  theme/                design tokens
drizzle/                generated SQL migrations
docs/                   this documentation
scripts/                build scripts (exercise seed)
```

## Reading and writing data

```mermaid
sequenceDiagram
    actor User
    participant Screen as Screen (ui)
    participant Hook as Hook (ui)
    participant Repo as Repository (data)
    participant DB as SQLite

    User->>Screen: opens the screen
    Screen->>Hook: useRoutines()
    Hook->>Repo: list()
    Repo->>DB: SELECT … (Drizzle)
    DB-->>Repo: rows
    Repo-->>Hook: typed objects
    Hook-->>Screen: data
    User->>Screen: edits something
    Screen->>Repo: updateTargets(…)
    Repo->>DB: UPDATE …
    DB-->>Hook: change event
    Hook->>Repo: list() again
    Hook-->>Screen: fresh data
```

All database calls are synchronous (expo-sqlite's sync API), which keeps screens simple and is fast enough for a single user's data. Writes are saved immediately, so there is no "unsaved changes" state. Hooks re-run their queries when expo-sqlite reports a change.

## App startup

```mermaid
sequenceDiagram
    participant OS
    participant Layout as Root layout
    participant Fonts as expo-font
    participant Provider as DatabaseProvider
    participant DB as SQLite

    OS->>Layout: launch (splash screen visible)
    Layout->>Fonts: load Geist
    Fonts-->>Layout: ready
    Layout->>Provider: render
    Provider->>DB: open ironbook.db, enable foreign keys
    Provider->>DB: apply pending migrations
    Provider->>DB: upsert bundled exercises
    Provider-->>Layout: render screens
    Layout->>OS: hide splash screen
```

Today `DatabaseProvider` opens the database and runs migrations. Fonts and the exercise seed come with the theme and library PRs.

## Delivery pipeline

```mermaid
flowchart LR
    dev["Feature branch"] --> pr["Pull request"]
    pr --> ci["CI<br/>typecheck · lint · format<br/>db:check · tests · expo-doctor"]
    pr --> preview["Preview<br/>EAS Update branch pr-N<br/>QR code for Expo Go"]
    ci --> merge["Merge to main"]
    merge --> staging["Deploy staging<br/>CI + EAS Update<br/>channel staging"]
    merge --> tag["Tag vX.Y.Z"]
    tag --> approval{{"Manual approval<br/>environment production"}}
    approval --> build["EAS Build production<br/>+ GitHub Release"]
```

| Workflow                 | Trigger        | What it does                                                       |
| ------------------------ | -------------- | ------------------------------------------------------------------ |
| `ci.yml`                 | Every PR       | Typecheck, lint, format check, migration check, tests, Expo Doctor |
| `preview.yml`            | Every PR       | Publishes an EAS Update and comments a QR code for Expo Go         |
| `deploy-staging.yml`     | Push to `main` | Runs CI, then publishes to the `staging` channel                   |
| `release-production.yml` | `vX.Y.Z` tag   | Runs CI, waits for approval, starts the production build           |

## Key technology choices

| Need            | Choice                                    | Reason                                                                       |
| --------------- | ----------------------------------------- | ---------------------------------------------------------------------------- |
| App framework   | Expo + React Native + TypeScript (strict) | One codebase for iOS and Android, testable in Expo Go, cloud builds with EAS |
| Navigation      | Expo Router                               | File-based routes, typed links                                               |
| Local storage   | expo-sqlite + Drizzle ORM                 | Offline-first, real SQL for dashboards, typed schema and migrations          |
| Tests           | Jest + React Native Testing Library       | Domain and repository tests run on real SQLite (better-sqlite3)              |
| Distribution    | EAS Update and EAS Build                  | Previews per PR, over-the-air updates to staging, store builds from tags     |
| Cloud (phase 2) | Supabase (Postgres + Auth)                | Same relational model as the local database, for backup, sync and login      |
