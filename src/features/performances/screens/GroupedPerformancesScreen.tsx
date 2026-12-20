import React, { useEffect, useMemo, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import ScreenContainer from '../../../components/ScreenContainer';
import AppScrollView from '../../../components/AppScrollView';
import EmptyState from '../../../components/EmptyState';
import PerformanceCard from '../components/PerformanceCard';
import { RootStackParamList } from '../../../navigation/types';
import { usePerformances } from '../context/PerformancesContext';
import { getBillingPriority } from '../utils/billingPriority';

type Props = NativeStackScreenProps<RootStackParamList, 'GroupedPerformances'>;

export default function GroupedPerformancesScreen({
  route,
  navigation,
}: Props) {
  const { performances } = usePerformances();
  const params = route.params;
  const shownIdsRef = useRef<string[]>([]);

  // Editing a concert changes its show ID, so find it again by the performances last shown.
  const showId = useMemo(() => {
    if (params.mode !== 'concert') return '';
    if (performances.some((item) => item.showId === params.showId)) return params.showId;

    const moved = performances.find((item) => shownIdsRef.current.includes(item.id));

    return moved?.showId ?? params.showId;
  }, [performances, params]);

  const groupedPerformances = useMemo(() => {
    const items =
      params.mode === 'concert'
        ? performances.filter((performance) => performance.showId === showId)
        : performances.filter((performance) => performance.artist === params.artistName);

    if (params.mode !== 'concert') return items;

    return [...items].sort((a, b) => {
      const billingDiff = getBillingPriority(a.billing) - getBillingPriority(b.billing);
      if (billingDiff !== 0) return billingDiff;

      return a.artist.localeCompare(b.artist);
    });
  }, [performances, params, showId]);

  useEffect(() => {
    shownIdsRef.current = groupedPerformances.map((item) => item.id);
  }, [groupedPerformances]);

  return (
    <ScreenContainer
      showHeader
      title={
        params.mode === 'concert'
          ? groupedPerformances[0]?.showName ?? params.title
          : params.title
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
            showId,
          });
          return;
        }

        navigation.navigate('ArtistForm', {
          mode: 'edit',
          artistName: params.artistName,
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