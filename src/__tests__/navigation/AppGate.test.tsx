import React from 'react';
import { ActivityIndicator, Text } from 'react-native';
import { render } from '@testing-library/react-native';
import AppGate from '../../navigation/AppGate';

const mockUseAuth = jest.fn();

jest.mock('../../features/auth/context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

jest.mock('../../features/auth/screens/AuthScreen', () => {
  const { Text: MockText } = require('react-native');
  return () => <MockText>Login screen</MockText>;
});

function renderGate(auth: {
  cachedUid: string | null;
  isInitializing: boolean;
  isAuthenticated: boolean;
}) {
  mockUseAuth.mockReturnValue(auth);

  return render(
    <AppGate>
      <Text>App</Text>
    </AppGate>
  );
}

describe('AppGate', () => {
  it('shows a spinner while the login restores without a cache', () => {
    const screen = renderGate({
      cachedUid: null,
      isInitializing: true,
      isAuthenticated: false,
    });

    expect(screen.UNSAFE_getByType(ActivityIndicator)).toBeTruthy();
    expect(screen.queryByText('App')).toBeNull();
  });

  it('shows the app from a cached session while the login restores', () => {
    const screen = renderGate({
      cachedUid: 'user-1',
      isInitializing: true,
      isAuthenticated: false,
    });

    expect(screen.getByText('App')).toBeTruthy();
  });

  it('keeps the app on screen while a confirmed session is being saved', () => {
    const screen = renderGate({
      cachedUid: null,
      isInitializing: true,
      isAuthenticated: true,
    });

    expect(screen.getByText('App')).toBeTruthy();
  });

  it('shows the login screen when there is no session', () => {
    const screen = renderGate({
      cachedUid: null,
      isInitializing: false,
      isAuthenticated: false,
    });

    expect(screen.getByText('Login screen')).toBeTruthy();
    expect(screen.queryByText('App')).toBeNull();
  });
});
