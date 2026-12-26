import {
  deleteAccount,
  DeleteAccountTimeoutError,
} from '../../features/auth/services/authService';

const calls: string[] = [];
const mockReauthenticate = jest.fn();
const mockDeleteUser = jest.fn();
const mockDeleteUserData = jest.fn();
const mockClearStoredSession = jest.fn();
const mockAuth: { currentUser: unknown } = { currentUser: null };

jest.mock('firebase/auth', () => ({
  EmailAuthProvider: {
    credential: (email: string, password: string) => ({ email, password }),
  },
  reauthenticateWithCredential: (...args: unknown[]) => mockReauthenticate(...args),
  deleteUser: (...args: unknown[]) => mockDeleteUser(...args),
}));

jest.mock('../../features/auth/services/firebase', () => ({
  get auth() {
    return mockAuth;
  },
}));

jest.mock('../../features/auth/services/userDataService', () => ({
  deleteUserData: (...args: unknown[]) => mockDeleteUserData(...args),
}));

jest.mock('../../features/auth/services/secureSession', () => ({
  clearStoredSession: () => mockClearStoredSession(),
  saveStoredSession: jest.fn(),
}));

const user = { uid: 'user-1', email: 'test@example.com' };

describe('deleteAccount', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    calls.length = 0;
    mockAuth.currentUser = user;
    mockReauthenticate.mockImplementation(async () => calls.push('reauth'));
    mockDeleteUserData.mockImplementation(async () => calls.push('data'));
    mockDeleteUser.mockImplementation(async () => calls.push('login'));
    mockClearStoredSession.mockImplementation(async () => calls.push('session'));
  });

  afterEach(() => jest.useRealTimers());

  it('checks the password, deletes the data, then the login, then the session', async () => {
    await deleteAccount('secret');

    expect(calls).toEqual(['reauth', 'data', 'login', 'session']);
    expect(mockReauthenticate).toHaveBeenCalledWith(user, {
      email: 'test@example.com',
      password: 'secret',
    });
    expect(mockDeleteUserData).toHaveBeenCalledWith('user-1');
    expect(mockDeleteUser).toHaveBeenCalledWith(user);
  });

  it('deletes nothing when the password is wrong', async () => {
    mockReauthenticate.mockRejectedValue({ code: 'auth/invalid-credential' });

    await expect(deleteAccount('wrong')).rejects.toEqual({
      code: 'auth/invalid-credential',
    });
    expect(mockDeleteUserData).not.toHaveBeenCalled();
    expect(mockDeleteUser).not.toHaveBeenCalled();
    expect(mockClearStoredSession).not.toHaveBeenCalled();
  });

  it('keeps the login when deleting data fails partway', async () => {
    mockDeleteUserData.mockRejectedValue(new Error('unavailable'));

    await expect(deleteAccount('secret')).rejects.toThrow('unavailable');
    expect(mockDeleteUser).not.toHaveBeenCalled();
    expect(mockClearStoredSession).not.toHaveBeenCalled();
  });

  it('keeps the login when deleting data takes longer than 30 seconds', async () => {
    jest.useFakeTimers();
    mockDeleteUserData.mockReturnValue(new Promise(() => {}));

    const result = deleteAccount('secret');
    const assertion = expect(result).rejects.toBeInstanceOf(
      DeleteAccountTimeoutError
    );
    await jest.advanceTimersByTimeAsync(30000);

    await assertion;
    expect(mockDeleteUser).not.toHaveBeenCalled();
  });

  it('succeeds once the login is deleted, even if clearing the session fails', async () => {
    mockClearStoredSession.mockRejectedValue(new Error('keychain'));

    await expect(deleteAccount('secret')).resolves.toBeUndefined();
    expect(mockDeleteUser).toHaveBeenCalledWith(user);
  });

  it('refuses when no one is signed in', async () => {
    mockAuth.currentUser = null;

    await expect(deleteAccount('secret')).rejects.toThrow(
      'No signed-in account to delete.'
    );
    expect(mockReauthenticate).not.toHaveBeenCalled();
  });
});
