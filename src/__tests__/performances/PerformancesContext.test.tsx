import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, waitFor } from '@testing-library/react-native';
import {
  PerformancesProvider,
  usePerformances,
} from '../../features/performances/context/PerformancesContext';

const mockUseAuth = jest.fn();

const mockPerformancesSubscribe = jest.fn();
const mockPerformancesInsert = jest.fn();
const mockPerformancesUpdate = jest.fn();
const mockPerformancesDelete = jest.fn();
const mockPerformancesUpdateGenresByArtist = jest.fn();
const mockPerformancesUpdateShowIds = jest.fn();
const mockPerformancesUpdateDateSortKeys = jest.fn();
const mockPerformancesGetAll = jest.fn();
const mockPerformancesGetById = jest.fn();

const mockVenueSubscribe = jest.fn();
const mockVenueInsert = jest.fn();
const mockVenueGetAll = jest.fn();
const mockVenueDelete = jest.fn();

const mockGenresSubscribe = jest.fn();
const mockSubGenresSubscribe = jest.fn();
const mockGenreInsert = jest.fn();
const mockSubGenreInsert = jest.fn();
const mockGenresGetAll = jest.fn();
const mockSubGenresGetAll = jest.fn();
const mockDeleteGenre = jest.fn();
const mockDeleteSubGenre = jest.fn();

const mockBillingsSubscribe = jest.fn();
const mockBillingInsert = jest.fn();
const mockBillingGetAll = jest.fn();
const mockBillingDelete = jest.fn();

const mockTagsSubscribe = jest.fn();
const mockTagInsert = jest.fn();
const mockTagGetAll = jest.fn();
const mockTagDelete = jest.fn();

const originalError = console.error;

beforeAll(() => {
  console.error = (...args: any[]) => {
    if (
      typeof args[0] === 'string' &&
      args[0].includes('not wrapped in act')
    ) {
      return;
    }

    originalError(...args);
  };
});

