import { planCatalogRepair, repairCatalog } from '../../features/performances/services/catalogRepairService';
import { Performance } from '../../features/performances/types/performance';

const mockSyncCatalogOptions = jest.fn();
const mockDeleteVenue = jest.fn();
const mockDeleteGenre = jest.fn();
const mockDeleteSubGenre = jest.fn();
const mockDeleteBilling = jest.fn();
const mockDeleteTag = jest.fn();

jest.mock('../../features/performances/services/catalogSyncService', () => ({
  syncCatalogOptions: (...args: unknown[]) => mockSyncCatalogOptions(...args),
}));

jest.mock('../../features/venues/repository/venueOptionsRepository', () => ({
  venueOptionsRepository: {
    deleteVenueOption: (...args: unknown[]) => mockDeleteVenue(...args),
  },
}));

jest.mock('../../features/genres/repository/genresRepository', () => ({
  genresRepository: {
    deleteGenre: (...args: unknown[]) => mockDeleteGenre(...args),
    deleteSubGenre: (...args: unknown[]) => mockDeleteSubGenre(...args),
  },
}));

jest.mock('../../features/billings/repository/billingsRepository', () => ({
  billingsRepository: {
    delete: (...args: unknown[]) => mockDeleteBilling(...args),
  },
}));

jest.mock('../../features/tags/repository/tagsRepository', () => ({
  tagsRepository: {
    delete: (...args: unknown[]) => mockDeleteTag(...args),
  },
}));

const blankRow = { venue: '', city: '', genre: '', subGenre: '', billing: '', tags: [] };

const emptyCatalog = {
  venueOptions: [],
  genreOptions: [],
  subGenreOptions: [],
  billingOptions: [],
  tagOptions: [],
};

const nothingToDelete = { venues: [], genres: [], subGenres: [], billings: [], tags: [] };

function performance(overrides: Partial<Performance>): Performance {
  return {
    ...blankRow,
    id: 'p1',
    artist: 'Test Artist',
    showName: 'Test Show',
    date: '04-21-26',
    showId: 'test-show|04-21-26||',
    ...overrides,
  };
}

function venue(id: string, venueName: string, city: string) {
  return { id, venueName, city, normalizedKey: id };
}

function named(id: string, name: string) {
  return { id, name, normalizedName: id };
}

function subGenre(id: string, genreId: string, name: string) {
  return { id, genreId, name, normalizedKey: id };
}

