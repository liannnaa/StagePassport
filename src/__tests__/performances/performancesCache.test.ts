import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  clearCachedItems,
  hasCachedPerformances,
  loadCachedItems,
  saveCachedItems,
} from '../../features/performances/services/performancesCache';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

const PERFORMANCES_KEY = 'stagepassport.cache.v1.user-1.performances';

describe('performancesCache', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('loads what was saved', async () => {
    await saveCachedItems('user-1', 'tags', [{ id: 'vip' }]);

    expect(await loadCachedItems('user-1', 'tags')).toEqual([{ id: 'vip' }]);
  });

  it('keeps users and collections apart', async () => {
    await saveCachedItems('user-1', 'tags', [{ id: 'vip' }]);

    expect(await loadCachedItems('user-2', 'tags')).toBeNull();
    expect(await loadCachedItems('user-1', 'venues')).toBeNull();
  });

  it.each(['not json', '{"id":"p1"}', 'null'])(
    'treats a corrupt entry (%s) as no cache',
    async (raw) => {
      await AsyncStorage.setItem(PERFORMANCES_KEY, raw);

      expect(await loadCachedItems('user-1', 'performances')).toBeNull();
      expect(await hasCachedPerformances('user-1')).toBe(false);
    }
  );

  it('counts a saved empty list as a cache', async () => {
    await saveCachedItems('user-1', 'performances', []);

    expect(await hasCachedPerformances('user-1')).toBe(true);
    expect(await hasCachedPerformances('user-2')).toBe(false);
  });

  it('clears every user but leaves other storage keys alone', async () => {
    await saveCachedItems('user-1', 'performances', []);
    await saveCachedItems('user-2', 'tags', []);
    await AsyncStorage.setItem('firebase:authUser', 'session');

    await clearCachedItems();

    expect(await AsyncStorage.getAllKeys()).toEqual(['firebase:authUser']);
  });

  it('does not throw when storage fails', async () => {
    const error = new Error('storage unavailable');
    jest.mocked(AsyncStorage.getItem).mockRejectedValueOnce(error);
    jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(error);
    jest.mocked(AsyncStorage.getAllKeys).mockRejectedValueOnce(error);

    await expect(loadCachedItems('user-1', 'tags')).resolves.toBeNull();
    await expect(saveCachedItems('user-1', 'tags', [])).resolves.toBeUndefined();
    await expect(clearCachedItems()).resolves.toBeUndefined();
  });
});
