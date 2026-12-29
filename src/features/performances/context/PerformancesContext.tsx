import React, {
  createContext,
  useContext,
  useMemo,
} from 'react';

import { PerformancesContextValue } from '../types/performanceContextTypes';

import { useAuth } from '../../auth/context/AuthContext';

import { usePerformancesData } from '../hooks/usePerformancesData';
import { usePerformanceFilters } from '../hooks/usePerformanceFilters';
import { useCatalogActions } from '../hooks/useCatalogActions';
import { usePerformanceActions } from '../hooks/usePerformanceActions';
import { useArtistGenreDefaults } from '../hooks/useArtistGenreDefaults';

const PerformancesContext = createContext<PerformancesContextValue | undefined>(
  undefined
);

function blockWhile<Args extends unknown[], Result>(
  isBlocked: boolean,
  write: (...args: Args) => Promise<Result>
) {
  return async (...args: Args): Promise<Result> => {
    if (isBlocked) {
      throw new Error('Still syncing, try again in a moment.');
    }

    return write(...args);
  };
}

export function PerformancesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, cachedUid } = useAuth();

  const {
    performances,
    venueOptions,
    genreOptions,
    subGenreOptions,
    billingOptions,
    tagOptions,
    isLoading,
    isSynced,
    refresh,
  } = usePerformancesData(user, cachedUid);

  const {
    filteredPerformances,

    concertGroups,
    filteredConcertGroups,

    artistGroups,
    filteredArtistGroups,

    searchQuery,
    setSearchQuery,
    sortMode,
    setSortMode,

    concertSearchQuery,
    setConcertSearchQuery,
    concertSortMode,
    setConcertSortMode,

    artistSearchQuery,
    setArtistSearchQuery,
    artistSortMode,
    setArtistSortMode,
  } = usePerformanceFilters(performances);

  const { getArtistGenreDefault } = useArtistGenreDefaults(performances);

  const {
    addVenueOption,
    deleteVenueOption,
    isVenueOptionInUse,

    addGenreOption,
    deleteGenreOption,
    isGenreOptionInUse,

    getSubGenreOptionsByGenreId,
    getAllSubGenreOptions,
    addSubGenreOption,
    deleteSubGenreOption,
    isSubGenreOptionInUse,
    getGenreById,

    addBillingOption,
    deleteBillingOption,
    isBillingOptionInUse,

    addTagOption,
    deleteTagOption,
    isTagOptionInUse,

    syncGenresForArtist,

    getCatalogUsage,
    removeCatalogValueFromPerformance,
    replaceCatalogValue,
  } = useCatalogActions({
    user,
    performances,
    venueOptions,
    genreOptions,
    subGenreOptions,
    billingOptions,
    tagOptions,
  });

  const {
    addPerformance,
    updatePerformance,
    deletePerformance,

    deleteConcertPerformances,
    deleteArtistPerformances,
    getPerformanceById,

    addConcertPerformances,
    updateConcertPerformances,
    getPerformancesByShowId,

    addArtistPerformances,
    updateArtistPerformances,
    getPerformancesByArtistName,
  } = usePerformanceActions({
    user,
    performances,
    getArtistGenreDefault,
  });

  const isSyncing = Boolean(user || cachedUid) && !isSynced;

  const value = useMemo<PerformancesContextValue>(
    () => ({
      performances,
      filteredPerformances,

      concertGroups,
      filteredConcertGroups,

      artistGroups,
      filteredArtistGroups,

      venueOptions,
      genreOptions,
      subGenreOptions,
      billingOptions,
      tagOptions,

      isLoading,

      searchQuery,
      setSearchQuery,
      sortMode,
      setSortMode,

      concertSearchQuery,
      setConcertSearchQuery,
      concertSortMode,
      setConcertSortMode,

      artistSearchQuery,
      setArtistSearchQuery,
      artistSortMode,
      setArtistSortMode,

      refresh,

      getArtistGenreDefault,

      addPerformance: blockWhile(isSyncing, addPerformance),
      updatePerformance: blockWhile(isSyncing, updatePerformance),
      deletePerformance: blockWhile(isSyncing, deletePerformance),
      deleteConcertPerformances: blockWhile(isSyncing, deleteConcertPerformances),
      deleteArtistPerformances: blockWhile(isSyncing, deleteArtistPerformances),
      getPerformanceById,

      addConcertPerformances: blockWhile(isSyncing, addConcertPerformances),
      updateConcertPerformances: blockWhile(isSyncing, updateConcertPerformances),
      getPerformancesByShowId,

      addArtistPerformances: blockWhile(isSyncing, addArtistPerformances),
      updateArtistPerformances: blockWhile(isSyncing, updateArtistPerformances),
      getPerformancesByArtistName,

      getCatalogUsage,
      removeCatalogValueFromPerformance: blockWhile(isSyncing, removeCatalogValueFromPerformance),
      replaceCatalogValue: blockWhile(isSyncing, replaceCatalogValue),

      addVenueOption: blockWhile(isSyncing, addVenueOption),
      deleteVenueOption: blockWhile(isSyncing, deleteVenueOption),
      isVenueOptionInUse,

      addGenreOption: blockWhile(isSyncing, addGenreOption),
      deleteGenreOption: blockWhile(isSyncing, deleteGenreOption),
      isGenreOptionInUse,

      getSubGenreOptionsByGenreId,
      getAllSubGenreOptions,
      addSubGenreOption: blockWhile(isSyncing, addSubGenreOption),
      deleteSubGenreOption: blockWhile(isSyncing, deleteSubGenreOption),
      isSubGenreOptionInUse,
      getGenreById,

      addBillingOption: blockWhile(isSyncing, addBillingOption),
      deleteBillingOption: blockWhile(isSyncing, deleteBillingOption),
      isBillingOptionInUse,

      addTagOption: blockWhile(isSyncing, addTagOption),
      deleteTagOption: blockWhile(isSyncing, deleteTagOption),
      isTagOptionInUse,

      syncGenresForArtist: blockWhile(isSyncing, syncGenresForArtist),
    }),
    [
      isSyncing,
      performances,
      filteredPerformances,
      concertGroups,
      filteredConcertGroups,
      artistGroups,
      filteredArtistGroups,
      venueOptions,
      genreOptions,
      subGenreOptions,
      billingOptions,
      tagOptions,
      isLoading,
      searchQuery,
      sortMode,
      concertSearchQuery,
      concertSortMode,
      artistSearchQuery,
      artistSortMode,
      refresh,
      getArtistGenreDefault,
      addPerformance,
      updatePerformance,
      deletePerformance,
      deleteConcertPerformances,
      deleteArtistPerformances,
      getPerformanceById,
      addConcertPerformances,
      updateConcertPerformances,
      getPerformancesByShowId,
      addArtistPerformances,
      updateArtistPerformances,
      getPerformancesByArtistName,
      getCatalogUsage,
      removeCatalogValueFromPerformance,
      replaceCatalogValue,
      addVenueOption,
      deleteVenueOption,
      isVenueOptionInUse,
      addGenreOption,
      deleteGenreOption,
      isGenreOptionInUse,
      getSubGenreOptionsByGenreId,
      getAllSubGenreOptions,
      addSubGenreOption,
      deleteSubGenreOption,
      isSubGenreOptionInUse,
      getGenreById,
      addBillingOption,
      deleteBillingOption,
      isBillingOptionInUse,
      addTagOption,
      deleteTagOption,
      isTagOptionInUse,
      syncGenresForArtist,
    ]
  );

  return (
    <PerformancesContext.Provider value={value}>
      {children}
    </PerformancesContext.Provider>
  );
}

export function usePerformances() {
  const context = useContext(PerformancesContext);

  if (!context) {
    throw new Error(
      'usePerformances must be used within a PerformancesProvider'
    );
  }

  return context;
}