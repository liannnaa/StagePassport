import React from 'react';
import { Alert } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import DeleteAccountModal from '../../features/settings/components/DeleteAccountModal';

describe('DeleteAccountModal', () => {
  beforeEach(() => {
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  function renderWithPendingDelete() {
    let finishDelete = () => {};
    const onDelete = jest.fn(
      () => new Promise<void>((resolve) => { finishDelete = resolve; })
    );
    const onClose = jest.fn();
    const screen = render(
      <DeleteAccountModal visible onClose={onClose} onDelete={onDelete} />
    );

    fireEvent.changeText(screen.getByPlaceholderText('Password'), 'secret');
    fireEvent.press(screen.getByText('Delete'));

    return { screen, onDelete, onClose, finishDelete: () => finishDelete() };
  }

  it('ignores another Delete until it finishes', async () => {
    const { screen, onDelete, finishDelete } = renderWithPendingDelete();

    fireEvent.press(screen.getByText('Delete'));
    expect(onDelete).toHaveBeenCalledTimes(1);

    await act(async () => { finishDelete(); });
    expect(screen.getByPlaceholderText('Password')).toBeTruthy();

    fireEvent.press(screen.getByText('Delete'));
    expect(onDelete).toHaveBeenCalledTimes(2);
  });

  it('ignores Cancel until the delete finishes', async () => {
    const { screen, onClose, finishDelete } = renderWithPendingDelete();

    fireEvent.press(screen.getByText('Cancel'));
    expect(onClose).not.toHaveBeenCalled();

    await act(async () => { finishDelete(); });
    fireEvent.press(screen.getByText('Cancel'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
