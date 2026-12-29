# Architecture

Stage Passport is a React Native app that talks to Firebase directly. Firebase Authentication handles sign-in, and Cloud Firestore stores each user's performances and catalog. There's no separate backend. The app does its own grouping, search, and data repairs, and Firestore security rules decide who can read and write what.

## High-Level System

```text
React Native app (Expo, TypeScript)
  screens → hooks and context → repositories
        │                            │
        ▼                            ▼
Firebase Authentication       Cloud Firestore
  (email and password)          users/{uid}/...
                                     │
                              firestore.rules
                              (owner-only access)
```

## App Layers

Code is grouped by feature under `src/features/`: `auth`, `performances`, `catalog`, `genres`, `tags`, `billings`, `venues`, and `settings`.

* **Screens** show lists, detail screens, and forms.
* **Hooks and context** hold app state. `PerformancesContext` and `usePerformancesData` keep every collection in memory for the signed-in user. `usePerformanceActions` and `useCatalogActions` handle saves and deletes.
* **Services and utils** hold the rules that don't need Firestore, such as building show IDs, grouping performances into concerts and artists, search, sorting, and dates.
* **Repositories** (`src/features/*/repository/`) are the only code that calls Firestore, apart from `userDataService.ts`, which deletes an account's data. Each one reads, listens to, and writes one or two collections.

## Authentication

The app signs in with Firebase Authentication using email and password, and keeps the session in AsyncStorage. Every Firestore path starts with `users/{uid}`, and `firestore.rules` allows access only when the signed-in user's ID matches that `uid`. The rules also limit each collection to its known fields and types. Anything outside `users/{uid}` is denied.

Deleting an account (Settings → Delete Account) re-checks the password, deletes every collection under `users/{uid}`, and then deletes the login.

## Data Flow

```text
Sign in
  │
  ▼
Load each collection from the device cache (AsyncStorage)
  │
  ▼
Listen to each Firestore collection (onSnapshot)
  │
  ▼
Save each server snapshot back to the cache
  │
  ▼
After every collection has synced: repair saved data
```

* **Device cache:** Firestore's own cache is memory-only in React Native, so the app saves each collection in AsyncStorage (`performancesCache.ts`). A cold start shows the last sync right away. A snapshot from Firestore's cache before the first server sync never replaces saved data.
* **Writes:** forms write straight to Firestore. Saves that touch many performances, like a whole concert or all of an artist's shows, use batched writes of up to 450 documents.
* **Repairs:** once all of an account's data has synced, the app corrects show IDs and date sort keys that don't match the current rules, and `catalogRepairService.ts` adds missing catalog entries and moves misplaced ones.
* **Saving waits for the first sync:** until performances have synced from the server, saving is blocked instead of queued, since a queued write would be lost if the app were closed.

## Derived Records

Concerts and artists aren't stored as their own documents. A concert is every performance with the same `showId`, and an artist is every performance whose name matches, ignoring case and outer spaces. See [database.md](database.md).

## Environments

Development and preview builds use the `stage-passport-dev` Firebase project, and production builds use `stage-passport`. `app.config.ts` refuses a build that uses the wrong one. See [environments.md](environments.md).

## History

An earlier version used a Spring Boot REST API and PostgreSQL on AWS. It was archived because it cost too much to run. The code is on the [`archive/postgres-backend`](https://github.com/liannnaa/StagePassport/tree/archive/postgres-backend) branch.
