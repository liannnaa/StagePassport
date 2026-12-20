import { buildBillingKey } from '../../features/billings/utils/billingKeys';
import { buildGenreKey, buildSubGenreKey } from '../../features/genres/utils/genreKeys';
import { buildTagKey } from '../../features/tags/utils/tagKeys';
import { buildVenueKey } from '../../features/venues/utils/venueMatching';

describe.each([
  ['genre', buildGenreKey],
  ['tag', buildTagKey],
  ['billing', buildBillingKey],
  ['sub-genre', (name: string) => buildSubGenreKey('Pop', name).replace('pop|', '')],
  ['venue', (name: string) => buildVenueKey(name, 'Tokyo').replace('|tokyo', '')],
])('%s keys', (_type, buildKey) => {
  it.each([
    ['Indie Pop', 'indie pop'],
    ['K-Pop', 'k-pop'],
    ['R&B', 'rb'],
    ['Café', 'caf'],
    ['Rock + Roll', 'rock roll'],
  ])('keeps the existing key for %s', (name, key) => {
    expect(buildKey(name)).toBe(key);
  });

  it('keeps non-Latin letters', () => {
    expect(buildKey('演歌')).toBe('演歌');
    expect(buildKey('Русский Рок!')).toBe('русский рок');
    expect(buildKey('J-Pop 日本')).toBe('j-pop 日本');
  });

  it('matches full-width and half-width forms of a name', () => {
    expect(buildKey('ﾛｯｸ')).toBe(buildKey('ロック'));
  });

  it('gives each symbol-only name its own valid document ID', () => {
    const keys = ['÷', '+', '🔥', '🎸', '!!!', '/', '.', '..', '|'].map(buildKey);

    expect(new Set(keys).size).toBe(keys.length);
    keys.forEach((key) => expect(key).toMatch(/^[a-z0-9-]+$/));
  });

  it('keeps blank names blank', () => {
    expect(buildKey('   ')).toBe('');
  });
});

describe('combined keys', () => {
  it('separates non-Latin venues', () => {
    expect(buildVenueKey('日本武道館', '東京')).not.toBe(
      buildVenueKey('渋谷公会堂', '東京')
    );
  });

  it('separates non-Latin sub-genres under one genre', () => {
    expect(buildSubGenreKey('日本', '演歌')).not.toBe(
      buildSubGenreKey('日本', '民謡')
    );
  });
});
