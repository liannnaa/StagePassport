import { getGenreAfterArtistChange } from '../../features/performances/utils/genreAutofill';

const blank = { genre: '', subGenre: '' };
const metal = { genre: 'Metal', subGenre: 'Thrash Metal' };
const pop = { genre: 'Pop', subGenre: 'Art Pop' };
const saved = { artist: 'Metallica', ...metal };

const autofilled = { ...metal, genreWasEdited: false };
const chosen = { ...metal, genreWasEdited: true };
const cleared = { ...blank, genreWasEdited: true };

describe('getGenreAfterArtistChange', () => {
  it.each([
    ['replaces an autofilled genre', autofilled, pop, { ...pop, genreWasEdited: false }],
    [
      'clears an autofilled genre when the artist has none',
      autofilled,
      undefined,
      { ...blank, genreWasEdited: false },
    ],
    ['keeps a genre chosen by hand', chosen, pop, chosen],
    ['keeps a genre chosen by hand when the artist has none', chosen, undefined, chosen],
    ['fills a genre cleared by hand', cleared, pop, { ...pop, genreWasEdited: false }],
    ['leaves a cleared genre blank when the artist has none', cleared, undefined, cleared],
  ])('%s', (_name, current, artistDefault, expected) => {
    expect(getGenreAfterArtistChange(current, 'Lorde', artistDefault)).toEqual(expected);
  });

  describe('with a saved performance', () => {
    it("uses the new artist's genre", () => {
      expect(getGenreAfterArtistChange(autofilled, 'Lorde', pop, saved)).toEqual({
        ...pop,
        genreWasEdited: false,
      });
    });

    it('keeps the saved genre when the new artist has none', () => {
      expect(getGenreAfterArtistChange(autofilled, 'Metalica', undefined, saved)).toEqual(
        autofilled
      );
    });

    it('leaves a cleared genre blank when the new artist has none', () => {
      expect(getGenreAfterArtistChange(cleared, 'Metalica', undefined, saved)).toEqual(cleared);
    });

    it('brings back the saved genre when the original artist is typed again', () => {
      const changed = { ...pop, genreWasEdited: false };

      expect(getGenreAfterArtistChange(changed, ' metallica ', pop, saved)).toEqual(autofilled);
    });

    it("uses the artist's genre when the saved one is blank", () => {
      expect(
        getGenreAfterArtistChange({ ...blank, genreWasEdited: false }, 'Metallica', metal, {
          artist: 'Metallica',
          ...blank,
        })
      ).toEqual(autofilled);
    });
  });
});
