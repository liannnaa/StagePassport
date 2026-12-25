import React from 'react';
import { Alert, TextInput } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import ConcertFormScreen from '../../features/performances/screens/ConcertFormScreen';

const mockUsePerformances = jest.fn();
const mockUpdateConcertPerformances = jest.fn();
const mockSyncGenresForArtist = jest.fn();
const mockDeleteConcertPerformances = jest.fn();
const navigation = {
  getState: () => ({
    routes: [{ name: 'MainTabs' }, { name: 'GroupedPerformances' }, { name: 'ConcertForm' }],
  }),
  canGoBack: () => true,
  goBack: jest.fn(),
  pop: jest.fn(),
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
  return ({ label, selectedLabel, options, onSelect, onAddNew }: any) =>
    React.createElement(
      Text,
      {
        testID: label,
        onPress: () => onSelect(options[0]),
        onLongPress: () => onAddNew(options[0].title),
      },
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

const artistGenres: Record<string, { genre: string; subGenre: string }> = {
  'Faye Webster': { genre: 'Indie', subGenre: 'Indie Pop' },
  'Green Day': { genre: 'Rock', subGenre: 'Punk' },
};

function mockConcert(performances: unknown[]) {
  mockUsePerformances.mockReturnValue({
    venueOptions: [],
    genreOptions: [
      { id: 'indie', name: 'Indie', normalizedName: 'indie' },
      { id: 'rock', name: 'Rock', normalizedName: 'rock' },
    ],
    billingOptions: [],
    tagOptions: [],
    getSubGenreOptionsByGenreId: () => [{ id: 'indie|dream pop', name: 'Dream Pop' }],
    getPerformancesByShowId: () => performances,
    updateConcertPerformances: mockUpdateConcertPerformances,
    deleteConcertPerformances: mockDeleteConcertPerformances,
    syncGenresForArtist: mockSyncGenresForArtist,
    getArtistGenreDefault: (artistName: string) => artistGenres[artistName],
  });
}

function tree(params: object = { mode: 'edit', showId }) {
  return (
    <ConcertFormScreen
      route={{ key: '1', name: 'ConcertForm', params } as any}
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
    expect(screen.queryByText('Concert not found.')).toBeNull();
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

  describe('genre autofill', () => {
    function genreAndSubGenre(screen: ReturnType<typeof render>) {
      return ['Genre', 'Sub-Genre'].map((label) => screen.getByTestId(label).props.children);
    }

    function changeArtist(screen: ReturnType<typeof render>, artist: string) {
      fireEvent.changeText(screen.UNSAFE_getAllByType(TextInput)[1], artist);
    }

    it("changes to the new artist's genre and sub-genre", () => {
      mockConcert([]);
      const screen = render(tree({ mode: 'add' }));

      changeArtist(screen, 'Faye Webster');
      expect(genreAndSubGenre(screen)).toEqual(['Indie', 'Indie Pop']);
      changeArtist(screen, 'Green Day');

      expect(genreAndSubGenre(screen)).toEqual(['Rock', 'Punk']);
    });

    it('clears both when the new artist has no genre', () => {
      mockConcert([]);
      const screen = render(tree({ mode: 'add' }));

      changeArtist(screen, 'Faye Webster');
      changeArtist(screen, 'Nobody');

      expect(genreAndSubGenre(screen)).toEqual(['', '']);
    });

    it('keeps a genre chosen by hand', () => {
      mockConcert([]);
      const screen = render(tree({ mode: 'add' }));

      fireEvent.press(screen.getByTestId('Genre'));
      changeArtist(screen, 'Green Day');

      expect(genreAndSubGenre(screen)).toEqual(['Indie', '']);
    });

    it.each([
      ['genre', 'Genre', ['Indie', '']],
      ['sub-genre', 'Sub-Genre', ['Indie', 'Dream Pop']],
    ])('keeps an existing %s picked through "add new"', (_name, label, expected) => {
      jest.spyOn(Alert, 'alert').mockImplementation(() => {});
      mockConcert([]);
      const screen = render(tree({ mode: 'add' }));

      changeArtist(screen, 'Faye Webster');
      fireEvent(screen.getByTestId(label), 'longPress');
      changeArtist(screen, 'Green Day');

      expect(genreAndSubGenre(screen)).toEqual(expected);
    });

    it('keeps a saved genre when the new artist has none', () => {
      mockConcert([{ ...foxPerformance, genre: 'Rock', subGenre: 'Punk' }]);
      const screen = render(tree());

      changeArtist(screen, 'Nobody');

      expect(genreAndSubGenre(screen)).toEqual(['Rock', 'Punk']);
    });
  });

  describe('delete', () => {
    async function pressDelete(choice: 'Delete' | 'Cancel') {
      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
      mockConcert([foxPerformance]);
      const screen = render(tree());
      fireEvent.press(screen.getByText('Delete Concert'));

      const buttons = alertSpy.mock.calls[0][2]!;
      await act(async () => {
        await buttons.find((button) => button.text === choice)!.onPress?.();
      });

      return { screen, alertSpy };
    }

    it('goes back past the deleted concert screen', async () => {
      mockDeleteConcertPerformances.mockResolvedValue(undefined);

      const { screen } = await pressDelete('Delete');
      mockConcert([]);
      screen.rerender(tree());

      expect(mockDeleteConcertPerformances).toHaveBeenCalledWith(showId);
      expect(navigation.pop).toHaveBeenCalledWith(2);
      expect(navigation.goBack).not.toHaveBeenCalled();
      expect(screen.queryByText('Concert not found.')).toBeNull();
    });

    it('stays open when the delete is canceled', async () => {
      await pressDelete('Cancel');

      expect(mockDeleteConcertPerformances).not.toHaveBeenCalled();
      expect(navigation.pop).not.toHaveBeenCalled();
      expect(navigation.goBack).not.toHaveBeenCalled();
    });

    it('stays open when the delete fails', async () => {
      mockDeleteConcertPerformances.mockRejectedValue(new Error('Network failed'));

      const { screen, alertSpy } = await pressDelete('Delete');

      expect(alertSpy).toHaveBeenLastCalledWith('Delete failed', 'Network failed');
      expect(navigation.pop).not.toHaveBeenCalled();
      expect(navigation.goBack).not.toHaveBeenCalled();
      expect(screen.getByText('Delete Concert')).toBeEnabled();
    });

    it('unlocks Save and Delete after a failed save', async () => {
      jest.spyOn(Alert, 'alert').mockImplementation(() => {});
      mockUpdateConcertPerformances.mockRejectedValueOnce(new Error('Network failed'));
      mockConcert([foxPerformance]);
      const screen = render(tree());

      await act(async () => {
        fireEvent.press(screen.getByText('Save Changes'));
      });

      expect(navigation.goBack).not.toHaveBeenCalled();
      expect(screen.getByText('Save Changes')).toBeEnabled();
      expect(screen.getByText('Delete Concert')).toBeEnabled();
    });
  });

  it('shows a message when the concert does not exist', () => {
    mockConcert([]);
    const screen = render(tree());

    expect(screen.getByText('Concert not found.')).toBeTruthy();
  });
});
