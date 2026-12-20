import React from 'react';
import Constants from 'expo-constants';
import { render } from '@testing-library/react-native';
import SettingsScreen from '../../features/settings/screens/SettingsScreen';

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { extra: {} } },
}));

jest.mock('../../features/auth/context/AuthContext', () => ({
  useAuth: () => ({ logOut: jest.fn() }),
}));

jest.mock('../../components/ScreenContainer', () => {
  return function MockScreenContainer({
    children,
  }: {
    children: React.ReactNode;
  }) {
    return children;
  };
});

function renderWithExtra(extra: Record<string, string>) {
  Constants.expoConfig!.extra = extra;

  return render(<SettingsScreen navigation={{}} />);
}

describe('SettingsScreen', () => {
  it('shows the Firebase project in development', () => {
    const { getByText } = renderWithExtra({
      appEnv: 'development',
      firebaseProjectId: 'some-development-project',
    });

    expect(
      getByText('Firebase project: some-development-project')
    ).toBeTruthy();
  });

  it('hides the Firebase project in production', () => {
    const { getByText, queryByText } = renderWithExtra({
      appEnv: 'production',
      firebaseProjectId: 'stage-passport',
    });

    expect(getByText('Log Out')).toBeTruthy();
    expect(queryByText(/Firebase project/)).toBeNull();
  });
});
