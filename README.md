# Stage Passport

Track every show you've ever attended.

Stage Passport is a full-stack concert tracking platform that helps live music fans build a searchable archive of performances, artists, venues, and concerts. Available on the App Store, Stage Passport combines a native mobile experience with a scalable backend designed to support rich catalog management, fast search, and long-term data growth.

**App Store:** https://apps.apple.com/us/app/stage-passport/id6762957272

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

### Mobile

- React Native
- Expo
- TypeScript

### Backend

- Java
- Spring Boot
- Spring Security
- REST APIs
- Firebase Authentication

### Database

- PostgreSQL
- Normalized relational schema

### Infrastructure

- Docker
- Gradle
- GitHub
- Firebase

---

## Architecture

```
React Native (Expo)
        │
        ▼
Spring Boot REST API
        │
        ▼
 PostgreSQL Database
        │
        ▼
 Firebase Authentication (auth only)
```

The backend follows a layered architecture consisting of controllers, services, and SQL persistence. Authentication is handled through Firebase while application data is stored in PostgreSQL.

---

## Highlights

### REST API

The backend exposes REST endpoints supporting:

- Performance management
- Artist history
- Venue history
- Search
- User statistics
- Catalog management
- Authentication

### Database

Stage Passport uses a normalized relational schema containing ten core tables modeling:

- Users
- Performances
- Concerts
- Artists
- Venues
- Genres
- Sub-genres
- Tags
- Relationships
- Statistics

This enables efficient querying while supporting future feature expansion.

### Performance

Several backend optimizations were implemented including:

- Delta synchronization
- Memoized statistics
- Parallel refresh operations
- Batched database writes
- Normalized SQL access patterns

---

## Repository Structure

```
backend/
mobile/
```

---

## Running Locally

Stage Passport has two local pieces:

- `backend/`: Spring Boot API, Firebase auth verification, PostgreSQL persistence
- `mobile/`: React Native app run through Expo

Run commands from the repository root unless a step says otherwise.

### Prerequisites

- Java 21
- Docker Desktop
- Node.js and npm
- Expo CLI via `npx`
- Firebase service account JSON for authenticated API routes

Firestore is no longer used for application data. Firebase is still required for authentication.

### 1. Start PostgreSQL

The backend expects PostgreSQL at `localhost:5432` with the credentials defined in `backend/docker-compose.yml`.

```sh
cd backend
docker compose up -d postgres
```

Useful checks:

```sh
docker compose ps
docker compose logs postgres
```

To stop the database:

```sh
docker compose down
```

To stop the database and remove local data:

```sh
docker compose down -v
```

### 2. Configure Firebase Credentials

For local development, the backend reads Firebase Admin credentials from:

```text
backend/secrets/firebase-service-account.json
```

Create the `backend/secrets/` folder and place the service account JSON there.

For deployed environments, provide the service account JSON through the `FIREBASE_SERVICE_ACCOUNT_JSON` environment variable instead of a file. In AWS ECS, this should come from AWS Secrets Manager.

If this file is missing, the backend can still boot and `/api/health` will work, but Firebase-protected API routes will reject requests until credentials are configured.

### 3. Run the Backend

In a terminal:

```sh
cd backend
./gradlew bootRun
```

On startup, Flyway runs the database migrations automatically. The API runs at:

```text
http://localhost:8080
```

Health check:

```sh
curl http://localhost:8080/api/health
```

Expected response:

```text
Stage Passport API is running
```

Run backend tests:

```sh
cd backend
./gradlew test
```

Backend runtime environment variables:

```text
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/stagepassport
SPRING_DATASOURCE_USERNAME=stagepassport
SPRING_DATASOURCE_PASSWORD=stagepassport
FIREBASE_SERVICE_ACCOUNT_JSON=
FIREBASE_SERVICE_ACCOUNT_PATH=secrets/firebase-service-account.json
SERVER_PORT=8080
```

Local defaults are already configured for Docker Compose Postgres. In AWS, set the datasource variables from the RDS connection details and inject secrets from AWS Secrets Manager.

### 4. Run the Backend with Docker

Build the backend image:

```sh
cd backend
docker build -t stagepassport-backend .
```

Run it against local Docker Compose Postgres:

