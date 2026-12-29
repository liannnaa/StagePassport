import { useCallback, useEffect, useRef, useState } from 'react';

import { Performance } from '../types/performance';
import { performancesRepository } from '../repository/performancesRepository';

import { VenueOption } from '../../venues/types/venue';
import { venueOptionsRepository } from '../../venues/repository/venueOptionsRepository';

import { GenreOption, SubGenreOption } from '../../genres/types/genre';
import { genresRepository } from '../../genres/repository/genresRepository';

import { BillingOption } from '../../billings/types/billing';
import { billingsRepository } from '../../billings/repository/billingsRepository';

import { TagOption } from '../../tags/types/tag';
import { tagsRepository } from '../../tags/repository/tagsRepository';

import {
  CachedCollection,
  loadCachedItems,
  saveCachedItems,
} from '../services/performancesCache';

import { repairCatalog } from '../services/catalogRepairService';

import { findDateSortKeyFixes } from '../utils/dates';
import { findShowIdFixes } from '../utils/showId';

import { markStartup } from '../../../utils/startupTiming';

type AuthUser = {
  uid: string;
} | null | undefined;

type Subscribe<T> = (
  userId: string,
  onData: (items: T[], fromCache: boolean) => void,
  onError?: (error: Error) => void
) => () => void;

type SyncHandlers<T> = {
  onItems: (items: T[]) => void;
  onLive?: () => void;
  onError?: () => void;
};

type CollectionSync = {
  start: () => void;
  stop: () => void;
};

function createCollectionSync<T>(
  userId: string,
  collection: CachedCollection,
  subscribe: Subscribe<T>,
  { onItems, onLive, onError }: SyncHandlers<T>
): CollectionSync {
  let isActive = true;
  let isLive = false;
  let isShowingCache = false;
  let unsubscribe: (() => void) | undefined;

  loadCachedItems<T>(userId, collection).then((items) => {
    if (!isActive || isLive || !items) return;

    isShowingCache = true;
    onItems(items);
  });

  return {
    start: () => {
      unsubscribe = subscribe(
        userId,
        (items, fromCache) => {
          // Before the first server sync, Firestore's own cache can be empty or partial.
          if (fromCache && isShowingCache && !isLive) return;

          onItems(items);

          if (fromCache) return;

          isLive = true;
          onLive?.();
          saveCachedItems(userId, collection, items);
        },
        onError
      );
    },
    stop: () => {
      isActive = false;
      unsubscribe?.();
    },
  };
}

