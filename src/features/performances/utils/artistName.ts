import { Performance } from '../types/performance';
import { compareStoredDatesDesc } from './dates';

export function normalizeArtistName(value: string): string {
  return value.trim().toLowerCase();
}

// The most used spelling. Ties go to the most recent show.
export function getArtistDisplayName(
  performances: Pick<Performance, 'artist' | 'date'>[]
): string {
  const newestFirst = [...performances].sort((a, b) => compareStoredDatesDesc(a.date, b.date));
  const counts = new Map<string, number>();

  for (const { artist } of newestFirst) {
    const spelling = artist.trim();
    counts.set(spelling, (counts.get(spelling) ?? 0) + 1);
  }

  const [mostUsed] = [...counts].sort(([, a], [, b]) => b - a);

  return mostUsed?.[0] ?? '';
}
