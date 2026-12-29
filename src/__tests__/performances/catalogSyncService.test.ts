import { syncCatalogOptions } from '../../features/performances/services/catalogSyncService';

const mockInsertVenue = jest.fn();
const mockInsertGenre = jest.fn();
const mockInsertSubGenre = jest.fn();
const mockInsertBilling = jest.fn();
const mockInsertTag = jest.fn();

jest.mock('../../features/venues/repository/venueOptionsRepository', () => ({
  venueOptionsRepository: {
    insert: (...args: unknown[]) => mockInsertVenue(...args),
  },
}));

jest.mock('../../features/genres/repository/genresRepository', () => ({
  genresRepository: {
    insertGenre: (...args: unknown[]) => mockInsertGenre(...args),
    insertSubGenre: (...args: unknown[]) => mockInsertSubGenre(...args),
  },
}));

jest.mock('../../features/billings/repository/billingsRepository', () => ({
  billingsRepository: {
    insert: (...args: unknown[]) => mockInsertBilling(...args),
  },
}));

jest.mock('../../features/tags/repository/tagsRepository', () => ({
  tagsRepository: {
    insert: (...args: unknown[]) => mockInsertTag(...args),
  },
}));

const blankRow = {
  venue: '',
  city: '',
  genre: '',
  subGenre: '',
  billing: '',
  tags: [],
};

describe('syncCatalogOptions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockInsertGenre.mockImplementation(async (_userId, name) => ({ id: name, name }));
  });

  it('adds every non-Latin venue, even after a row with no venue', async () => {
    await syncCatalogOptions('user-1', [
      blankRow,
      { ...blankRow, venue: '日本武道館', city: '東京' },
      { ...blankRow, venue: '渋谷公会堂', city: '東京' },
    ]);

    expect(mockInsertVenue.mock.calls).toEqual([
      ['user-1', '日本武道館', '東京'],
      ['user-1', '渋谷公会堂', '東京'],
    ]);
  });

  it('adds a non-Latin genre, sub-genre, billing, and tag', async () => {
    await syncCatalogOptions('user-1', [
      { ...blankRow, genre: '日本', subGenre: '演歌', billing: '主演', tags: ['最高'] },
    ]);

    expect(mockInsertGenre).toHaveBeenCalledWith('user-1', '日本');
    expect(mockInsertSubGenre).toHaveBeenCalledWith('user-1', '日本', '日本', '演歌');
    expect(mockInsertBilling).toHaveBeenCalledWith('user-1', '主演');
    expect(mockInsertTag).toHaveBeenCalledWith('user-1', '最高');
  });
});
