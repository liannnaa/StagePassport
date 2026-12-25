import React from 'react';
import { Alert } from 'react-native';
import { act, fireEvent, render, RenderAPI } from '@testing-library/react-native';
import AddTagModal from '../../features/tags/components/AddTagModal';

function fillAndSave(screen: RenderAPI, name: string) {
  fireEvent.changeText(screen.getByPlaceholderText('Tag name'), name);
  fireEvent.press(screen.getByText('Save'));
}

describe('AddTagModal', () => {
  beforeEach(() => {
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('does not render when hidden', () => {
    const screen = render(
      <AddTagModal visible={false} onClose={jest.fn()} onSave={jest.fn()} />
    );

    expect(screen.queryByText('Add Tag')).toBeNull();
  });

  it('renders initial tag name when visible', () => {
    const screen = render(
      <AddTagModal
        visible
        initialTagName="Favorite"
        onClose={jest.fn()}
        onSave={jest.fn()}
      />
    );

    expect(screen.getByDisplayValue('Favorite')).toBeTruthy();
  });

  it('shows an error and keeps the text with a blank name', () => {
    const onSave = jest.fn();

    const screen = render(
      <AddTagModal visible onClose={jest.fn()} onSave={onSave} />
    );

    fillAndSave(screen, '   ');

    expect(Alert.alert).toHaveBeenCalledWith('Missing required fields', 'Tag name is required.');
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByPlaceholderText('Tag name').props.value).toBe('   ');
  });

  it('keeps the text while the sheet stays open after Save', () => {
    const screen = render(
      <AddTagModal visible initialTagName="Favorite" onClose={jest.fn()} onSave={jest.fn()} />
    );

    fillAndSave(screen, 'Outdoor');

    expect(screen.getByPlaceholderText('Tag name').props.value).toBe('Outdoor');
  });

  describe('while a save is running', () => {
    function renderWithPendingSave() {
      let finishSave = () => {};
      const onSave = jest.fn(
        () => new Promise<void>((resolve) => { finishSave = resolve; })
      );
      const props = { onClose: jest.fn(), onSave };
      const screen = render(<AddTagModal visible {...props} />);

      fillAndSave(screen, 'Outdoor');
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

      screen.rerender(<AddTagModal {...props} visible={false} />);
      screen.rerender(<AddTagModal {...props} visible />);
      fillAndSave(screen, 'Outdoor');

      expect(onSave).toHaveBeenCalledTimes(2);
    });
  });

  it('saves a trimmed name without an error', () => {
    const onSave = jest.fn();

    const screen = render(
      <AddTagModal visible onClose={jest.fn()} onSave={onSave} />
    );

    fillAndSave(screen, '  Outdoor  ');

    expect(onSave).toHaveBeenCalledWith('Outdoor');
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it('restores the initial name when reopened', () => {
    const props = { initialTagName: 'Favorite', onClose: jest.fn(), onSave: jest.fn() };
    const screen = render(<AddTagModal visible {...props} />);

    fireEvent.changeText(screen.getByPlaceholderText('Tag name'), 'Outdoor');
    screen.rerender(<AddTagModal visible={false} {...props} />);
    screen.rerender(<AddTagModal visible {...props} />);

    expect(screen.getByPlaceholderText('Tag name').props.value).toBe('Favorite');
  });

  it('calls onClose when cancelled', () => {
    const onClose = jest.fn();

    const screen = render(
      <AddTagModal visible initialTagName="Favorite" onClose={onClose} onSave={jest.fn()} />
    );

    fireEvent.press(screen.getByText('Cancel'));

    expect(onClose).toHaveBeenCalled();
  });
});
