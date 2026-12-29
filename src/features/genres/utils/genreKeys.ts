import { normalizeCatalogText } from '../../catalog/utils/catalogKeys';

export function normalizeGenreText(value: string): string {
  return normalizeCatalogText(value);
}

export function buildGenreKey(name: string): string {
  return normalizeGenreText(name);
}

export function buildSubGenreKey(genreName: string, subGenreName: string): string {
  return `${normalizeGenreText(genreName)}|${normalizeGenreText(subGenreName)}`;
}