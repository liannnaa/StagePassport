import {
  buildShowId,
  findShowIdFixes,
  resolveShowIds,
  slugify,
} from '../../features/performances/utils/showId';
import { Performance } from '../../features/performances/types/performance';

const foxShow = {
  showName: 'Holiday Show',
  date: '12-19-26',
  venue: 'Fox Theatre',
  city: 'Atlanta',
};
const roadrunnerShow = { ...foxShow, venue: 'Roadrunner', city: 'Boston' };
const noVenueShow = { ...foxShow, venue: '', city: '' };

function makePerformance(overrides: Partial<Performance>): Performance {
  return {
    id: 'p1',
    artist: 'Faye Webster',
    billing: '',
    tags: [],
    genre: '',
    subGenre: '',
    showId: '',
    ...foxShow,
    ...overrides,
  };
}

describe('showId utils', () => {
  it('slugifies text', () => {
    expect(slugify('Faye Webster Live')).toBe('faye-webster-live');
  });

  it('removes punctuation while slugifying', () => {
    expect(slugify('Hello, Atlanta!')).toBe('hello-atlanta');
  });

  it('keeps non-Latin letters and symbols', () => {
    expect(slugify('Молчат Дома: Monument')).toBe('молчат-дома-monument');
    expect(slugify('初恋')).toBe('初恋');
    expect(slugify('÷ Tour')).not.toBe(slugify('+ Tour'));
  });

  it('keeps a name made only of punctuation', () => {
    expect(slugify('!!!')).toBe('!!!');
  });

  it('builds a show id from name, date, venue, and city', () => {
    expect(buildShowId(foxShow)).toBe(
      'holiday-show|12-19-26|fox-theatre|atlanta'
    );
  });

  it('ignores case and punctuation', () => {
    expect(
      buildShowId({ ...foxShow, showName: 'holiday show!', venue: 'FOX Theatre' })
    ).toBe(buildShowId(foxShow));
  });

  describe('resolveShowIds', () => {
    it('joins a show with no venue to the only matching concert', () => {
      const [first, second] = resolveShowIds([noVenueShow, foxShow]);

      expect(first).toBe(second);
    });

    it('keeps a show with no venue separate when several venues match', () => {
      const ids = resolveShowIds([noVenueShow, foxShow, roadrunnerShow]);

      expect(new Set(ids).size).toBe(3);
    });

    it('keeps shows with no venue together', () => {
      const [first, second] = resolveShowIds([noVenueShow, noVenueShow]);

      expect(first).toBe(second);
    });
  });

  it('finds only the performances with a wrong show id', () => {
    const performances = [
      makePerformance({ id: 'old', showId: 'holiday-show-12-19-26' }),
      makePerformance({ id: 'current', showId: buildShowId(foxShow) }),
    ];

    expect(findShowIdFixes(performances)).toEqual([
      { id: 'old', showId: buildShowId(foxShow) },
    ]);
  });
});
