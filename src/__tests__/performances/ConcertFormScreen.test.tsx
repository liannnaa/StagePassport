import React from 'react';
import { Alert } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import ConcertFormScreen from '../../features/performances/screens/ConcertFormScreen';

const mockUsePerformances = jest.fn();
const mockUpdateConcertPerformances = jest.fn();
const mockSyncGenresForArtist = jest.fn();
const navigation = {
  canGoBack: () => true,
  goBack: jest.fn(),
  navigate: jest.fn(),
};

jest.mock('../../features/performances/context/PerformancesContext', () => ({
  usePerformances: () => mockUsePerformances(),
}));

jest.mock('../../features/catalog/hooks/useDirectCatalogAdd', () => ({
  useDirectCatalogAdd: () => ({ addDirectly: jest.fn() }),
}));

jest.mock('@react-native-community/datetimepicker', () => () => null);

jest.mock('../../components/ScreenContainer', () => {
  const React = require('react');
  return ({ children }: any) => React.createElement(React.Fragment, null, children);
});

jest.mock('../../components/AppScrollView', () => {
  const React = require('react');
  return ({ children }: any) => React.createElement(React.Fragment, null, children);
});

jest.mock('../../components/TopSheetModal', () => () => null);
jest.mock('../../features/venues/components/AddVenueModal', () => () => null);
jest.mock('../../features/billings/components/AddBillingModal', () => () => null);
jest.mock('../../features/tags/components/AddTagModal', () => () => null);
jest.mock('../../features/tags/components/TagMultiSelectField', () => () => null);
jest.mock('../../features/genres/components/AddGenreModal', () => () => null);
jest.mock('../../features/genres/components/AddSubGenreModal', () => () => null);

jest.mock('../../features/catalog/components/SearchablePickerField', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return ({ label, selectedLabel, options, onSelect }: any) =>
    React.createElement(
      Text,
      { testID: label, onPress: () => onSelect(options[0]) },
      selectedLabel
    );
});

const showId = 'atlanta-show|04-21-26|fox-theatre|atlanta';

const foxPerformance = {
  id: 'p1',
  artist: 'Faye Webster',
  showName: 'Atlanta Show',
  venue: 'Fox Theatre',
  city: 'Atlanta',
  date: '04-21-26',
  billing: '',
  tags: [],
  genre: '',
  subGenre: '',
  showId,
};

function mockConcert(performances: unknown[]) {
  mockUsePerformances.mockReturnValue({
    venueOptions: [],
    genreOptions: [{ id: 'indie', name: 'Indie', normalizedName: 'indie' }],
    billingOptions: [],
    tagOptions: [],
    getSubGenreOptionsByGenreId: () => [],
    getPerformancesByShowId: () => performances,
    updateConcertPerformances: mockUpdateConcertPerformances,
    syncGenresForArtist: mockSyncGenresForArtist,
  });
}

function tree() {
  return (
    <ConcertFormScreen
      route={{ key: '1', name: 'ConcertForm', params: { mode: 'edit', showId } } as any}
      navigation={navigation as any}
    />
  );
}

describe('ConcertFormScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUpdateConcertPerformances.mockResolvedValue(undefined);
  });

  it('keeps the concert venue when the first performance has none', async () => {
    mockConcert([
      { ...foxPerformance, id: 'p0', artist: 'Lomelda', venue: '', city: '' },
      foxPerformance,
    ]);
    const screen = render(tree());

    await act(async () => {
      fireEvent.press(screen.getByText('Save Changes'));
    });

    expect(mockUpdateConcertPerformances).toHaveBeenCalledWith(
      showId,
      expect.objectContaining({
        shared: expect.objectContaining({ venue: 'Fox Theatre', city: 'Atlanta' }),
      })
    );
  });

  it('keeps the form on screen when saving changes the show id', async () => {
    let finishSave!: () => void;
    mockUpdateConcertPerformances.mockReturnValue(
      new Promise<void>((resolve) => {
        finishSave = resolve;
      })
    );
    mockConcert([foxPerformance]);
    const screen = render(tree());

    await act(async () => {
      fireEvent.press(screen.getByText('Save Changes'));
    });
    mockConcert([]);
    screen.rerender(tree());

    expect(screen.queryByText('Concert not found.')).toBeNull();
    expect(screen.getByDisplayValue('Atlanta Show')).toBeTruthy();
    expect(screen.getByText('Fox Theatre • Atlanta')).toBeTruthy();

    await act(async () => finishSave());

    expect(navigation.goBack).toHaveBeenCalledTimes(1);
  });

  it.each([
    [
      'closes with a separate alert when only the genre copy fails',
      mockSyncGenresForArtist,
      ['Concert saved', "The genre wasn't updated on some artists' other performances."],
      1,
    ],
    [
      'stays open when the save fails',
      mockUpdateConcertPerformances,
      ['Save failed', 'Network failed'],
      0,
    ],
  ])('%s', async (_name, failingMock, alert, timesClosed) => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    failingMock.mockRejectedValueOnce(new Error('Network failed'));
    mockConcert([foxPerformance]);
    const screen = render(tree());

    fireEvent.press(screen.getByTestId('Genre'));
    await act(async () => {
      fireEvent.press(screen.getByText('Save Changes'));
    });

    expect(alertSpy.mock.calls).toEqual([alert]);
    expect(navigation.goBack).toHaveBeenCalledTimes(timesClosed);
  });

  it('shows a message when the concert does not exist', () => {
    mockConcert([]);
    const screen = render(tree());

    expect(screen.getByText('Concert not found.')).toBeTruthy();
  });
});
