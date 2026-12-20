import { performancesRepository } from '../../features/performances/repository/performancesRepository';

const mockSetDoc = jest.fn();
const mockBatchUpdate = jest.fn();
const mockBatchCommit = jest.fn();

jest.mock('../../features/auth/services/firebase', () => ({ db: {} }));

jest.mock('firebase/firestore', () => ({
  collection: (_db: unknown, ...path: string[]) => path.join('/'),
  doc: (parent: unknown, ...path: string[]) =>
    path.length > 0 ? path.join('/') : `${parent}/new-id`,
  serverTimestamp: () => 'server-time',
  setDoc: (...args: unknown[]) => mockSetDoc(...args),
  writeBatch: () => ({ update: mockBatchUpdate, commit: mockBatchCommit }),
}));

describe('performancesRepository', () => {
  beforeEach(() => jest.clearAllMocks());

  it('saves a 1998 show with a 1998 sort key', async () => {
    await performancesRepository.insert('user-1', {
      artist: 'Radiohead',
      venue: 'Radio City Music Hall',
      city: 'New York',
      date: '04-17-98',
      billing: 'Headliner',
      tags: [],
      genre: 'Rock',
      subGenre: 'Alternative Rock',
      showId: 'ok-computer-tour|04-17-98|radio-city-music-hall|new-york',
      showName: 'OK Computer Tour',
    });

    expect(mockSetDoc.mock.calls[0][1].dateSortKey).toBe('1998-04-17');
  });

  it('changes only the sort key and update time when correcting keys', async () => {
    await performancesRepository.updateDateSortKeys('user-1', [
      { id: 'p1', dateSortKey: '1998-04-17' },
    ]);

    expect(mockBatchUpdate.mock.calls).toEqual([
      [
        'users/user-1/performances/p1',
        { dateSortKey: '1998-04-17', updatedAt: 'server-time' },
      ],
    ]);
    expect(mockBatchCommit).toHaveBeenCalledTimes(1);
  });
});
