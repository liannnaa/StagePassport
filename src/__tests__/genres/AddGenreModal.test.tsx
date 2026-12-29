import React from 'react';
import { Alert } from 'react-native';
import { act, fireEvent, render, RenderAPI } from '@testing-library/react-native';
import AddGenreModal from '../../features/genres/components/AddGenreModal';

function fillAndSave(screen: RenderAPI, name: string) {
  fireEvent.changeText(screen.getByPlaceholderText('Genre name'), name);
  fireEvent.press(screen.getByText('Save'));
}

describe('AddGenreModal', () => {
  beforeEach(() => {
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('does not render when hidden', () => {
    const screen = render(
      <AddGenreModal visible={false} onClose={jest.fn()} onSave={jest.fn()} />
    );

    expect(screen.queryByText('Add Genre')).toBeNull();
  });

  it('renders initial genre name when visible', () => {
    const screen = render(
      <AddGenreModal visible initialGenreName="Rock" onClose={jest.fn()} onSave={jest.fn()} />
    );

    expect(screen.getByDisplayValue('Rock')).toBeTruthy();
  });

  it('shows an error and keeps the text with a blank name', () => {
    const onSave = jest.fn();

    const screen = render(
      <AddGenreModal visible onClose={jest.fn()} onSave={onSave} />
    );

    fillAndSave(screen, '   ');

    expect(Alert.alert).toHaveBeenCalledWith('Missing required fields', 'Genre name is required.');
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByPlaceholderText('Genre name').props.value).toBe('   ');
  });

  it('keeps the text while the sheet stays open after Save', () => {
    const screen = render(
      <AddGenreModal visible initialGenreName="Rock" onClose={jest.fn()} onSave={jest.fn()} />
    );

    fillAndSave(screen, 'Indie Rock');

    expect(screen.getByPlaceholderText('Genre name').props.value).toBe('Indie Rock');
  });

  describe('while a save is running', () => {
    function renderWithPendingSave() {
      let finishSave = () => {};
      const onSave = jest.fn(
        () => new Promise<void>((resolve) => { finishSave = resolve; })
      );
      const props = { onClose: jest.fn(), onSave };
      const screen = render(<AddGenreModal visible {...props} />);

      fillAndSave(screen, 'Indie Rock');
      return { screen, props, onSave, finishSave: () => finishSave() };
    }

    it('ignores another Save until it finishes', async () => {
      const { screen, onSave, finishSave } = renderWithPendingSave();

      fireEvent.press(screen.getByText('Save'));
      expect(onSave).toHaveBeenCalledTimes(1);

      await act(async () => { finishSave(); });
      fireEvent.press(screen.getByText('Save'));
      expect(onSave).toHaveBeenCalledTimes(2);
    });

    it('allows Save again after the sheet is reopened', () => {
      const { screen, props, onSave } = renderWithPendingSave();

      screen.rerender(<AddGenreModal {...props} visible={false} />);
      screen.rerender(<AddGenreModal {...props} visible />);
      fillAndSave(screen, 'Indie Rock');

      expect(onSave).toHaveBeenCalledTimes(2);
    });
  });

  it('saves a trimmed name without an error', () => {
    const onSave = jest.fn();

    const screen = render(
      <AddGenreModal visible onClose={jest.fn()} onSave={onSave} />
    );

    fillAndSave(screen, '  Indie Rock  ');

    expect(onSave).toHaveBeenCalledWith('Indie Rock');
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it('restores the initial name when reopened', () => {
    const props = { initialGenreName: 'Rock', onClose: jest.fn(), onSave: jest.fn() };
    const screen = render(<AddGenreModal visible {...props} />);

    fireEvent.changeText(screen.getByPlaceholderText('Genre name'), 'Indie Rock');
    screen.rerender(<AddGenreModal visible={false} {...props} />);
    screen.rerender(<AddGenreModal visible {...props} />);

    expect(screen.getByPlaceholderText('Genre name').props.value).toBe('Rock');
  });

  it('calls onClose when cancelled', () => {
    const onClose = jest.fn();

    const screen = render(
      <AddGenreModal visible initialGenreName="Rock" onClose={onClose} onSave={jest.fn()} />
    );

    fireEvent.press(screen.getByText('Cancel'));

    expect(onClose).toHaveBeenCalled();
  });
});
