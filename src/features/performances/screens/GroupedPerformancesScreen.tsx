import React, { useEffect, useMemo, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import ScreenContainer from '../../../components/ScreenContainer';
import AppScrollView from '../../../components/AppScrollView';
import EmptyState from '../../../components/EmptyState';
import PerformanceCard from '../components/PerformanceCard';
import { RootStackParamList } from '../../../navigation/types';
import { usePerformances } from '../context/PerformancesContext';
import { Performance } from '../types/performance';
import { getArtistDisplayName, normalizeArtistName } from '../utils/artistName';
import { getBillingPriority } from '../utils/billingPriority';

type Props = NativeStackScreenProps<RootStackParamList, 'GroupedPerformances'>;

function getGroupKey(performance: Performance, mode: Props['route']['params']['mode']): string {
  return mode === 'concert' ? performance.showId : normalizeArtistName(performance.artist);
}

export default function GroupedPerformancesScreen({
  route,
  navigation,
}: Props) {
  const { performances } = usePerformances();
  const params = route.params;
  const shownIdsRef = useRef<string[]>([]);

  // Editing a concert or artist can change its key, so find it again by the performances last shown.
  const groupKey = useMemo(() => {
    const openedKey =
      params.mode === 'concert' ? params.showId : normalizeArtistName(params.artistName);

    if (performances.some((item) => getGroupKey(item, params.mode) === openedKey)) return openedKey;

    const moved = performances.find((item) => shownIdsRef.current.includes(item.id));

    return moved ? getGroupKey(moved, params.mode) : openedKey;
  }, [performances, params]);

  const groupedPerformances = useMemo(() => {
    const items = performances.filter((item) => getGroupKey(item, params.mode) === groupKey);

    if (params.mode !== 'concert') return items;

    return [...items].sort((a, b) => {
      const billingDiff = getBillingPriority(a.billing) - getBillingPriority(b.billing);
      if (billingDiff !== 0) return billingDiff;

      return a.artist.localeCompare(b.artist);
    });
  }, [performances, params, groupKey]);

  useEffect(() => {
    shownIdsRef.current = groupedPerformances.map((item) => item.id);
  }, [groupedPerformances]);

  return (
    <ScreenContainer
      showHeader
      title={
        params.mode === 'concert'
          ? groupedPerformances[0]?.showName ?? params.title
          : getArtistDisplayName(groupedPerformances) || params.title
      }
      subtitle={`${groupedPerformances.length} performance${
        groupedPerformances.length === 1 ? '' : 's'
      }`}
      showBackButton
      onBackPress={() => navigation.goBack()}
      rightActionLabel="Edit"
      onRightActionPress={() => {
        if (params.mode === 'concert') {
          navigation.navigate('ConcertForm', {
            mode: 'edit',
            showId: groupKey,
          });
          return;
        }

        navigation.navigate('ArtistForm', {
          mode: 'edit',
          artistName: getArtistDisplayName(groupedPerformances) || params.artistName,
        });
      }}
    >
      {groupedPerformances.length === 0 ? (
        <EmptyState
          title="No performances found"
          body="There are no matching performances for this view."
        />
      ) : (
        <AppScrollView contentContainerStyle={styles.listContent}>
          {groupedPerformances.map((item) => (
            <PerformanceCard
              key={item.id}
              performance={item}
              onPress={() =>
                navigation.navigate('PerformanceDetail', {
                  performanceId: item.id,
                })
              }
            />
          ))}
        </AppScrollView>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingBottom: 24,
  },
});