export function usePerformancesData(
  user: AuthUser,
  cachedUid?: string | null
) {
  const userId = user?.uid ?? cachedUid;
  const isConfirmed = Boolean(user);
  const syncsRef = useRef<CollectionSync[]>([]);
  const showIdFixFailedRef = useRef(false);
  const dateSortKeyFixFailedRef = useRef(false);
  const catalogRepairStartedRef = useRef(false);

  const [performances, setPerformances] = useState<Performance[]>([]);
  const [venueOptions, setVenueOptions] = useState<VenueOption[]>([]);
  const [genreOptions, setGenreOptions] = useState<GenreOption[]>([]);
  const [subGenreOptions, setSubGenreOptions] = useState<SubGenreOption[]>([]);
  const [billingOptions, setBillingOptions] = useState<BillingOption[]>([]);
  const [tagOptions, setTagOptions] = useState<TagOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSynced, setIsSynced] = useState(false);
  // Holds the user ID once all of that user's collections have synced.
  const [fullySyncedUserId, setFullySyncedUserId] = useState<string | null>(null);

  const clearData = useCallback(() => {
    setPerformances([]);
    setVenueOptions([]);
    setGenreOptions([]);
    setSubGenreOptions([]);
    setBillingOptions([]);
    setTagOptions([]);
    setIsLoading(false);
    setIsSynced(false);
    setFullySyncedUserId(null);
  }, []);

  const refreshPerformances = useCallback(async () => {
    if (!user) {
      setPerformances([]);
      return;
    }

    const items = await performancesRepository.getAll(user.uid);
    setPerformances(items);
  }, [user]);

  const refreshVenueOptions = useCallback(async () => {
    if (!user) {
      setVenueOptions([]);
      return;
    }

    const items = await venueOptionsRepository.getAll(user.uid);
    setVenueOptions(items);
  }, [user]);

  const refreshGenres = useCallback(async () => {
    if (!user) {
      setGenreOptions([]);
      return;
    }

    const items = await genresRepository.getAllGenres(user.uid);
    setGenreOptions(items);
  }, [user]);

  const refreshSubGenres = useCallback(async () => {
    if (!user) {
      setSubGenreOptions([]);
      return;
    }

    const items = await genresRepository.getAllSubGenres(user.uid);
    setSubGenreOptions(items);
  }, [user]);

  const refreshBillings = useCallback(async () => {
    if (!user) {
      setBillingOptions([]);
      return;
    }

    const items = await billingsRepository.getAll(user.uid);
    setBillingOptions(items);
  }, [user]);

  const refreshTags = useCallback(async () => {
    if (!user) {
      setTagOptions([]);
      return;
    }

    const items = await tagsRepository.getAll(user.uid);
    setTagOptions(items);
  }, [user]);

  const refresh = useCallback(async () => {
    await Promise.all([
      refreshPerformances(),
      refreshVenueOptions(),
      refreshGenres(),
      refreshSubGenres(),
      refreshBillings(),
      refreshTags(),
    ]);
  }, [
    refreshPerformances,
    refreshVenueOptions,
    refreshGenres,
    refreshSubGenres,
    refreshBillings,
    refreshTags,
  ]);

  useEffect(() => {
    clearData();
    showIdFixFailedRef.current = false;
    dateSortKeyFixFailedRef.current = false;
    catalogRepairStartedRef.current = false;

    if (!userId) return;

    setIsLoading(true);

    const liveCollections = new Set<CachedCollection>();
    const markLive = (collection: CachedCollection) => {
      liveCollections.add(collection);
      if (liveCollections.size === syncs.length) setFullySyncedUserId(userId);
    };

    const syncs = [
      createCollectionSync(userId, 'performances', performancesRepository.subscribe, {
        onItems: (items) => {
          setPerformances(items);
          setIsLoading(false);
        },
        onLive: () => {
          markStartup('live performances');
          setIsSynced(true);
          markLive('performances');
        },
        onError: () => setIsLoading(false),
      }),
      createCollectionSync(userId, 'venues', venueOptionsRepository.subscribe, {
        onItems: setVenueOptions,
        onLive: () => markLive('venues'),
      }),
      createCollectionSync(userId, 'genres', genresRepository.subscribeGenres, {
        onItems: setGenreOptions,
        onLive: () => markLive('genres'),
      }),
      createCollectionSync(userId, 'subGenres', genresRepository.subscribeSubGenres, {
        onItems: setSubGenreOptions,
        onLive: () => markLive('subGenres'),
      }),
      createCollectionSync(userId, 'billings', billingsRepository.subscribe, {
        onItems: setBillingOptions,
        onLive: () => markLive('billings'),
      }),
      createCollectionSync(userId, 'tags', tagsRepository.subscribe, {
        onItems: setTagOptions,
        onLive: () => markLive('tags'),
      }),
    ];

    syncsRef.current = syncs;

    return () => {
      syncsRef.current = [];
      syncs.forEach((sync) => sync.stop());
    };
  }, [userId, clearData]);

  // Separate from the effect above so confirming the login keeps cached data on screen.
  useEffect(() => {
    if (isConfirmed) syncsRef.current.forEach((sync) => sync.start());
  }, [userId, isConfirmed]);

  useEffect(() => {
    // After switching accounts, the previous user's data is still here for one render.
    if (!user || fullySyncedUserId !== user.uid || showIdFixFailedRef.current) return;

    const fixes = findShowIdFixes(performances);

    if (fixes.length === 0) return;

    performancesRepository.updateShowIds(user.uid, fixes).catch(() => {
      // Firestore restores the old IDs after a failure, so retrying here would loop.
      showIdFixFailedRef.current = true;
    });
  }, [user, fullySyncedUserId, performances]);

  useEffect(() => {
    if (!user || fullySyncedUserId !== user.uid || dateSortKeyFixFailedRef.current) return;

    const fixes = findDateSortKeyFixes(performances);

    if (fixes.length === 0) return;

    performancesRepository.updateDateSortKeys(user.uid, fixes).catch(() => {
      dateSortKeyFixFailedRef.current = true;
    });
  }, [user, fullySyncedUserId, performances]);

  useEffect(() => {
    // After switching accounts, the previous user's data is still here for one render.
    if (!user || fullySyncedUserId !== user.uid || catalogRepairStartedRef.current) return;

    catalogRepairStartedRef.current = true;

    repairCatalog(user.uid, performances, {
      venueOptions,
      genreOptions,
      subGenreOptions,
      billingOptions,
      tagOptions,
    }).catch((error) => console.warn('Catalog repair failed.', error));
  }, [
    user,
    fullySyncedUserId,
    performances,
    venueOptions,
    genreOptions,
    subGenreOptions,
    billingOptions,
    tagOptions,
  ]);

  return {
    performances,
    venueOptions,
    genreOptions,
    subGenreOptions,
    billingOptions,
    tagOptions,
    isLoading,
    isSynced,
    refresh,
  };
}