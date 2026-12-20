const startedAt = Date.now();
const seenLabels = new Set<string>();

export function markStartup(label: string): void {
  if (!__DEV__ || seenLabels.has(label)) return;

  seenLabels.add(label);
  console.log(`[startup] ${label}: ${Date.now() - startedAt}ms`);
}
