import React from 'react';
import { Alert } from 'react-native';
import { act, fireEvent, render, RenderAPI } from '@testing-library/react-native';
import AddVenueModal from '../../features/venues/components/AddVenueModal';

function fillAndSave(screen: RenderAPI, name: string, city: string) {
  fireEvent.changeText(screen.getByPlaceholderText('Venue name'), name);
  fireEvent.changeText(screen.getByPlaceholderText('City'), city);
  fireEvent.press(screen.getByText('Save'));
}

describe('AddVenueModal', () => {
  beforeEach(() => {
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([
    ['name', '   ', 'Queens', 'Venue name is required.'],
    ['city', 'Forest Hills Stadium', '   ', 'City is required.'],
    ['name and city', '   ', '   ', 'Venue name and city are required.'],
  ])('shows an error and keeps the text with a blank %s', (_, name, city, message) => {
    const onSave = jest.fn();

    const screen = render(
      <AddVenueModal visible onClose={jest.fn()} onSave={onSave} />
    );

    fillAndSave(screen, name, city);

    expect(Alert.alert).toHaveBeenCalledWith('Missing required fields', message);
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByPlaceholderText('Venue name').props.value).toBe(name);
    expect(screen.getByPlaceholderText('City').props.value).toBe(city);
  });

  it('keeps the text while the sheet stays open after Save', () => {
    const screen = render(
      <AddVenueModal visible onClose={jest.fn()} onSave={jest.fn()} />
    );

    fillAndSave(screen, 'Forest Hills Stadium', 'Queens');

    expect(screen.getByPlaceholderText('Venue name').props.value).toBe('Forest Hills Stadium');
    expect(screen.getByPlaceholderText('City').props.value).toBe('Queens');
  });

  describe('while a save is running', () => {
    function renderWithPendingSave() {
      let finishSave = () => {};
      const onSave = jest.fn(
        () => new Promise<void>((resolve) => { finishSave = resolve; })
      );
      const props = { onClose: jest.fn(), onSave };
      const screen = render(<AddVenueModal visible {...props} />);

      fillAndSave(screen, 'Forest Hills Stadium', 'Queens');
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

      screen.rerender(<AddVenueModal {...props} visible={false} />);
      screen.rerender(<AddVenueModal {...props} visible />);
      fillAndSave(screen, 'Forest Hills Stadium', 'Queens');

      expect(onSave).toHaveBeenCalledTimes(2);
    });
  });

  it('saves a trimmed name and city without an error', () => {
    const onSave = jest.fn();

    const screen = render(
      <AddVenueModal visible onClose={jest.fn()} onSave={onSave} />
    );

    fillAndSave(screen, '  Forest Hills Stadium  ', '  Queens  ');

    expect(onSave).toHaveBeenCalledWith('Forest Hills Stadium', 'Queens');
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it('clears the last venue when reopened', () => {
    const props = { onClose: jest.fn(), onSave: jest.fn() };
    const screen = render(<AddVenueModal visible {...props} />);

    fireEvent.changeText(screen.getByPlaceholderText('Venue name'), 'Forest Hills Stadium');
    fireEvent.changeText(screen.getByPlaceholderText('City'), 'Queens');
    screen.rerender(<AddVenueModal visible={false} {...props} />);
    screen.rerender(<AddVenueModal visible {...props} />);

    expect(screen.getByPlaceholderText('Venue name').props.value).toBe('');
    expect(screen.getByPlaceholderText('City').props.value).toBe('');
  });
});
