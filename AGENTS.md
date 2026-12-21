This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Ironbook conventions

### Language

- Code, comments, commit messages, PRs, README, docs and workflows are written in English.
- User-facing UI text is Brazilian Portuguese (pt-BR), including number formats (`72,5 kg`).

### Authorship and attribution

The repository owner is the only author. AI tools are never credited.

- Commits are authored and committed by the owner. Never add `Co-Authored-By`, `Claude-Session` or "Generated with" trailers. `commitlint` rejects them locally (`no-ai-attribution` rule) and in CI (Commit messages job).
- PR descriptions and GitHub comments carry no AI attribution headers or footers.
- `.claude/settings.json` turns off Claude Code's default commit and PR attribution.

### Git workflow

- Trunk-based: short branches off `main` (`feat/…`, `fix/…`, `chore/…`), one PR each, merged with green CI.
- Commit messages and PR titles follow Conventional Commits; `commitlint` and Husky enforce it.
- Do not stack PRs on top of each other. If one must depend on another, retarget it to `main` as soon as the base merges.
- Fill in `.github/pull_request_template.md`.

### Code structure

- Feature-based code in `src/features/<feature>/{domain,data,ui}`.
  - `domain/`: pure business rules (no React, no database). Always tested.
  - `data/`: repositories over Drizzle. Tested against an in-memory database (`createTestDatabase()` in `src/db/testing.ts`).
  - `ui/`: screens, hooks and components.
- `src/app/` holds routes only. Never put tests or components there (every file becomes a route).
- Shared UI lives in `src/components/`; theme tokens in `src/theme/`. Icons are copied Lucide paths in `src/components/icons.tsx` (the `lucide-react-native` package doubled the bundle).
- Screens re-read data when `useDatabaseVersion()` changes; include it in `useMemo` dependencies.

### Database

- Offline-first: everything is stored in SQLite on the device (expo-sqlite + Drizzle).
- After changing `src/db/schema/`, run `npx drizzle-kit generate --name <snake_case_name>` and commit the migration. CI runs `npm run db:check`.
- The schema must not import Expo modules (drizzle-kit runs it in Node).
- Deleting user data is a soft delete (`deletedAt`) unless it was never saved.
- See `docs/database.md` and `docs/architecture.md`.

### Testing

- Jest + jest-expo + React Native Testing Library v14: `await render(...)` and `await fireEvent...`.
- Screen tests mock data hooks with `jest.mock` so they never load expo-sqlite.

### UX rules from the product owner

- Every action must be visible on screen. A long-press can be a shortcut, never the only way.
- Whenever a keyboard is open there must be a visible way to close it (`KeyboardDoneButton`), and scroll views use `keyboardDismissMode="on-drag"`.
- Visual style: dark theme by default, Geist, ink with orange as the only accent, lists with dividers, no cards or badges.

### Before opening a PR

- `npm run validate` (typecheck, lint, format, tests with coverage).
- `npm run db:check` when the schema changed.
- For native dependencies use `npx expo install` and check the app still runs in Expo Go.
