# Environments

Stage Passport uses two Firebase projects, so development doesn't change real data by default.

| Build | Firebase project | Config comes from |
|---|---|---|
| Local (`npx expo start`) | `stage-passport-dev` | `.env.local` |
| EAS `development` and `preview` | `stage-passport-dev` | EAS environment variables |
| EAS `production` | `stage-passport` | EAS environment variables |

Accounts aren't shared between projects. Sign up separately in development.

## Safety check

`app.config.ts` stops the app from loading when the build and the project don't match:

- Development and preview builds can't use `stage-passport`, unless `ALLOW_PRODUCTION_FIREBASE=1` is set.
- Production builds can't use any other project.

`eas.json` sets `APP_ENV=production` for production builds. Anything else counts as development.

Settings shows the Firebase project in every build except production.

## Local setup

Put the development config in `.env.local`. The values are in the Firebase console, under the `stage-passport-dev` project settings.

To run locally against production, keep its config in `.env.prod.local`. Expo doesn't load that file by itself.

```sh
(set -a; . ./.env.prod.local; set +a; ALLOW_PRODUCTION_FIREBASE=1 npx expo start)
```

This reads and writes real data. To switch back, stop Expo and run `npx expo start`.

After switching, fully close and reopen the app. Rebuild any installed development build that has to run without Expo, since it keeps the config it was built with.

## Firestore rules

Rules live in `firestore.rules`. Deploys go to development unless you choose production.

```sh
npx firebase-tools deploy --only firestore:rules
npx firebase-tools deploy --only firestore:rules -P production
```
