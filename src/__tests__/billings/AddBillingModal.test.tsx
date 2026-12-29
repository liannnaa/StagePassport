import React from 'react';
import { Alert } from 'react-native';
import { act, fireEvent, render, RenderAPI } from '@testing-library/react-native';
import AddBillingModal from '../../features/billings/components/AddBillingModal';

function fillAndSave(screen: RenderAPI, name: string) {
  fireEvent.changeText(screen.getByPlaceholderText('Billing name'), name);
  fireEvent.press(screen.getByText('Save'));
}

describe('AddBillingModal', () => {
  beforeEach(() => {
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('does not render when hidden', () => {
    const screen = render(
      <AddBillingModal visible={false} onClose={jest.fn()} onSave={jest.fn()} />
    );

    expect(screen.queryByText('Add Billing')).toBeNull();
  });

  it('renders initial billing name when visible', () => {
    const screen = render(
      <AddBillingModal visible initialBillingName="Headliner" onClose={jest.fn()} onSave={jest.fn()} />
    );

    expect(screen.getByDisplayValue('Headliner')).toBeTruthy();
  });

  it('shows an error and keeps the text with a blank name', () => {
    const onSave = jest.fn();

    const screen = render(
      <AddBillingModal visible onClose={jest.fn()} onSave={onSave} />
    );

    fillAndSave(screen, '   ');

    expect(Alert.alert).toHaveBeenCalledWith('Missing required fields', 'Billing name is required.');
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByPlaceholderText('Billing name').props.value).toBe('   ');
  });

  it('keeps the text while the sheet stays open after Save', () => {
    const screen = render(
      <AddBillingModal visible initialBillingName="Headliner" onClose={jest.fn()} onSave={jest.fn()} />
    );

    fillAndSave(screen, 'Opener');

    expect(screen.getByPlaceholderText('Billing name').props.value).toBe('Opener');
  });

  describe('while a save is running', () => {
    function renderWithPendingSave() {
      let finishSave = () => {};
      const onSave = jest.fn(
        () => new Promise<void>((resolve) => { finishSave = resolve; })
      );
      const props = { onClose: jest.fn(), onSave };
      const screen = render(<AddBillingModal visible {...props} />);

      fillAndSave(screen, 'Opener');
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

      screen.rerender(<AddBillingModal {...props} visible={false} />);
      screen.rerender(<AddBillingModal {...props} visible />);
      fillAndSave(screen, 'Opener');

      expect(onSave).toHaveBeenCalledTimes(2);
    });
  });

  it('saves a trimmed name without an error', () => {
    const onSave = jest.fn();

    const screen = render(
      <AddBillingModal visible onClose={jest.fn()} onSave={onSave} />
    );

    fillAndSave(screen, '  Opener  ');

    expect(onSave).toHaveBeenCalledWith('Opener');
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it('restores the initial name when reopened', () => {
    const props = { initialBillingName: 'Headliner', onClose: jest.fn(), onSave: jest.fn() };
    const screen = render(<AddBillingModal visible {...props} />);

    fireEvent.changeText(screen.getByPlaceholderText('Billing name'), 'Opener');
    screen.rerender(<AddBillingModal visible={false} {...props} />);
    screen.rerender(<AddBillingModal visible {...props} />);

    expect(screen.getByPlaceholderText('Billing name').props.value).toBe('Headliner');
  });

  it('calls onClose when cancelled', () => {
    const onClose = jest.fn();

    const screen = render(
      <AddBillingModal visible initialBillingName="Headliner" onClose={onClose} onSave={jest.fn()} />
    );

    fireEvent.press(screen.getByText('Cancel'));

    expect(onClose).toHaveBeenCalled();
  });
});
