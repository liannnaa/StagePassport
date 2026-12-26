import React from 'react';
import { Alert, AlertButton, StyleSheet } from 'react-native';
import Constants from 'expo-constants';
import { act, fireEvent, render } from '@testing-library/react-native';
import SettingsScreen from '../../features/settings/screens/SettingsScreen';

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { extra: {} } },
}));

const mockDeleteAccount = jest.fn();

jest.mock('../../features/auth/context/AuthContext', () => ({
  useAuth: () => ({ logOut: jest.fn(), deleteAccount: mockDeleteAccount }),
}));

jest.mock('../../features/auth/services/authService', () => {
  class DeleteAccountTimeoutError extends Error {}
  return { DeleteAccountTimeoutError };
});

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

describe('SettingsScreen delete account', () => {
  let alertSpy: jest.SpyInstance;

  beforeEach(() => {
    mockDeleteAccount.mockReset();
    alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  function pressAlertButton(text: string) {
    const buttons = alertSpy.mock.calls.at(-1)[2] as AlertButton[];
    act(() => {
      buttons.find((button) => button.text === text)?.onPress?.();
    });
  }

  function openPasswordSheet() {
    const screen = renderWithExtra({ appEnv: 'production' });

    fireEvent.press(screen.getByText('Delete Account'));
    expect(alertSpy).toHaveBeenLastCalledWith(
      'Delete account',
      expect.stringContaining("can't be undone"),
      expect.any(Array)
    );
    pressAlertButton('Continue');

    expect(
      StyleSheet.flatten(screen.getByText('Delete').props.style).color
    ).toBe('#E91429');

    return screen;
  }

  async function deleteWith(
    screen: ReturnType<typeof render>,
    password: string
  ) {
    fireEvent.changeText(screen.getByPlaceholderText('Password'), password);
    await act(async () => {
      fireEvent.press(screen.getByText('Delete'));
    });
  }

  it('changes nothing when canceled at the warning', () => {
    const screen = renderWithExtra({ appEnv: 'production' });

    fireEvent.press(screen.getByText('Delete Account'));
    pressAlertButton('Cancel');

    expect(screen.queryByPlaceholderText('Password')).toBeNull();
    expect(mockDeleteAccount).not.toHaveBeenCalled();
  });

  it('changes nothing when the password sheet is canceled', () => {
    const screen = openPasswordSheet();

    fireEvent.changeText(screen.getByPlaceholderText('Password'), 'secret');
    fireEvent.press(screen.getByText('Cancel'));

    expect(screen.queryByPlaceholderText('Password')).toBeNull();
    expect(mockDeleteAccount).not.toHaveBeenCalled();
  });

  it('asks for a password before deleting', async () => {
    const screen = openPasswordSheet();

    await deleteWith(screen, '');

    expect(alertSpy).toHaveBeenLastCalledWith(
      'Missing required fields',
      'Password is required.'
    );
    expect(mockDeleteAccount).not.toHaveBeenCalled();
  });

  it('deletes the account with the password', async () => {
    mockDeleteAccount.mockResolvedValue(undefined);
    const screen = openPasswordSheet();

    await deleteWith(screen, 'secret');

    expect(mockDeleteAccount).toHaveBeenCalledWith('secret');
    expect(alertSpy).toHaveBeenCalledTimes(1);
  });

  it('says the password is wrong and keeps the sheet open', async () => {
    mockDeleteAccount.mockRejectedValue({ code: 'auth/invalid-credential' });
    const screen = openPasswordSheet();

    await deleteWith(screen, 'wrong');

    expect(alertSpy).toHaveBeenLastCalledWith(
      'Incorrect password',
      'The password you entered is incorrect.'
    );
    expect(screen.getByPlaceholderText('Password')).toBeTruthy();
  });

  it('says nothing was deleted when there is no connection', async () => {
    mockDeleteAccount.mockRejectedValue({ code: 'auth/network-request-failed' });
    const screen = openPasswordSheet();

    await deleteWith(screen, 'secret');

    expect(alertSpy).toHaveBeenLastCalledWith(
      'No connection',
      'Nothing was deleted. Check your connection and try again.'
    );
  });

  it('says to check the connection when deleting data times out', async () => {
    const { DeleteAccountTimeoutError } = jest.requireMock(
      '../../features/auth/services/authService'
    );
    mockDeleteAccount.mockRejectedValue(new DeleteAccountTimeoutError());
    const screen = openPasswordSheet();

    await deleteWith(screen, 'secret');

    expect(alertSpy).toHaveBeenLastCalledWith(
      "Couldn't finish deleting",
      "Check your connection and try again. Your account wasn't deleted, so you can retry."
    );
  });

  it('offers a retry after a failure partway and can retry', async () => {
    mockDeleteAccount
      .mockRejectedValueOnce(new Error('unavailable'))
      .mockResolvedValueOnce(undefined);
    const screen = openPasswordSheet();

    await deleteWith(screen, 'secret');

    expect(alertSpy).toHaveBeenLastCalledWith(
      "Couldn't finish deleting",
      "Something went wrong. Your account wasn't deleted, so you can try again."
    );

    await act(async () => {
      fireEvent.press(screen.getByText('Delete'));
    });

    expect(mockDeleteAccount).toHaveBeenCalledTimes(2);
  });
});
