import {
  buildVenueKey,
  findMatchingPerformanceByShow,
} from '../../features/venues/utils/venueMatching';
import { Performance } from '../../features/performances/types/performance';

const performances: Performance[] = [
  {
    id: '1',
    artist: 'Faye Webster',
    venue: 'Fox Theatre',
    city: 'Atlanta',
    date: '04-21-26',
    billing: '',
    tags: [],
    genre: '',
    subGenre: '',
    showId: 'atlanta-show|04-21-26|fox-theatre|atlanta',
    showName: 'Atlanta Show',
  },
  {
    id: '2',
    artist: 'Mitski',
    venue: 'The Eastern',
    city: 'Atlanta',
    date: '04-20-26',
    billing: '',
    tags: [],
    genre: '',
    subGenre: '',
    showId: 'mitski-live|04-20-26|the-eastern|atlanta',
    showName: 'Mitski Live',
  },
];

describe('venueMatching', () => {
  describe('buildVenueKey', () => {
    it('builds a normalized venue key', () => {
      expect(buildVenueKey('  Fox Theatre  ', '  Atlanta  ')).toBe(
        'fox theatre|atlanta'
      );
    });

    it('collapses repeated whitespace', () => {
      expect(buildVenueKey('Fox   Theatre', 'New   York')).toBe(
        'fox theatre|new york'
      );
    });
  });

  describe('findMatchingPerformanceByShow', () => {
    const [foxShow] = performances;
    const atlantaShow = { showName: 'Atlanta Show', date: '04-21-26' };
    const easternShow: Performance = {
      ...foxShow,
      id: '3',
      venue: 'The Eastern',
      showId: 'atlanta-show|04-21-26|the-eastern|atlanta',
    };

    it('returns a performance with the same show name and date', () => {
      expect(
        findMatchingPerformanceByShow(performances, undefined, atlantaShow)?.id
      ).toBe('1');
    });

    it('returns undefined when there is no match', () => {
      expect(
        findMatchingPerformanceByShow(performances, undefined, {
          showName: 'Missing Show',
          date: '04-21-26',
        })
      ).toBeUndefined();
    });

    it('does not match a different non-Latin show on the same date', () => {
      expect(
        findMatchingPerformanceByShow([{ ...foxShow, showName: '÷' }], undefined, {
          showName: '初恋',
          date: '04-21-26',
        })
      ).toBeUndefined();
    });

    it('ignores the currently edited performance', () => {
      expect(
        findMatchingPerformanceByShow(performances, foxShow, atlantaShow)
      ).toBeUndefined();
    });

    it('returns undefined when matches have different venues', () => {
      expect(
        findMatchingPerformanceByShow([foxShow, easternShow], undefined, atlantaShow)
      ).toBeUndefined();
    });

    it('does not offer another concert when the edited show is unchanged', () => {
      expect(
        findMatchingPerformanceByShow([foxShow, easternShow], foxShow, atlantaShow)
      ).toBeUndefined();
    });

    it('fills a missing venue from the same concert', () => {
      const noVenue = { ...foxShow, id: '4', venue: '', city: '' };

      expect(
        findMatchingPerformanceByShow([foxShow, noVenue], noVenue, atlantaShow)?.id
      ).toBe('1');
    });
  });
});
