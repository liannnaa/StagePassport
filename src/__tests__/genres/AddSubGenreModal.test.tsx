import React from 'react';
import { Alert } from 'react-native';
import { act, fireEvent, render, RenderAPI } from '@testing-library/react-native';
import AddSubGenreModal from '../../features/genres/components/AddSubGenreModal';

function fillAndSave(screen: RenderAPI, name: string) {
  fireEvent.changeText(screen.getByPlaceholderText('Sub-genre for Rock'), name);
  fireEvent.press(screen.getByText('Save'));
}

describe('AddSubGenreModal', () => {
  beforeEach(() => {
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('does not render when hidden', () => {
    const screen = render(
      <AddSubGenreModal genreName="Rock" visible={false} onClose={jest.fn()} onSave={jest.fn()} />
    );

    expect(screen.queryByText('Add Sub-Genre')).toBeNull();
  });

  it('renders initial sub-genre name when visible', () => {
    const screen = render(
      <AddSubGenreModal genreName="Rock" visible initialSubGenreName="Shoegaze" onClose={jest.fn()} onSave={jest.fn()} />
    );

    expect(screen.getByDisplayValue('Shoegaze')).toBeTruthy();
  });

  it('shows an error and keeps the text with a blank name', () => {
    const onSave = jest.fn();

    const screen = render(
      <AddSubGenreModal genreName="Rock" visible onClose={jest.fn()} onSave={onSave} />
    );

    fillAndSave(screen, '   ');

    expect(Alert.alert).toHaveBeenCalledWith('Missing required fields', 'Sub-genre name is required.');
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByPlaceholderText('Sub-genre for Rock').props.value).toBe('   ');
  });

  it('keeps the text while the sheet stays open after Save', () => {
    const screen = render(
      <AddSubGenreModal genreName="Rock" visible initialSubGenreName="Shoegaze" onClose={jest.fn()} onSave={jest.fn()} />
    );

    fillAndSave(screen, 'Indie Rock');

    expect(screen.getByPlaceholderText('Sub-genre for Rock').props.value).toBe('Indie Rock');
  });

  describe('while a save is running', () => {
    function renderWithPendingSave() {
      let finishSave = () => {};
      const onSave = jest.fn(
        () => new Promise<void>((resolve) => { finishSave = resolve; })
      );
      const props = { onClose: jest.fn(), onSave };
      const screen = render(<AddSubGenreModal genreName="Rock" visible {...props} />);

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

      screen.rerender(<AddSubGenreModal genreName="Rock" {...props} visible={false} />);
      screen.rerender(<AddSubGenreModal genreName="Rock" {...props} visible />);
      fillAndSave(screen, 'Indie Rock');

      expect(onSave).toHaveBeenCalledTimes(2);
    });
  });

  it('saves a trimmed name without an error', () => {
    const onSave = jest.fn();

    const screen = render(
      <AddSubGenreModal genreName="Rock" visible onClose={jest.fn()} onSave={onSave} />
    );

    fillAndSave(screen, '  Indie Rock  ');

    expect(onSave).toHaveBeenCalledWith('Indie Rock');
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it('restores the initial name when reopened', () => {
    const props = { initialSubGenreName: 'Shoegaze', onClose: jest.fn(), onSave: jest.fn() };
    const screen = render(<AddSubGenreModal genreName="Rock" visible {...props} />);

    fireEvent.changeText(screen.getByPlaceholderText('Sub-genre for Rock'), 'Indie Rock');
    screen.rerender(<AddSubGenreModal genreName="Rock" visible={false} {...props} />);
    screen.rerender(<AddSubGenreModal genreName="Rock" visible {...props} />);

    expect(screen.getByPlaceholderText('Sub-genre for Rock').props.value).toBe('Shoegaze');
  });

  it('calls onClose when cancelled', () => {
    const onClose = jest.fn();

    const screen = render(
      <AddSubGenreModal genreName="Rock" visible initialSubGenreName="Shoegaze" onClose={onClose} onSave={jest.fn()} />
    );

    fireEvent.press(screen.getByText('Cancel'));

    expect(onClose).toHaveBeenCalled();
  });
});
