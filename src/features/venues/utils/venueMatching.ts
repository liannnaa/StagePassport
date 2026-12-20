import { Performance } from '../../performances/types/performance';
import { buildShowId, buildShowKey } from '../../performances/utils/showId';

export function normalizeText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, ' ');
}

export function buildVenueKey(venueName: string, city: string): string {
  return `${normalizeText(venueName)}|${normalizeText(city)}`;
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
