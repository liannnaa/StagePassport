import AsyncStorage from '@react-native-async-storage/async-storage';

const CACHE_PREFIX = 'stagepassport.cache.';
const CACHE_VERSION = 'v1';

export type CachedCollection =
  | 'performances'
  | 'venues'
  | 'genres'
  | 'subGenres'
  | 'billings'
  | 'tags';

function cacheKey(userId: string, collection: CachedCollection): string {
  return `${CACHE_PREFIX}${CACHE_VERSION}.${userId}.${collection}`;
}

export async function loadCachedItems<T>(
  userId: string,
  collection: CachedCollection
): Promise<T[] | null> {
  try {
    const raw = await AsyncStorage.getItem(cacheKey(userId, collection));
    const items = raw ? JSON.parse(raw) : null;

    return Array.isArray(items) ? items : null;
  } catch {
    return null;
  }
}

export async function saveCachedItems<T>(
  userId: string,
  collection: CachedCollection,
  items: T[]
): Promise<void> {
  try {
    await AsyncStorage.setItem(
      cacheKey(userId, collection),
      JSON.stringify(items)
    );
  } catch {
    // The cache is optional, so a storage error must not break live data.
  }
}

export async function hasCachedPerformances(userId: string): Promise<boolean> {
  return (await loadCachedItems(userId, 'performances')) !== null;
}

export async function clearCachedItems(): Promise<void> {
  try {
    const keys = await AsyncStorage.getAllKeys();

    await AsyncStorage.multiRemove(
      keys.filter((key) => key.startsWith(CACHE_PREFIX))
    );
  } catch {
    // Logging out must still work when storage fails.
  }
}
