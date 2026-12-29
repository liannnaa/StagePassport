import { deleteUserData } from '../../features/auth/services/userDataService';

const mockGetDocs = jest.fn();
const mockBatchDelete = jest.fn();
const mockBatchCommit = jest.fn();

jest.mock('../../features/auth/services/firebase', () => ({ db: {} }));

jest.mock('firebase/firestore', () => ({
  collection: (_db: unknown, ...path: string[]) => path.join('/'),
  getDocs: (...args: unknown[]) => mockGetDocs(...args),
  writeBatch: () => ({ delete: mockBatchDelete, commit: mockBatchCommit }),
}));

function docs(path: string, count: number) {
  return {
    docs: Array.from({ length: count }, (_, index) => ({
      ref: `${path}/${index}`,
    })),
  };
}

describe('deleteUserData', () => {
  beforeEach(() => jest.clearAllMocks());

  it('deletes every document in all six collections, performances first', async () => {
    mockGetDocs.mockImplementation(async (path: string) => docs(path, 1));

    await deleteUserData('user-1');

    expect(mockGetDocs.mock.calls.map(([path]) => path)).toEqual([
      'users/user-1/performances',
      'users/user-1/venues',
      'users/user-1/genres',
      'users/user-1/subGenres',
      'users/user-1/billings',
      'users/user-1/tags',
    ]);
    expect(mockBatchDelete).toHaveBeenCalledTimes(6);
    expect(mockBatchDelete).toHaveBeenCalledWith('users/user-1/tags/0');
  });

  it('splits 451 documents into two batches', async () => {
    mockGetDocs.mockImplementation(async (path: string) =>
      docs(path, path.endsWith('performances') ? 451 : 0)
    );

    await deleteUserData('user-1');

    expect(mockBatchDelete).toHaveBeenCalledTimes(451);
    expect(mockBatchCommit).toHaveBeenCalledTimes(2);
  });

  it('stops at the first failed batch', async () => {
    mockGetDocs.mockImplementation(async (path: string) => docs(path, 1));
    mockBatchCommit.mockRejectedValueOnce(new Error('unavailable'));

    await expect(deleteUserData('user-1')).rejects.toThrow('unavailable');
    expect(mockGetDocs).toHaveBeenCalledTimes(1);
  });
});
