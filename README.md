# Stage Passport

Track every show you've ever attended.

Stage Passport is an iOS app for live music fans. It keeps a searchable archive of the performances, artists, venues, and concerts you've seen. The app is built with React Native and talks to Firebase directly: Firebase Authentication for sign-in and Cloud Firestore for data. There's no separate backend.

[App Store](https://apps.apple.com/app/apple-store/id6762957272?pt=128814075&ct=github&mt=8)

---

## Features

- Track concerts, festivals, and live performances
- Organize performances by concert, artist, venue, city, or date
- View artist history and performance statistics
- Create custom genres, sub-genres, venues, and tags
- Fast search across your entire archive
- Automatic grouping of related performances
- Secure authentication and cloud synchronization
- Built for long-term scalability as collections grow

---

## Tech Stack

- React Native, Expo, and TypeScript
- Firebase Authentication (email and password)
- Cloud Firestore, with security rules in `firestore.rules`
- AsyncStorage for the on-device cache
- Jest and React Native Testing Library
- EAS Build for App Store builds

---

## Architecture

```
React Native app (Expo)
        │
        ├──► Firebase Authentication
        │
        └──► Cloud Firestore
               users/{uid}/performances, venues, genres,
               subGenres, billings, tags
```

Screens read and write through feature repositories in `src/features/*/repository/`, which call the Firestore SDK. Security rules let each signed-in user read and write only their own `users/{uid}` data. More detail: [docs/architecture.md](docs/architecture.md) and [docs/database.md](docs/database.md).

---

## Highlights

- **Per-user data:** every record lives under `users/{uid}`, and the rules check each field's name and type on write.
- **Fast cold starts:** each collection is saved on the device, so the app shows the last sync right away and then listens for live updates.
- **Batched writes:** saving a whole concert or all of an artist's performances, such as tagging every artist at a show, writes in batches of up to 450.
- **Repairs after sync:** once all of an account's data has synced, the app fixes saved show IDs, sort keys, and catalog entries that don't match the current rules.
- **Separate environments:** development and preview builds use their own Firebase project, and a config check stops a build from using the wrong one. See [docs/environments.md](docs/environments.md).

---

## Run Locally

```sh
npm ci
npx expo start
```

The app needs `.env.local` in the repo root with the Firebase config (`FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_STORAGE_BUCKET`, `FIREBASE_MESSAGING_SENDER_ID`, `FIREBASE_APP_ID`, and `FIREBASE_MEASUREMENT_ID`). Where the values come from, and how to switch projects: [docs/environments.md](docs/environments.md).

No access to `stage-passport-dev`? Create your own Firebase project, turn on email and password sign-in and Firestore, put its config in `.env.local`, and deploy the rules with `npx firebase-tools deploy --only firestore:rules --project <your-project-id>`.

Tests and type checks:

```sh
npm test
npx tsc --noEmit
```

---

## Repository Structure

```
App.tsx              App entry: providers and navigation
app.config.ts        Expo config and the Firebase environment check
firestore.rules      Firestore security rules
docs/                Architecture, database, and environment docs
src/
  features/          One folder per area: auth, performances, catalog,
                     genres, tags, billings, venues, settings
  components/        Shared UI components
  navigation/        Navigation setup
  theme/             Shared styles and tokens
  utils/             Small shared helpers
  __tests__/         Jest tests
```

---

## History

An earlier version of the app used a Spring Boot and PostgreSQL backend on AWS. It cost too much to run, so it was archived. The code is on the [`archive/postgres-backend`](https://github.com/liannnaa/StagePassport/tree/archive/postgres-backend) branch.

---

## Future Roadmap

- Concert recommendations
- Upcoming concert integration
- Social sharing
- Artist discovery
- Import from music services
- Analytics dashboard
- Web application

---

## License

This project is licensed under the MIT License.

---

## Author

Lianna Poblete

- LinkedIn: https://www.linkedin.com/in/liannapoblete
- GitHub: https://github.com/liannnaa
