import crypto from 'node:crypto';
import fs from 'node:fs';

const apiUrl = requiredEnv('API_URL').replace(/\/$/, '');
const firebaseUid = requiredEnv('FIREBASE_UID');
const firebaseApiKey = requiredEnv('FIREBASE_API_KEY');
const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH ?? 'secrets/firebase-service-account.json';
const durationSeconds = intEnv('LOAD_TEST_DURATION_SECONDS', 180);
const targetRps = intEnv('LOAD_TEST_TARGET_RPS', 5);
const concurrency = intEnv('LOAD_TEST_CONCURRENCY', 8);
const requestTimeoutMs = intEnv('LOAD_TEST_REQUEST_TIMEOUT_MS', 10000);

const endpointMix = [
  { path: '/api/performances', weight: 7 },
  { path: '/api/catalog', weight: 3 },
];

const token = await getFirebaseIdToken();
const startedAt = new Date();
const stopAt = startedAt.getTime() + durationSeconds * 1000;
const intervalMs = 1000 / targetRps;
const results = [];
let launched = 0;
let active = 0;
let nextLaunchAt = Date.now();

while (Date.now() < stopAt || active > 0) {
  if (Date.now() >= nextLaunchAt && active >= concurrency) {
    nextLaunchAt = Date.now() + intervalMs;
  }

  while (Date.now() >= nextLaunchAt && Date.now() < stopAt && active < concurrency) {
    active += 1;
    launched += 1;
    runRequest(token)
      .then((result) => results.push(result))
      .catch((error) => results.push({
        path: 'unknown',
        status: 'error',
        milliseconds: 0,
        bytes: 0,
        error: error.message,
      }))
      .finally(() => {
        active -= 1;
      });

    nextLaunchAt += intervalMs;
  }

  await sleep(10);
}

const endedAt = new Date();
console.log(JSON.stringify(summarize({
  startedAt,
  endedAt,
  durationSeconds,
  targetRps,
  concurrency,
  requestTimeoutMs,
  launched,
  results,
}), null, 2));

async function runRequest(idToken) {
  const endpoint = chooseEndpoint();
  const start = performance.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), requestTimeoutMs);

  try {
    const response = await fetch(`${apiUrl}${endpoint.path}`, {
      headers: {
        Authorization: `Bearer ${idToken}`,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    const body = await response.arrayBuffer();

    return {
      path: endpoint.path,
      status: response.status,
      milliseconds: performance.now() - start,
      bytes: body.byteLength,
    };
  } catch (error) {
    return {
      path: endpoint.path,
      status: 'error',
      milliseconds: performance.now() - start,
      bytes: 0,
      error: error.name === 'AbortError' ? `Timed out after ${requestTimeoutMs} ms` : error.message,
    };
  } finally {
    clearTimeout(timeout);
  }
}

function chooseEndpoint() {
  const total = endpointMix.reduce((sum, endpoint) => sum + endpoint.weight, 0);
  let pick = Math.random() * total;

  for (const endpoint of endpointMix) {
    pick -= endpoint.weight;

    if (pick <= 0) {
      return endpoint;
    }
  }

  return endpointMix[0];
}

async function getFirebaseIdToken() {
  const customToken = createCustomToken();
  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${firebaseApiKey}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        token: customToken,
        returnSecureToken: true,
      }),
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to exchange Firebase custom token: ${response.status}`);
  }

  const body = await response.json();

  if (!body.idToken) {
    throw new Error('Firebase custom token exchange did not return an ID token.');
  }

  return body.idToken;
}

function createCustomToken() {
  const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({
    alg: 'RS256',
    typ: 'JWT',
  }));
  const payload = base64Url(JSON.stringify({
    iss: serviceAccount.client_email,
    sub: serviceAccount.client_email,
    aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',
    iat: now,
    exp: now + 3600,
    uid: firebaseUid,
  }));
  const unsignedToken = `${header}.${payload}`;
  const signature = crypto
    .createSign('RSA-SHA256')
    .update(unsignedToken)
    .sign(serviceAccount.private_key, 'base64url');

  return `${unsignedToken}.${signature}`;
}

function summarize({ startedAt, endedAt, durationSeconds, targetRps, concurrency, requestTimeoutMs, launched, results }) {
  const httpResults = results.filter((result) => Number.isInteger(result.status));
  const statusCounts = countBy(results, (result) => String(result.status));
  const endpointSummaries = {};

  for (const path of new Set(results.map((result) => result.path))) {
    const endpointResults = results.filter((result) => result.path === path);
    const latencies = endpointResults
      .filter((result) => Number.isInteger(result.status))
      .map((result) => result.milliseconds)
      .filter((value) => Number.isFinite(value) && value > 0);

    endpointSummaries[path] = {
      requests: endpointResults.length,
      statusCounts: countBy(endpointResults, (result) => String(result.status)),
      latencyMs: summarizeLatencies(latencies),
      bytes: endpointResults.reduce((sum, result) => sum + result.bytes, 0),
    };
  }

  return {
    startedAt: startedAt.toISOString(),
    endedAt: endedAt.toISOString(),
    durationSeconds,
    targetRps,
    concurrency,
    requestTimeoutMs,
    launched,
    completed: results.length,
    achievedRps: round(results.length / ((endedAt.getTime() - startedAt.getTime()) / 1000), 2),
    statusCounts,
    latencyMs: summarizeLatencies(httpResults.map((result) => result.milliseconds)),
    endpoints: endpointSummaries,
  };
}

function summarizeLatencies(values) {
  if (values.length === 0) {
    return {
      min: 0,
      p50: 0,
      p95: 0,
      max: 0,
      avg: 0,
    };
  }

  const sorted = [...values].sort((a, b) => a - b);
  const sum = sorted.reduce((total, value) => total + value, 0);

  return {
    min: round(sorted[0], 2),
    p50: round(percentile(sorted, 0.50), 2),
    p95: round(percentile(sorted, 0.95), 2),
    max: round(sorted.at(-1), 2),
    avg: round(sum / sorted.length, 2),
  };
}

function percentile(sortedValues, percentileValue) {
  const index = Math.ceil(sortedValues.length * percentileValue) - 1;
  return sortedValues[Math.max(0, Math.min(index, sortedValues.length - 1))];
}

function countBy(values, mapper) {
  return values.reduce((counts, value) => {
    const key = mapper(value);
    counts[key] = (counts[key] ?? 0) + 1;
    return counts;
  }, {});
}

function base64Url(value) {
  return Buffer.from(value).toString('base64url');
}

function intEnv(name, defaultValue) {
  const rawValue = process.env[name];

  if (!rawValue) {
    return defaultValue;
  }

  const parsed = Number.parseInt(rawValue, 10);

  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`${name} must be a positive integer.`);
  }

  return parsed;
}

function requiredEnv(name) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is required.`);
  }

  return value;
}

function round(value, decimals) {
  return Number(value.toFixed(decimals));
}

function sleep(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
