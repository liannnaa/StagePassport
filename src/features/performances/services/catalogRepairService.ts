import { Performance } from '../types/performance';
import { CatalogSyncRow } from '../types/performanceContextTypes';

import { VenueOption } from '../../venues/types/venue';
import { venueOptionsRepository } from '../../venues/repository/venueOptionsRepository';
import { buildVenueKey } from '../../venues/utils/venueMatching';

import { GenreOption, SubGenreOption } from '../../genres/types/genre';
import { genresRepository } from '../../genres/repository/genresRepository';
import { buildGenreKey, buildSubGenreKey } from '../../genres/utils/genreKeys';

import { BillingOption } from '../../billings/types/billing';
import { billingsRepository } from '../../billings/repository/billingsRepository';
import { buildBillingKey } from '../../billings/utils/billingKeys';

import { TagOption } from '../../tags/types/tag';
import { tagsRepository } from '../../tags/repository/tagsRepository';
import { buildTagKey } from '../../tags/utils/tagKeys';

import { syncCatalogOptions } from './catalogSyncService';

export type Catalog = {
  venueOptions: VenueOption[];
  genreOptions: GenreOption[];
  subGenreOptions: SubGenreOption[];
  billingOptions: BillingOption[];
  tagOptions: TagOption[];
};

type Entry = { key: string; row: CatalogSyncRow };
type SavedEntry = Entry & { id: string; isCorrect: boolean };

const BLANK_ROW: CatalogSyncRow = {
  venue: '',
  city: '',
  genre: '',
  subGenre: '',
  billing: '',
  tags: [],
};

function venueEntry(venue: string, city: string): Entry[] {
  if (!venue.trim() || !city.trim()) return [];
  return [{ key: buildVenueKey(venue, city), row: { ...BLANK_ROW, venue, city } }];
}

function genreEntry(genre: string): Entry[] {
  if (!genre.trim()) return [];
  return [{ key: buildGenreKey(genre), row: { ...BLANK_ROW, genre } }];
}

function subGenreEntry(genre: string, subGenre: string): Entry[] {
  if (!genre.trim() || !subGenre.trim()) return [];
  return [{ key: buildSubGenreKey(genre, subGenre), row: { ...BLANK_ROW, genre, subGenre } }];
}

function billingEntry(billing: string): Entry[] {
  if (!billing.trim()) return [];
  return [{ key: buildBillingKey(billing), row: { ...BLANK_ROW, billing } }];
}

function tagEntry(tag: string): Entry[] {
  if (!tag.trim()) return [];
  return [{ key: buildTagKey(tag), row: { ...BLANK_ROW, tags: [tag] } }];
}

function withId(id: string, entries: Entry[]): SavedEntry[] {
  return entries.map((entry) => ({ ...entry, id, isCorrect: entry.key === id }));
}

function planCollection(saved: SavedEntry[], used: Entry[]) {
  const correctIds = new Set(
    saved.filter((entry) => entry.isCorrect).map((entry) => entry.id)
  );
  const missing = new Map<string, CatalogSyncRow>();

  for (const { key, row } of [...saved, ...used]) {
    if (!correctIds.has(key) && !missing.has(key)) missing.set(key, row);
  }

  return {
    rows: [...missing.values()],
    staleIds: saved
      .map((entry) => entry.id)
      .filter((id) => !correctIds.has(id) && !missing.has(id)),
  };
}

export function planCatalogRepair(performances: Performance[], catalog: Catalog) {
  const genreNames = new Map(catalog.genreOptions.map((item) => [item.id, item.name]));

  const venues = planCollection(
    catalog.venueOptions.flatMap((item) =>
      withId(item.id, venueEntry(item.venueName, item.city))
    ),
    performances.flatMap((item) => venueEntry(item.venue, item.city))
  );
  const genres = planCollection(
    catalog.genreOptions.flatMap((item) => withId(item.id, genreEntry(item.name))),
    performances.flatMap((item) => genreEntry(item.genre))
  );
  const subGenres = planCollection(
    catalog.subGenreOptions.flatMap((item) => {
      const genre = genreNames.get(item.genreId) ?? '';

      // Deleting an old genre also deletes the sub-genres still linked to it.
      return withId(item.id, subGenreEntry(genre, item.name)).map((entry) => ({
        ...entry,
        isCorrect: entry.isCorrect && item.genreId === buildGenreKey(genre),
      }));
    }),
    performances.flatMap((item) => subGenreEntry(item.genre, item.subGenre))
  );
  const billings = planCollection(
    catalog.billingOptions.flatMap((item) => withId(item.id, billingEntry(item.name))),
    performances.flatMap((item) => billingEntry(item.billing))
  );
  const tags = planCollection(
    catalog.tagOptions.flatMap((item) => withId(item.id, tagEntry(item.name))),
    performances.flatMap((item) => item.tags.flatMap(tagEntry))
  );

  return {
    rows: [venues, genres, subGenres, billings, tags].flatMap((plan) => plan.rows),
    staleIds: {
      venues: venues.staleIds,
      genres: genres.staleIds,
      subGenres: subGenres.staleIds,
      billings: billings.staleIds,
      tags: tags.staleIds,
    },
  };
}

export async function repairCatalog(
  userId: string,
  performances: Performance[],
  catalog: Catalog
): Promise<void> {
  const { rows, staleIds } = planCatalogRepair(performances, catalog);

  if (rows.length > 0) await syncCatalogOptions(userId, rows);

  // Deleting comes last, so a failed save never loses an entry.
  for (const id of staleIds.venues) {
    await venueOptionsRepository.deleteVenueOption(userId, id);
  }
  for (const id of staleIds.subGenres) await genresRepository.deleteSubGenre(userId, id);
  for (const id of staleIds.genres) await genresRepository.deleteGenre(userId, id);
  for (const id of staleIds.billings) await billingsRepository.delete(userId, id);
  for (const id of staleIds.tags) await tagsRepository.delete(userId, id);
}