describe('planCatalogRepair', () => {
  it('has nothing to do when the catalog is correct', () => {
    expect(
      planCatalogRepair(
        [
          performance({
            venue: '日本武道館',
            city: '東京',
            genre: 'R&B',
            subGenre: '演歌',
            billing: 'Headliner',
            tags: ['÷'],
          }),
        ],
        {
          venueOptions: [venue('日本武道館|東京', '日本武道館', '東京')],
          genreOptions: [named('rb', 'R&B'), named('unused', 'Unused')],
          subGenreOptions: [subGenre('rb|演歌', 'rb', '演歌')],
          billingOptions: [named('headliner', 'Headliner')],
          tagOptions: [named('u-f7', '÷')],
        }
      )
    ).toEqual({ rows: [], staleIds: nothingToDelete });
  });

  it('restores every venue that shared the broken key', () => {
    const { rows, staleIds } = planCatalogRepair(
      [
        performance({ venue: '日本武道館', city: '東京' }),
        performance({ venue: '渋谷公会堂', city: '東京' }),
        performance({ venue: '渋谷公会堂', city: '東京' }),
      ],
      { ...emptyCatalog, venueOptions: [venue('|', '渋谷公会堂', '東京')] }
    );

    expect(rows).toHaveLength(2);
    expect(rows).toEqual(
      expect.arrayContaining([
        { ...blankRow, venue: '日本武道館', city: '東京' },
        { ...blankRow, venue: '渋谷公会堂', city: '東京' },
      ])
    );
    expect(staleIds).toEqual({ ...nothingToDelete, venues: ['|'] });
  });

  it('adds options that performances use but the catalog is missing', () => {
    const { rows, staleIds } = planCatalogRepair(
      [performance({ genre: '日本', subGenre: '演歌', billing: '主演', tags: ['最高'] })],
      emptyCatalog
    );

    expect(rows).toEqual([
      { ...blankRow, genre: '日本' },
      { ...blankRow, genre: '日本', subGenre: '演歌' },
      { ...blankRow, billing: '主演' },
      { ...blankRow, tags: ['最高'] },
    ]);
    expect(staleIds).toEqual(nothingToDelete);
  });

  it('moves a genre with its sub-genres, even when no performance uses them', () => {
    const { rows, staleIds } = planCatalogRepair([], {
      ...emptyCatalog,
      genreOptions: [named('j-pop', 'J-Pop 日本')],
      subGenreOptions: [subGenre('j-pop|idol', 'j-pop', 'Idol')],
    });

    expect(rows).toEqual([
      { ...blankRow, genre: 'J-Pop 日本' },
      { ...blankRow, genre: 'J-Pop 日本', subGenre: 'Idol' },
    ]);
    expect(staleIds).toEqual({
      ...nothingToDelete,
      genres: ['j-pop'],
      subGenres: ['j-pop|idol'],
    });
  });

  it('relinks a sub-genre before its old genre is deleted', () => {
    const { rows, staleIds } = planCatalogRepair([], {
      ...emptyCatalog,
      genreOptions: [named('old-id', 'Rock')],
      subGenreOptions: [subGenre('rock|punk', 'old-id', 'Punk')],
    });

    expect(rows).toEqual([
      { ...blankRow, genre: 'Rock' },
      { ...blankRow, genre: 'Rock', subGenre: 'Punk' },
    ]);
    expect(staleIds).toEqual({ ...nothingToDelete, genres: ['old-id'] });
  });

  it('keeps an ID that another option still needs', () => {
    const { rows, staleIds } = planCatalogRepair(
      [performance({ genre: 'J-Pop', subGenre: 'Idol' })],
      {
        ...emptyCatalog,
        genreOptions: [named('j-pop', 'J-Pop 日本')],
        subGenreOptions: [subGenre('j-pop|idol', 'j-pop', 'Idol')],
      }
    );

    expect(rows).toEqual(
      expect.arrayContaining([
        { ...blankRow, genre: 'J-Pop' },
        { ...blankRow, genre: 'J-Pop', subGenre: 'Idol' },
        { ...blankRow, genre: 'J-Pop 日本' },
      ])
    );
    expect(staleIds).toEqual(nothingToDelete);
  });

  it('leaves entries it cannot rebuild', () => {
    expect(
      planCatalogRepair([performance({ venue: 'Fox Theatre' })], {
        ...emptyCatalog,
        venueOptions: [venue('old', 'Fox Theatre', '')],
        subGenreOptions: [subGenre('gone|idol', 'gone', 'Idol')],
        tagOptions: [named('blank', ' ')],
      })
    ).toEqual({ rows: [], staleIds: nothingToDelete });
  });
});

describe('repairCatalog', () => {
  const brokenCatalog = {
    ...emptyCatalog,
    venueOptions: [venue('|', '渋谷公会堂', '東京')],
    genreOptions: [named('j-pop', 'J-Pop 日本')],
    subGenreOptions: [subGenre('j-pop|idol', 'j-pop', 'Idol')],
    billingOptions: [named('dj', 'DJ 主演')],
    tagOptions: [named('best', 'Best 最高')],
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockSyncCatalogOptions.mockResolvedValue(undefined);
  });

  it('deletes old entries only after saving the new ones', async () => {
    let finishSaving!: () => void;
    mockSyncCatalogOptions.mockReturnValue(
      new Promise<void>((resolve) => {
        finishSaving = resolve;
      })
    );

    const repair = repairCatalog('user-1', [], brokenCatalog);
    expect(mockDeleteVenue).not.toHaveBeenCalled();

    finishSaving();
    await repair;

    expect(mockDeleteVenue).toHaveBeenCalledWith('user-1', '|');
    expect(mockDeleteSubGenre).toHaveBeenCalledWith('user-1', 'j-pop|idol');
    expect(mockDeleteGenre).toHaveBeenCalledWith('user-1', 'j-pop');
    expect(mockDeleteBilling).toHaveBeenCalledWith('user-1', 'dj');
    expect(mockDeleteTag).toHaveBeenCalledWith('user-1', 'best');
  });

  it('deletes nothing when saving fails', async () => {
    mockSyncCatalogOptions.mockRejectedValue(new Error('denied'));

    await expect(repairCatalog('user-1', [], brokenCatalog)).rejects.toThrow('denied');
    expect(mockDeleteVenue).not.toHaveBeenCalled();
    expect(mockDeleteGenre).not.toHaveBeenCalled();
  });

  it('writes nothing when the catalog is correct', async () => {
    await repairCatalog('user-1', [], emptyCatalog);

    expect(mockSyncCatalogOptions).not.toHaveBeenCalled();
  });
});
