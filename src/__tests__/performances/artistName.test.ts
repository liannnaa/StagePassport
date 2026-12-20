import {
  getArtistDisplayName,
  normalizeArtistName,
} from '../../features/performances/utils/artistName';

describe('normalizeArtistName', () => {
  it('ignores case and outer spaces only', () => {
    expect(normalizeArtistName(' MITSKI ')).toBe(normalizeArtistName('Mitski'));
    expect(normalizeArtistName('blink-182')).not.toBe(normalizeArtistName('Blink 182'));
  });
});

describe('getArtistDisplayName', () => {
  it('uses the most common spelling', () => {
    expect(
      getArtistDisplayName([
        { artist: 'mitski', date: '04-22-26' },
        { artist: 'Mitski', date: '04-21-26' },
        { artist: ' Mitski ', date: '04-20-26' },
      ])
    ).toBe('Mitski');
  });

  it('breaks ties with the most recent show', () => {
    expect(
      getArtistDisplayName([
        { artist: 'Charli xcx', date: '06-01-99' },
        { artist: 'Charli XCX', date: '10-04-24' },
      ])
    ).toBe('Charli XCX');
  });

  it('is blank with no performances', () => {
    expect(getArtistDisplayName([])).toBe('');
  });
});
