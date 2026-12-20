import { Performance } from '../types/performance';
import { ArtistGenreDefault } from '../types/performanceContextTypes';
import { normalizeArtistName } from './artistName';

type GenreFields = {
  genre: string;
  subGenre: string;
  genreWasEdited: boolean;
};

export function getGenreAfterArtistChange(
  current: GenreFields,
  artistName: string,
  artistDefault: ArtistGenreDefault | undefined,
  saved?: Pick<Performance, 'artist' | 'genre' | 'subGenre'>
): GenreFields {
  const { genre, genreWasEdited } = current;

  if (genreWasEdited && genre.trim()) return current;

  const isSavedArtist =
    saved && normalizeArtistName(saved.artist) === normalizeArtistName(artistName);
  const fallback = genreWasEdited ? undefined : saved;
  const next =
    isSavedArtist && saved.genre.trim() ? saved : artistDefault ?? fallback;

  if (!next) return { genre: '', subGenre: '', genreWasEdited };

  return { genre: next.genre, subGenre: next.subGenre, genreWasEdited: false };
}
