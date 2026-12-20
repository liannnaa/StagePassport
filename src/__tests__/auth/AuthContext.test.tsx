import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render } from '@testing-library/react-native';
import { AuthProvider, useAuth } from '../../features/auth/context/AuthContext';

const mockOnAuthStateChanged = jest.fn();
const mockGetStoredSession = jest.fn();
const mockSaveStoredSession = jest.fn();
const mockClearStoredSession = jest.fn();

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('firebase/auth', () => ({
  onAuthStateChanged: (...args: any[]) => mockOnAuthStateChanged(...args),
}));

jest.mock('../../features/auth/services/firebase', () => ({ auth: {} }));

jest.mock('../../features/auth/services/authService', () => ({}));

jest.mock('../../features/auth/services/secureSession', () => ({
  getStoredSession: () => mockGetStoredSession(),
  saveStoredSession: (...args: any[]) => mockSaveStoredSession(...args),
  clearStoredSession: () => mockClearStoredSession(),
}));

const CACHE_KEY = 'stagepassport.cache.v1.user-1.performances';
const session = { uid: 'user-1', email: 'test@example.com' };

let latest: ReturnType<typeof useAuth>;

function Consumer() {
  latest = useAuth();
  return null;
}

async function renderAuth() {
  render(
    <AuthProvider>
      <Consumer />
    </AuthProvider>
  );
  await act(async () => {});
}

function emitUser(user: typeof session | null) {
  return act(async () => mockOnAuthStateChanged.mock.lastCall![1](user));
}

describe('AuthContext', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    mockOnAuthStateChanged.mockReturnValue(jest.fn());
    mockGetStoredSession.mockResolvedValue(session);
    mockSaveStoredSession.mockResolvedValue(undefined);
    mockClearStoredSession.mockResolvedValue(undefined);
  });

  it('exposes the stored uid while Firebase restores the login', async () => {
    await AsyncStorage.setItem(CACHE_KEY, '[]');
    await renderAuth();

    expect(latest.cachedUid).toBe('user-1');
    expect(latest.user).toBeNull();
    expect(latest.isAuthenticated).toBe(false);
  });

  it('keeps waiting when a reinstall left a session but no cache', async () => {
    await renderAuth();

    expect(latest.cachedUid).toBeNull();
    expect(latest.isInitializing).toBe(true);
  });

  it('keeps waiting when the stored session cannot be read', async () => {
    mockGetStoredSession.mockRejectedValue(new Error('keychain unavailable'));
    await renderAuth();

    expect(latest.cachedUid).toBeNull();
    expect(latest.isInitializing).toBe(true);
  });

  it('switches to the Firebase user and keeps the cache', async () => {
    await AsyncStorage.setItem(CACHE_KEY, '[]');
    await renderAuth();
    await emitUser(session);

    expect(latest.user).toBe(session);
    expect(latest.cachedUid).toBeNull();
    expect(await AsyncStorage.getItem(CACHE_KEY)).toBe('[]');
  });

  it('clears the session and cache when there is no user', async () => {
    await AsyncStorage.setItem(CACHE_KEY, '[]');
    await renderAuth();
    await emitUser(null);

    expect(latest.cachedUid).toBeNull();
    expect(latest.isInitializing).toBe(false);
    expect(mockClearStoredSession).toHaveBeenCalled();
    expect(await AsyncStorage.getItem(CACHE_KEY)).toBeNull();
  });

  it('ignores a stored session that loads after Firebase reports no user', async () => {
    let finishSession!: (value: typeof session) => void;

    await AsyncStorage.setItem(CACHE_KEY, '[]');
    mockClearStoredSession.mockReturnValue(new Promise(() => {}));
    mockGetStoredSession.mockReturnValue(
      new Promise((resolve) => {
        finishSession = resolve;
      })
    );

    await renderAuth();
    await act(async () => {
      mockOnAuthStateChanged.mock.lastCall![1](null);
    });
    await act(async () => finishSession(session));

    expect(latest.cachedUid).toBeNull();
  });
});
