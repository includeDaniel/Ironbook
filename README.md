# Ironbook

A workout logbook for your phone: build your training plans, log sets and reps in every session and track your progress with data. Running and nutrition are on the roadmap.

## Stack

- [Expo](https://expo.dev) (React Native) + strict TypeScript
- Expo Router for navigation
- SQLite + Drizzle (offline-first) — coming soon
- Jest + React Native Testing Library
- EAS Update and EAS Build for distribution

## Documentation

Architecture and database diagrams live in [`docs/`](./docs/README.md).

## Getting started

Requires Node 22+ (see `.nvmrc`).

```bash
npm install
npm start          # starts Metro; scan the QR code with the Expo Go app
```

| Command             | What it does                            |
| ------------------- | --------------------------------------- |
| `npm run typecheck` | Type checking                           |
| `npm run lint`      | ESLint                                  |
| `npm run format`    | Formats with Prettier                   |
| `npm test`          | Runs the tests                          |
| `npm run validate`  | Everything CI runs (except Expo Doctor) |

## Project structure

```
src/
  app/                 routes (Expo Router) — screens and layouts only
  features/<feature>/  feature-based code
    domain/            pure TypeScript business rules, with tests
  theme/               design tokens
```

## Workflow

- **Trunk-based:** `main` is always releasable. Every change starts on a short-lived branch (`feat/...`, `fix/...`) and lands through a PR.
- **Commits** follow [Conventional Commits](https://www.conventionalcommits.org/) (enforced by commitlint). PRs are squash-merged.
- **Git hooks (Husky):** `pre-commit` runs ESLint + Prettier on staged files; `commit-msg` validates the message.
- **Language:** code, commits, PRs and docs in English; UI text in Brazilian Portuguese.

## CI/CD (GitHub Actions)

| Trigger           | Workflow                 | What happens                                                              |
| ----------------- | ------------------------ | ------------------------------------------------------------------------- |
| PR opened/updated | `ci.yml`                 | Typecheck, lint, format check, tests with coverage, Expo Doctor           |
| PR opened/updated | `preview.yml`            | EAS Update on branch `pr-<n>` and a PR comment with a QR code for Expo Go |
| Merge to `main`   | `deploy-staging.yml`     | CI + EAS Update on the `staging` channel                                  |
| `vX.Y.Z` tag      | `release-production.yml` | CI + manual approval + production EAS Build + GitHub Release              |

### Required GitHub setup

1. **Variables** `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for login and backup (see [docs/cloud-backup.md](./docs/cloud-backup.md)).
1. **Secret** `EXPO_TOKEN` (Settings → Secrets and variables → Actions), created at [expo.dev/settings/access-tokens](https://expo.dev/settings/access-tokens).
1. **Environments** `staging` and `production` (Settings → Environments). On `production`, enable _Required reviewers_ so builds wait for approval.
1. **Protect `main`** (Settings → Rules): require a PR, require the CI checks to pass and allow squash merge only.

### Releasing a version

```bash
npm version minor   # bumps package.json and creates the vX.Y.Z tag
git push --follow-tags
```

Also bump `version` in `app.json` when the change needs a new binary (`runtimeVersion` follows the app version).

## Exercise library

The app ships with 100 exercises from [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (public domain), pinned to a commit. The curated list and Portuguese names live in `scripts/curated-exercises.json`. To regenerate the bundled seed after editing it:

```bash
node scripts/build-exercise-seed.mjs
```

The seed is applied on every app start (upsert by `source_id`), so changes reach existing installs without touching custom exercises. Exercise images are loaded from GitHub and cached on the device.

Users can also create their own exercises (`is_custom = 1`, no `source_id`) from the library's "+" button or from an empty search. Only custom exercises can be edited or deleted; deleting one also removes it from routines, while past sessions keep it.
