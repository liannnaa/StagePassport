import { normalizeCatalogText } from '../../catalog/utils/catalogKeys';
import { Performance } from '../../performances/types/performance';
import { buildShowId, buildShowKey } from '../../performances/utils/showId';

export function buildVenueKey(venueName: string, city: string): string {
  return `${normalizeCatalogText(venueName)}|${normalizeCatalogText(city)}`;
}

export function findMatchingPerformanceByShow(
  performances: Performance[],
  currentPerformance: Performance | undefined,
  show: Pick<Performance, 'showName' | 'date'>
): Performance | undefined {
  const showKey = buildShowKey(show);
  const isSameShow =
    currentPerformance && buildShowKey(currentPerformance) === showKey;

  const matches = performances.filter(
    (performance) =>
      performance.id !== currentPerformance?.id &&
      performance.venue.trim() &&
      buildShowKey(performance) === showKey &&
      (!isSameShow || performance.showId === currentPerformance.showId)
  );

  return new Set(matches.map(buildShowId)).size === 1 ? matches[0] : undefined;
}