```sh
docker run --rm \
  -p 8080:8080 \
  -e SPRING_DATASOURCE_URL=jdbc:postgresql://host.docker.internal:5432/stagepassport \
  -e SPRING_DATASOURCE_USERNAME=stagepassport \
  -e SPRING_DATASOURCE_PASSWORD=stagepassport \
  -e FIREBASE_SERVICE_ACCOUNT_JSON="$FIREBASE_SERVICE_ACCOUNT_JSON" \
  stagepassport-backend
```

For ECS, store `SPRING_DATASOURCE_PASSWORD` and `FIREBASE_SERVICE_ACCOUNT_JSON` in AWS Secrets Manager and inject them into the task definition as container secrets.

### 5. Run the Frontend

In a second terminal:

```sh
cd mobile
npm install
EXPO_PUBLIC_API_URL=http://localhost:8080 npx expo start
```

Expo will show options for opening the app in a simulator, emulator, browser, or Expo Go.

The mobile API base URL is read from:

```text
EXPO_PUBLIC_API_URL
```

When running on a physical phone, use your computer's LAN IP address instead of `localhost`:

```sh
EXPO_PUBLIC_API_URL=http://YOUR_COMPUTER_LAN_IP:8080 npx expo start
```

When running on an iOS simulator, `http://localhost:8080` can usually reach the backend on your machine.

For production builds, set `EXPO_PUBLIC_API_URL` to the deployed backend URL through your build environment or EAS secrets.

### 6. Run a Controlled Backend Load Test

Use the reusable backend load-test script when you want to compare API behavior before and after performance changes. The script creates a Firebase ID token for a test user, then sends authenticated read traffic to `/api/performances` and `/api/catalog`.

Required values:

```text
API_URL=http://localhost:8080
FIREBASE_UID=Firebase UID for the test user
FIREBASE_API_KEY=Firebase web API key
FIREBASE_SERVICE_ACCOUNT_PATH=backend/secrets/firebase-service-account.json
```

Example against the deployed backend:

```sh
FIREBASE_API_KEY="your-firebase-web-api-key" \
API_URL="http://your-backend-alb-url" \
FIREBASE_UID="your-test-user-firebase-uid" \
FIREBASE_SERVICE_ACCOUNT_PATH="backend/secrets/firebase-service-account.json" \
LOAD_TEST_DURATION_SECONDS=300 \
LOAD_TEST_TARGET_RPS=5 \
LOAD_TEST_CONCURRENCY=8 \
LOAD_TEST_REQUEST_TIMEOUT_MS=10000 \
node backend/scripts/load-test-api.mjs
```

Useful knobs:

```text
LOAD_TEST_DURATION_SECONDS=300
LOAD_TEST_TARGET_RPS=5
LOAD_TEST_CONCURRENCY=8
LOAD_TEST_REQUEST_TIMEOUT_MS=10000
```

When testing the AWS deployment, compare the load-test JSON output with CloudWatch metrics for:

- ECS `CPUUtilization`
- ECS `MemoryUtilization`
- ALB `RequestCount`
- ALB `TargetResponseTime`
- ALB `HTTPCode_ELB_5XX_Count` and `HTTPCode_Target_5XX_Count`
- RDS `CPUUtilization`
- RDS `DatabaseConnections`
- RDS `ReadIOPS` and `WriteIOPS`
- RDS `FreeableMemory`

### Common Local Issues

**Backend fails with `Connection to localhost:5432 refused`**

PostgreSQL is not running. Start it with:

```sh
cd backend
docker compose up -d postgres
```

**Backend warns that `firebase-service-account.json` is missing**

Add the Firebase service account file at:

```text
backend/secrets/firebase-service-account.json
```

The app can boot without it, but authenticated API requests will not work.

**Expo shows `Failed to fetch catalog: 403` or `Failed to fetch performances: 403`**

The mobile app reached the backend, but the backend rejected the request because Firebase authentication was not verified. The most common local cause is a missing Firebase Admin service account file.

Fix:

```sh
mkdir -p backend/secrets
```

Then place your Firebase Admin SDK service account JSON at:

```text
backend/secrets/firebase-service-account.json
```

Restart the backend after adding the file:

```sh
cd backend
./gradlew bootRun
```

**Mobile app cannot reach the backend**

Check that:

- The backend is running on port `8080`
- Your phone and computer are on the same network
- `EXPO_PUBLIC_API_URL` matches your computer's LAN IP for physical-device testing
- macOS firewall is not blocking local network access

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