afterAll(() => {
  console.error = originalError;
});

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('../../features/auth/context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

jest.mock('../../features/performances/repository/performancesRepository', () => ({
  performancesRepository: {
    subscribe: (...args: any[]) => mockPerformancesSubscribe(...args),
    insert: (...args: any[]) => mockPerformancesInsert(...args),
    update: (...args: any[]) => mockPerformancesUpdate(...args),
    delete: (...args: any[]) => mockPerformancesDelete(...args),
    updateGenresByArtist: (...args: any[]) =>
      mockPerformancesUpdateGenresByArtist(...args),
    updateShowIds: (...args: any[]) => mockPerformancesUpdateShowIds(...args),
    updateDateSortKeys: (...args: any[]) =>
      mockPerformancesUpdateDateSortKeys(...args),
    getAll: (...args: any[]) => mockPerformancesGetAll(...args),
    getById: (...args: any[]) => mockPerformancesGetById(...args),
  },
}));

jest.mock('../../features/venues/repository/venueOptionsRepository', () => ({
  venueOptionsRepository: {
    subscribe: (...args: any[]) => mockVenueSubscribe(...args),
    insert: (...args: any[]) => mockVenueInsert(...args),
    getAll: (...args: any[]) => mockVenueGetAll(...args),
    deleteVenueOption: (...args: any[]) => mockVenueDelete(...args),
  },
}));

jest.mock('../../features/genres/repository/genresRepository', () => ({
  genresRepository: {
    subscribeGenres: (...args: any[]) => mockGenresSubscribe(...args),
    subscribeSubGenres: (...args: any[]) => mockSubGenresSubscribe(...args),
    insertGenre: (...args: any[]) => mockGenreInsert(...args),
    insertSubGenre: (...args: any[]) => mockSubGenreInsert(...args),
    getAllGenres: (...args: any[]) => mockGenresGetAll(...args),
    getAllSubGenres: (...args: any[]) => mockSubGenresGetAll(...args),
    deleteGenre: (...args: any[]) => mockDeleteGenre(...args),
    deleteSubGenre: (...args: any[]) => mockDeleteSubGenre(...args),
  },
}));

jest.mock('../../features/billings/repository/billingsRepository', () => ({
  billingsRepository: {
    subscribe: (...args: any[]) => mockBillingsSubscribe(...args),
    insert: (...args: any[]) => mockBillingInsert(...args),
    getAll: (...args: any[]) => mockBillingGetAll(...args),
    delete: (...args: any[]) => mockBillingDelete(...args),
  },
}));

jest.mock('../../features/tags/repository/tagsRepository', () => ({
  tagsRepository: {
    subscribe: (...args: any[]) => mockTagsSubscribe(...args),
    insert: (...args: any[]) => mockTagInsert(...args),
    getAll: (...args: any[]) => mockTagGetAll(...args),
    delete: (...args: any[]) => mockTagDelete(...args),
  },
}));

function makePerformance(overrides: Record<string, any> = {}) {
  return {
    id: 'p1',
    artist: 'Faye Webster',
    venue: 'Fox Theatre',
    city: 'Atlanta',
    date: '04-21-26',
    billing: '',
    tags: [],
    genre: 'Indie',
    subGenre: 'Indie Pop',
    showId: 'atlanta-show|04-21-26|fox-theatre|atlanta',
    showName: 'Atlanta Show',
    ...overrides,
  };
}

function setupEmptySubscriptions() {
  mockPerformancesSubscribe.mockImplementation(() => jest.fn());
  mockVenueSubscribe.mockImplementation(() => jest.fn());
  mockGenresSubscribe.mockImplementation(() => jest.fn());
  mockSubGenresSubscribe.mockImplementation(() => jest.fn());
  mockBillingsSubscribe.mockImplementation(() => jest.fn());
  mockTagsSubscribe.mockImplementation(() => jest.fn());
}

function TestConsumer({
  onReady,
}: {
  onReady: (value: ReturnType<typeof usePerformances>) => void;
}) {
  const value = usePerformances();

  React.useEffect(() => {
    onReady(value);
  }, [value, onReady]);

  return null;
}

async function renderProviderAndGetContext() {
  const onReady = jest.fn();

  render(
    <PerformancesProvider>
      <TestConsumer onReady={onReady} />
    </PerformancesProvider>
  );

  await waitFor(() => {
    expect(onReady).toHaveBeenCalled();
  });

  const calls = onReady.mock.calls;
  return calls[calls.length - 1][0] as ReturnType<typeof usePerformances>;
}

describe('PerformancesContext', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();

    mockUseAuth.mockReturnValue({
      user: {
        uid: 'user-1',
        email: 'test@example.com',
      },
    });

    mockPerformancesSubscribe.mockImplementation((_uid, onData) => {
      onData([makePerformance()]);
      return jest.fn();
    });

    mockVenueSubscribe.mockImplementation((_uid, onData) => {
      onData([]);
      return jest.fn();
    });

    mockGenresSubscribe.mockImplementation((_uid, onData) => {
      onData([]);
      return jest.fn();
    });

    mockSubGenresSubscribe.mockImplementation((_uid, onData) => {
      onData([]);
      return jest.fn();
    });

    mockBillingsSubscribe.mockImplementation((_uid, onData) => {
      onData([]);
      return jest.fn();
    });

    mockTagsSubscribe.mockImplementation((_uid, onData) => {
      onData([]);
      return jest.fn();
    });

    mockVenueInsert.mockResolvedValue({
      id: 'fox-theatre-atlanta',
      venueName: 'Fox Theatre',
      city: 'Atlanta',
      normalizedKey: 'fox-theatre-atlanta',
    });

    mockGenreInsert.mockResolvedValue({
      id: 'indie',
      name: 'Indie',
      normalizedName: 'indie',
    });

    mockSubGenreInsert.mockResolvedValue({
      id: 'indie-indie-pop',
      genreId: 'indie',
      name: 'Indie Pop',
      normalizedKey: 'indie-indie-pop',
    });

    mockBillingInsert.mockResolvedValue({
      id: 'headliner',
      name: 'Headliner',
      normalizedName: 'headliner',
    });

    mockTagInsert.mockResolvedValue({
      id: 'vip',
      name: 'VIP',
      normalizedName: 'vip',
    });

    mockPerformancesGetAll.mockResolvedValue([makePerformance()]);
    mockVenueGetAll.mockResolvedValue([]);
    mockGenresGetAll.mockResolvedValue([]);
    mockSubGenresGetAll.mockResolvedValue([]);
    mockBillingGetAll.mockResolvedValue([]);
    mockTagGetAll.mockResolvedValue([]);

    mockPerformancesInsert.mockResolvedValue('new-id');
    mockPerformancesUpdate.mockResolvedValue(undefined);
    mockPerformancesDelete.mockResolvedValue(undefined);
    mockPerformancesUpdateGenresByArtist.mockResolvedValue(undefined);
    mockPerformancesUpdateShowIds.mockResolvedValue(undefined);
    mockPerformancesUpdateDateSortKeys.mockResolvedValue(undefined);

    mockVenueDelete.mockResolvedValue(undefined);
    mockDeleteGenre.mockResolvedValue(undefined);
    mockDeleteSubGenre.mockResolvedValue(undefined);
    mockBillingDelete.mockResolvedValue(undefined);
    mockTagDelete.mockResolvedValue(undefined);
  });

  it('populates state from repository subscriptions', async () => {
    const contextValue = await renderProviderAndGetContext();

    expect(contextValue.performances).toHaveLength(1);
    expect(contextValue.performances[0].artist).toBe('Faye Webster');
    expect(contextValue.performances[0].tags).toEqual([]);
    expect(contextValue.isLoading).toBe(false);
  });

  it('adds a performance and writes related catalog entries', async () => {
    const contextValue = await renderProviderAndGetContext();

    await contextValue.addPerformance({
      artist: 'Faye Webster',
      venue: 'Fox Theatre',
      city: 'Atlanta',
      date: '04-21-26',
      billing: 'Headliner',
      tags: ['VIP'],
      genre: 'Indie',
      subGenre: 'Indie Pop',
      showName: 'Atlanta Show',
    });

    expect(mockPerformancesInsert).toHaveBeenCalledWith(
      'user-1',
      expect.objectContaining({
        artist: 'Faye Webster',
        showName: 'Atlanta Show',
        tags: ['VIP'],
      })
    );

    expect(mockVenueInsert).toHaveBeenCalledWith(
      'user-1',
      'Fox Theatre',
      'Atlanta'
    );
    expect(mockGenreInsert).toHaveBeenCalledWith('user-1', 'Indie');
    expect(mockSubGenreInsert).toHaveBeenCalledWith(
      'user-1',
      'indie',
      'Indie',
      'Indie Pop'
    );
    expect(mockBillingInsert).toHaveBeenCalledWith('user-1', 'Headliner');
    expect(mockTagInsert).toHaveBeenCalledWith('user-1', 'VIP');
  });

  it('updates a performance', async () => {
    const contextValue = await renderProviderAndGetContext();

    await contextValue.updatePerformance('p1', {
      artist: 'Faye Webster',
      venue: '',
      city: '',
      date: '04-21-26',
      billing: '',
      tags: [],
      genre: '',
      subGenre: '',
      showName: 'Updated Show',
    });

    expect(mockPerformancesUpdate).toHaveBeenCalledWith(
      'user-1',
      'p1',
      expect.objectContaining({
        showName: 'Updated Show',
        tags: [],
      })
    );
  });

  it('deletes a performance', async () => {
    const contextValue = await renderProviderAndGetContext();

    await contextValue.deletePerformance('p1');

    expect(mockPerformancesDelete).toHaveBeenCalledWith('user-1', 'p1');
  });

  it('syncs genre and sub-genre across matching artist performances', async () => {
    const contextValue = await renderProviderAndGetContext();

    await contextValue.syncGenresForArtist('Faye Webster', 'Indie', 'Indie Pop');

    expect(mockPerformancesUpdateGenresByArtist).toHaveBeenCalledWith(
      'user-1',
      'Faye Webster',
      'Indie',
      'Indie Pop'
    );
    expect(mockGenreInsert).toHaveBeenCalledWith('user-1', 'Indie');
    expect(mockSubGenreInsert).toHaveBeenCalledWith(
      'user-1',
      'indie',
      'Indie',
      'Indie Pop'
    );
  });

  it('throws on protected actions when unauthenticated', async () => {
    mockUseAuth.mockReturnValue({ user: null });
    setupEmptySubscriptions();

    const contextValue = await renderProviderAndGetContext();

    await expect(
      contextValue.addPerformance({
        artist: 'Faye Webster',
        venue: '',
        city: '',
        date: '04-21-26',
        billing: '',
        tags: [],
        genre: '',
        subGenre: '',
        showName: 'Atlanta Show',
      })
    ).rejects.toThrow('You must be logged in to add a performance.');
  });

  it('clears all collections when no user is available', async () => {
    mockUseAuth.mockReturnValue({ user: null });
    setupEmptySubscriptions();

    const contextValue = await renderProviderAndGetContext();

    expect(contextValue.performances).toEqual([]);
    expect(contextValue.venueOptions).toEqual([]);
    expect(contextValue.genreOptions).toEqual([]);
    expect(contextValue.subGenreOptions).toEqual([]);
    expect(contextValue.billingOptions).toEqual([]);
    expect(contextValue.tagOptions).toEqual([]);
  });

  it('refresh reloads all collections', async () => {
    const contextValue = await renderProviderAndGetContext();

    await contextValue.refresh();

    expect(mockPerformancesGetAll).toHaveBeenCalledWith('user-1');
    expect(mockVenueGetAll).toHaveBeenCalledWith('user-1');
    expect(mockGenresGetAll).toHaveBeenCalledWith('user-1');
    expect(mockSubGenresGetAll).toHaveBeenCalledWith('user-1');
    expect(mockBillingGetAll).toHaveBeenCalledWith('user-1');
    expect(mockTagGetAll).toHaveBeenCalledWith('user-1');
  });

  it('returns undefined for missing lookup values', async () => {
    const contextValue = await renderProviderAndGetContext();

    expect(contextValue.getPerformanceById('missing')).toBeUndefined();
    expect(contextValue.getGenreById('missing')).toBeUndefined();
  });

  it('returns true when a billing option is in use', async () => {
    mockPerformancesSubscribe.mockImplementation((_uid, onData) => {
      onData([makePerformance({ billing: 'headliner' })]);
      return jest.fn();
    });

    mockBillingsSubscribe.mockImplementation((_uid, onData) => {
      onData([
        {
          id: 'headliner',
          name: 'Headliner',
          normalizedName: 'headliner',
        },
      ]);
      return jest.fn();
    });

    const contextValue = await renderProviderAndGetContext();

    expect(contextValue.isBillingOptionInUse('headliner')).toBe(true);
  });

  it('adds and deletes a venue option', async () => {
    const contextValue = await renderProviderAndGetContext();

    await contextValue.addVenueOption('The Eastern', 'Atlanta');

    expect(mockVenueInsert).toHaveBeenCalledWith(
      'user-1',
      'The Eastern',
      'Atlanta'
    );

    await contextValue.deleteVenueOption('fox theatre::atlanta');

    expect(mockVenueDelete).toHaveBeenCalledWith(
      'user-1',
      'fox theatre::atlanta'
    );
  });

  it('adds and deletes a billing option', async () => {
    const contextValue = await renderProviderAndGetContext();

    await contextValue.addBillingOption('Festival');

    expect(mockBillingInsert).toHaveBeenCalledWith('user-1', 'Festival');

    await contextValue.deleteBillingOption('headliner');

    expect(mockBillingDelete).toHaveBeenCalledWith('user-1', 'headliner');
  });

  it('adds and deletes a tag option', async () => {
    const contextValue = await renderProviderAndGetContext();

    await contextValue.addTagOption('VIP');

    expect(mockTagInsert).toHaveBeenCalledWith('user-1', 'VIP');

    await contextValue.deleteTagOption('vip');

    expect(mockTagDelete).toHaveBeenCalledWith('user-1', 'vip');
  });

  it('adds and deletes genre and sub-genre options', async () => {
    const contextValue = await renderProviderAndGetContext();

    await contextValue.addGenreOption('Alternative');

    expect(mockGenreInsert).toHaveBeenCalledWith('user-1', 'Alternative');

    await contextValue.addSubGenreOption('indie', 'Indie', 'Dream Pop');

    expect(mockSubGenreInsert).toHaveBeenCalledWith(
      'user-1',
      'indie',
      'Indie',
      'Dream Pop'
    );

    await contextValue.deleteGenreOption('indie');

    expect(mockDeleteGenre).toHaveBeenCalledWith('user-1', 'indie');

    await contextValue.deleteSubGenreOption('indie::indie pop');

    expect(mockDeleteSubGenre).toHaveBeenCalledWith(
      'user-1',
      'indie::indie pop'
    );
  });

  it('throws on all protected catalog and update actions when unauthenticated', async () => {
    mockUseAuth.mockReturnValue({ user: null });
    setupEmptySubscriptions();

    const contextValue = await renderProviderAndGetContext();

    await expect(
      contextValue.updatePerformance('p1', {
        artist: 'Faye Webster',
        venue: '',
        city: '',
        date: '04-21-26',
        billing: '',
        tags: [],
        genre: '',
        subGenre: '',
        showName: 'Atlanta Show',
      })
    ).rejects.toThrow('You must be logged in to update a performance.');

    await expect(contextValue.deletePerformance('p1')).rejects.toThrow(
      'You must be logged in to delete a performance.'
    );

    await expect(
      contextValue.addVenueOption('Fox Theatre', 'Atlanta')
    ).rejects.toThrow('You must be logged in to add a venue.');

    await expect(
      contextValue.deleteVenueOption('fox theatre::atlanta')
    ).rejects.toThrow('You must be logged in to delete a venue.');

    await expect(contextValue.addGenreOption('Indie')).rejects.toThrow(
      'You must be logged in to add a genre.'
    );

    await expect(contextValue.deleteGenreOption('indie')).rejects.toThrow(
      'You must be logged in to delete a genre.'
    );

    await expect(
      contextValue.addSubGenreOption('indie', 'Indie', 'Indie Pop')
    ).rejects.toThrow('You must be logged in to add a sub-genre.');

    await expect(
      contextValue.deleteSubGenreOption('indie::indie pop')
    ).rejects.toThrow('You must be logged in to delete a sub-genre.');

    await expect(contextValue.addBillingOption('Headliner')).rejects.toThrow(
      'You must be logged in to add a billing.'
    );

    await expect(contextValue.deleteBillingOption('headliner')).rejects.toThrow(
      'You must be logged in to delete a billing.'
    );

    await expect(contextValue.addTagOption('VIP')).rejects.toThrow(
      'You must be logged in to add a tag.'
    );

    await expect(contextValue.deleteTagOption('vip')).rejects.toThrow(
      'You must be logged in to delete a tag.'
    );
  });

  it('does nothing when syncGenresForArtist is called with a blank artist name', async () => {
    mockPerformancesSubscribe.mockImplementation((_uid, onData) => {
      onData([]);
      return jest.fn();
    });
    const contextValue = await renderProviderAndGetContext();

    await contextValue.syncGenresForArtist('   ', 'Indie', 'Indie Pop');

    expect(mockPerformancesUpdateGenresByArtist).not.toHaveBeenCalled();
    expect(mockGenreInsert).not.toHaveBeenCalled();
    expect(mockSubGenreInsert).not.toHaveBeenCalled();
  });

  it('does nothing when syncGenresForArtist is called without a user', async () => {
    mockUseAuth.mockReturnValue({ user: null });
    setupEmptySubscriptions();

    const contextValue = await renderProviderAndGetContext();

    await contextValue.syncGenresForArtist('Faye Webster', 'Indie', 'Indie Pop');

    expect(mockPerformancesUpdateGenresByArtist).not.toHaveBeenCalled();
    expect(mockGenreInsert).not.toHaveBeenCalled();
    expect(mockSubGenreInsert).not.toHaveBeenCalled();
  });

  it('returns true for venue, genre, sub-genre, and tag options that are in use', async () => {
    mockPerformancesSubscribe.mockImplementation((_uid, onData) => {
      onData([
        makePerformance({
          venue: 'Fox Theatre',
          city: 'Atlanta',
          genre: 'Indie',
          subGenre: 'Indie Pop',
          tags: ['VIP'],
        }),
      ]);
      return jest.fn();
    });

    mockVenueSubscribe.mockImplementation((_uid, onData) => {
      onData([
        {
          id: 'fox-theatre-atlanta',
          venueName: 'Fox Theatre',
          city: 'Atlanta',
          normalizedKey: 'fox-theatre-atlanta',
        },
      ]);
      return jest.fn();
    });

    mockGenresSubscribe.mockImplementation((_uid, onData) => {
      onData([
        {
          id: 'indie',
          name: 'Indie',
          normalizedName: 'indie',
        },
      ]);
      return jest.fn();
    });

    mockSubGenresSubscribe.mockImplementation((_uid, onData) => {
      onData([
        {
          id: 'indie-indie-pop',
          genreId: 'indie',
          name: 'Indie Pop',
          normalizedKey: 'indie-indie-pop',
        },
      ]);
      return jest.fn();
    });

    mockTagsSubscribe.mockImplementation((_uid, onData) => {
      onData([
        {
          id: 'vip',
          name: 'VIP',
          normalizedName: 'vip',
        },
      ]);
      return jest.fn();
    });

    const contextValue = await renderProviderAndGetContext();

    expect(contextValue.isVenueOptionInUse('fox-theatre-atlanta')).toBe(true);
    expect(contextValue.isGenreOptionInUse('indie')).toBe(true);
    expect(contextValue.isSubGenreOptionInUse('indie-indie-pop')).toBe(true);
    expect(contextValue.isTagOptionInUse('vip')).toBe(true);
  });

  it('throws when usePerformances is used outside the provider', () => {
    function BadConsumer() {
      usePerformances();
      return null;
    }

    expect(() => render(<BadConsumer />)).toThrow(
      'usePerformances must be used within a PerformancesProvider'
    );
  });

  describe('device cache', () => {
    const cachedPerformance = makePerformance({ id: 'cached' });

    const payload = {
      artist: 'Faye Webster',
      venue: '',
      city: '',
      date: '04-21-26',
      billing: '',
      tags: [],
      genre: '',
      subGenre: '',
      showName: 'Atlanta Show',
    };

    let latest: ReturnType<typeof usePerformances>;
    let renderedIds: string[][] = [];

    function cacheKey(userId: string) {
      return `stagepassport.cache.v1.${userId}.performances`;
    }

    async function seedCache(userId: string, items: unknown[]) {
      await AsyncStorage.setItem(cacheKey(userId), JSON.stringify(items));
    }

    function tree() {
      return (
        <PerformancesProvider>
          <TestConsumer
            onReady={(value) => {
              latest = value;
              renderedIds.push(value.performances.map((item) => item.id));
            }}
          />
        </PerformancesProvider>
      );
    }

    async function renderProvider() {
      const view = render(tree());
      await act(async () => {});
      return view;
    }

    function emitPerformances(items: unknown[], fromCache: boolean) {
      const onData = mockPerformancesSubscribe.mock.lastCall![1];
      return act(async () => onData(items, fromCache));
    }

    const catalogSubscribes = [
      mockVenueSubscribe,
      mockGenresSubscribe,
      mockSubGenresSubscribe,
      mockBillingsSubscribe,
      mockTagsSubscribe,
    ];

    function emitCatalog(subscribes = catalogSubscribes, fromCache = false) {
      return act(async () =>
        subscribes.forEach((subscribe) => subscribe.mock.lastCall![1]([], fromCache))
      );
    }

    function shownIds() {
      return latest.performances.map((item) => item.id);
    }

    beforeEach(() => {
      setupEmptySubscriptions();
    });

    it('shows cached data before any snapshot arrives', async () => {
      await seedCache('user-1', [cachedPerformance]);
      await renderProvider();

      expect(shownIds()).toEqual(['cached']);
      expect(latest.isLoading).toBe(false);
    });

    it('keeps loading when there is no cache', async () => {
      await renderProvider();

      expect(latest.performances).toEqual([]);
      expect(latest.isLoading).toBe(true);
    });

    it.each([
      ['empty', []],
      ['partial', [makePerformance({ id: 'pending' })]],
    ])('ignores offline snapshots over cached data (%s)', async (_name, items) => {
      await seedCache('user-1', [cachedPerformance]);
      await renderProvider();
      await emitPerformances(items, true);

      expect(shownIds()).toEqual(['cached']);
    });

    it('stops loading on an offline snapshot when there is no cache', async () => {
      await renderProvider();
      await emitPerformances([], true);

      expect(latest.isLoading).toBe(false);
      expect(await AsyncStorage.getItem(cacheKey('user-1'))).toBeNull();
    });

    it('replaces cached data when the server confirms an empty list', async () => {
      await seedCache('user-1', [cachedPerformance]);
      await renderProvider();
      await emitPerformances([], false);

      expect(latest.performances).toEqual([]);
      expect(await AsyncStorage.getItem(cacheKey('user-1'))).toBe('[]');
    });

    it('rewrites the cache on every live snapshot', async () => {
      await renderProvider();
      await emitPerformances([makePerformance({ id: 'a' })], false);
      await emitPerformances([makePerformance({ id: 'b' })], false);

      const saved = JSON.parse((await AsyncStorage.getItem(cacheKey('user-1')))!);

      expect(saved).toEqual([makePerformance({ id: 'b' })]);
    });

    it('shows offline changes made after the first sync', async () => {
      await seedCache('user-1', [cachedPerformance]);
      await renderProvider();
      await emitPerformances([cachedPerformance], false);
      await emitPerformances([], true);

      expect(latest.performances).toEqual([]);
    });

    it('keeps cached data on screen after a listener error', async () => {
      await seedCache('user-1', [cachedPerformance]);
      await renderProvider();

      const onError = mockPerformancesSubscribe.mock.lastCall![2];
      await act(async () => onError(new Error('unavailable')));

      expect(shownIds()).toEqual(['cached']);
      expect(latest.isLoading).toBe(false);
    });

    it('rejects writes until the first live snapshot', async () => {
      const message = 'Still syncing, try again in a moment.';

      await seedCache('user-1', [cachedPerformance]);
      await renderProvider();
      await emitPerformances([], true);

      await expect(latest.addPerformance(payload)).rejects.toThrow(message);
      await expect(latest.deletePerformance('cached')).rejects.toThrow(message);
      await expect(latest.addTagOption('VIP')).rejects.toThrow(message);
      expect(mockPerformancesInsert).not.toHaveBeenCalled();
      expect(mockPerformancesDelete).not.toHaveBeenCalled();
      expect(mockTagInsert).not.toHaveBeenCalled();

      await emitPerformances([cachedPerformance], false);
      await latest.addPerformance(payload);

      expect(mockPerformancesInsert).toHaveBeenCalledTimes(1);
    });

    it('never shows one user the cache of another, even if it loads late', async () => {
      let finishLateRead!: (raw: string) => void;

      jest.mocked(AsyncStorage.getItem).mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finishLateRead = resolve;
          })
      );

      const view = await renderProvider();

      mockUseAuth.mockReturnValue({ user: { uid: 'user-2' } });
      view.rerender(tree());
      await act(async () => finishLateRead(JSON.stringify([cachedPerformance])));

      expect(latest.performances).toEqual([]);
      expect(latest.isLoading).toBe(true);
    });

    it('loads cached data before the login is confirmed, without subscribing', async () => {
      await seedCache('user-1', [cachedPerformance]);
      mockUseAuth.mockReturnValue({ user: null, cachedUid: 'user-1' });
      await renderProvider();

      expect(shownIds()).toEqual(['cached']);
      expect(mockPerformancesSubscribe).not.toHaveBeenCalled();
      await expect(latest.deletePerformance('cached')).rejects.toThrow(
        'Still syncing, try again in a moment.'
      );
    });

    it('keeps cached data on screen when the login is confirmed', async () => {
      await seedCache('user-1', [cachedPerformance]);
      mockUseAuth.mockReturnValue({ user: null, cachedUid: 'user-1' });
      const view = await renderProvider();
      renderedIds = [];

      mockUseAuth.mockReturnValue({ user: { uid: 'user-1' }, cachedUid: null });
      view.rerender(tree());
      await act(async () => {});

      expect(renderedIds.length).toBeGreaterThan(0);
      expect(renderedIds.every((ids) => ids.join() === 'cached')).toBe(true);
      expect(mockPerformancesSubscribe).toHaveBeenCalledTimes(1);

      await emitPerformances([makePerformance({ id: 'live' })], false);

      expect(shownIds()).toEqual(['live']);
    });

    it('drops cached data when a different user is confirmed', async () => {
      await seedCache('user-1', [cachedPerformance]);
      mockUseAuth.mockReturnValue({ user: null, cachedUid: 'user-1' });
      const view = await renderProvider();

      mockUseAuth.mockReturnValue({ user: { uid: 'user-2' }, cachedUid: null });
      view.rerender(tree());
      await act(async () => {});

      expect(latest.performances).toEqual([]);
      expect(mockPerformancesSubscribe.mock.lastCall![0]).toBe('user-2');
    });

    it('drops the previous user and relocks writes when the user changes', async () => {
      const view = await renderProvider();
      await emitPerformances([makePerformance()], false);

      mockUseAuth.mockReturnValue({ user: { uid: 'user-2' } });
      view.rerender(tree());
      await act(async () => {});

      expect(latest.performances).toEqual([]);
      await expect(latest.deletePerformance('p1')).rejects.toThrow(
        'Still syncing, try again in a moment.'
      );
    });

    describe('show id fixes', () => {
      const oldPerformance = makePerformance({ showId: 'atlanta-show-04-21-26' });

      it('waits for the sync, then saves only the wrong show ids', async () => {
        await seedCache('user-1', [oldPerformance]);
        await renderProvider();

        await emitPerformances(
          [oldPerformance, makePerformance({ id: 'correct' })],
          false
        );

        expect(mockPerformancesUpdateShowIds).not.toHaveBeenCalled();

        await emitCatalog();

        expect(mockPerformancesUpdateShowIds.mock.calls).toEqual([
          ['user-1', [{ id: 'p1', showId: makePerformance().showId }]],
        ]);
      });

      it('writes nothing once the show ids are correct', async () => {
        await renderProvider();
        await emitPerformances([oldPerformance], false);
        await emitCatalog();
        await emitPerformances([makePerformance()], false);

        expect(mockPerformancesUpdateShowIds).toHaveBeenCalledTimes(1);
      });

      it('does not retry in a loop after a failure', async () => {
        mockPerformancesUpdateShowIds.mockRejectedValue(new Error('denied'));
        await renderProvider();
        await emitPerformances([oldPerformance], false);
        await emitCatalog();
        await emitPerformances([{ ...oldPerformance }], false);

        expect(mockPerformancesUpdateShowIds).toHaveBeenCalledTimes(1);
        expect(shownIds()).toEqual(['p1']);
      });

      it("never writes one user's fixes to another", async () => {
        const view = await renderProvider();
        await emitPerformances([oldPerformance], false);
        await emitCatalog();
        mockPerformancesUpdateShowIds.mockClear();

        mockUseAuth.mockReturnValue({ user: { uid: 'user-2' } });
        view.rerender(tree());
        await act(async () => {});

        expect(mockPerformancesUpdateShowIds).not.toHaveBeenCalled();
      });
    });

    describe('date sort key fixes', () => {
      const correct = makePerformance({
        date: '04-17-98',
        dateSortKey: '1998-04-17',
        showId: 'atlanta-show|04-17-98|fox-theatre|atlanta',
      });
      const wrong = { ...correct, dateSortKey: '2098-04-17' };
      const fix = [{ id: 'p1', dateSortKey: '1998-04-17' }];

      it('waits for the sync, then saves only the wrong keys', async () => {
        await seedCache('user-1', [wrong]);
        await renderProvider();
        await emitPerformances([wrong, { ...correct, id: 'correct' }], false);

        expect(mockPerformancesUpdateDateSortKeys).not.toHaveBeenCalled();

        await emitCatalog();

        expect(mockPerformancesUpdateDateSortKeys.mock.calls).toEqual([['user-1', fix]]);
      });

      it('writes nothing once the keys are correct', async () => {
        await renderProvider();
        await emitPerformances([wrong], false);
        await emitCatalog();
        await emitPerformances([correct], false);

        expect(mockPerformancesUpdateDateSortKeys).toHaveBeenCalledTimes(1);
      });

      it('does not retry in a loop after a failure', async () => {
        mockPerformancesUpdateDateSortKeys.mockRejectedValue(new Error('denied'));
        await renderProvider();
        await emitPerformances([wrong], false);
        await emitCatalog();
        await emitPerformances([{ ...wrong }], false);

        expect(mockPerformancesUpdateDateSortKeys).toHaveBeenCalledTimes(1);
        expect(shownIds()).toEqual(['p1']);
      });

      it("never writes one user's fixes to another", async () => {
        const view = await renderProvider();
        await emitPerformances([wrong], false);
        await emitCatalog();
        mockPerformancesUpdateDateSortKeys.mockClear();

        mockUseAuth.mockReturnValue({ user: { uid: 'user-2' } });
        view.rerender(tree());
        await act(async () => {});

        expect(mockPerformancesUpdateDateSortKeys).not.toHaveBeenCalled();
      });
    });

    describe('catalog repair', () => {
      const budokan = { venue: '日本武道館', city: '東京', genre: '', subGenre: '' };
      const performance = makePerformance({
        ...budokan,
        showId: 'atlanta-show|04-21-26|日本武道館|東京',
      });

      it('waits for every collection, then repairs once', async () => {
        await renderProvider();
        await emitPerformances([performance], false);
        await emitCatalog(catalogSubscribes, true);
        await emitCatalog(catalogSubscribes.slice(1));

        expect(mockVenueInsert).not.toHaveBeenCalled();

        await emitCatalog([mockVenueSubscribe]);

        expect(mockVenueInsert.mock.calls).toEqual([['user-1', '日本武道館', '東京']]);

        await emitCatalog();
        await emitPerformances([performance], false);

        expect(mockVenueInsert).toHaveBeenCalledTimes(1);
      });

      it('does not retry in a loop after a failure', async () => {
        const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
        mockVenueInsert.mockRejectedValue(new Error('denied'));
        await renderProvider();
        await emitPerformances([performance], false);
        await emitCatalog();
        await emitCatalog();

        expect(mockVenueInsert).toHaveBeenCalledTimes(1);
        expect(shownIds()).toEqual(['p1']);
        warnSpy.mockRestore();
      });

      it("never writes one user's catalog to another, and still repairs the next user", async () => {
        const view = await renderProvider();
        await emitPerformances([performance], false);
        await emitCatalog(catalogSubscribes.slice(1));
        await emitCatalog([mockVenueSubscribe]);
        mockVenueInsert.mockClear();

        mockUseAuth.mockReturnValue({ user: { uid: 'user-2' } });
        view.rerender(tree());
        await act(async () => {});

        expect(mockVenueInsert).not.toHaveBeenCalled();

        await emitPerformances([performance], false);
        await emitCatalog();

        expect(mockVenueInsert.mock.calls).toEqual([['user-2', '日本武道館', '東京']]);
      });
    });
  });
});