import React from 'react';
import { Alert, TextInput } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import ConcertFormScreen from '../../features/performances/screens/ConcertFormScreen';

const mockUsePerformances = jest.fn();
const mockUpdateConcertPerformances = jest.fn();
const mockSyncGenresForArtist = jest.fn();
const mockDeleteConcertPerformances = jest.fn();
const mockAddConcertPerformances = jest.fn();
const mockAddTagOption = jest.fn();
const mockAddDirectly = jest.fn();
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
  useDirectCatalogAdd: () => ({ addDirectly: mockAddDirectly }),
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
jest.mock('../../features/tags/components/AddTagModal', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return ({ visible, onSave }: any) =>
    visible ? React.createElement(Text, { testID: 'AddTagModal', onSave }) : null;
});
jest.mock('../../features/tags/components/TagMultiSelectField', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return ({ label = 'Tags', tags, onAddTag, onRemoveTag, onClearTags, onAddNew }: any) =>
    React.createElement(
      Text,
      { testID: label, onAddTag, onRemoveTag, onClearTags, onAddNew },
      tags.join(',')
    );
});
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
    addConcertPerformances: mockAddConcertPerformances,
    addTagOption: mockAddTagOption,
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
    mockAddConcertPerformances.mockResolvedValue(undefined);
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

  describe('concert tags', () => {
    const faye = { ...foxPerformance, tags: ['Rain'] };
    const lomelda = { ...foxPerformance, id: 'p2', artist: 'Lomelda', tags: ['friend', 'Opener'] };

    function concertTags(screen: ReturnType<typeof render>) {
      return screen.getByTestId('Concert Tags').props.children;
    }

    function artistTags(screen: ReturnType<typeof render>) {
      return screen.getAllByTestId('Tags').map((field) => field.props.children);
    }

    it('adds a concert tag to every artist once and keeps their own tags', async () => {
      mockConcert([faye, lomelda]);
      const screen = render(tree());

      fireEvent(screen.getByTestId('Concert Tags'), 'addTag', 'Friend');

      expect(concertTags(screen)).toBe('Friend');
      expect(artistTags(screen)).toEqual(['Rain,Friend', 'friend,Opener']);

      await act(async () => {
        fireEvent.press(screen.getByText('Save Changes'));
      });

      expect(mockUpdateConcertPerformances).toHaveBeenCalledWith(
        showId,
        expect.objectContaining({
          artists: [
            expect.objectContaining({ tags: ['Rain', 'Friend'] }),
            expect.objectContaining({ tags: ['friend', 'Opener'] }),
          ],
        })
      );
    });

    it('tags every artist in a new concert', async () => {
      mockConcert([]);
      const screen = render(tree({ mode: 'add' }));

      fireEvent.press(screen.getByText('Add Artist'));
      fireEvent(screen.getByTestId('Concert Tags'), 'addTag', 'Friend');
      await act(async () => {
        fireEvent.press(screen.getByText('Add Concert'));
      });

      expect(mockAddConcertPerformances).toHaveBeenCalledWith(
        expect.objectContaining({
          artists: [
            expect.objectContaining({ tags: ['Friend'] }),
            expect.objectContaining({ tags: ['Friend'] }),
          ],
        })
      );
    });

    it('starts with the tags every saved performance shares', () => {
      mockConcert([{ ...faye, tags: ['Rain', 'Friend'] }, lomelda]);
      const screen = render(tree());

      expect(concertTags(screen)).toBe('Friend');
    });

    it("doesn't treat a single performance's tags as concert tags", () => {
      mockConcert([faye]);
      const screen = render(tree());

      fireEvent.press(screen.getByText('Add Artist'));

      expect(concertTags(screen)).toBe('');
      expect(artistTags(screen)).toEqual(['Rain', '']);
    });

    it.each([
      ['removing it', 'removeTag', 'Friend'],
      ['clearing the field', 'clearTags', undefined],
    ])('takes concert tags off every artist when %s', (_name, event, tagName) => {
      mockConcert([{ ...faye, tags: ['Rain', 'Friend'] }, lomelda]);
      const screen = render(tree());

      fireEvent(screen.getByTestId('Concert Tags'), event, tagName);

      expect(concertTags(screen)).toBe('');
      expect(artistTags(screen)).toEqual(['Rain', 'Opener']);
    });

    it("starts a new artist with the concert tags but not another artist's own", () => {
      mockConcert([faye, lomelda]);
      const screen = render(tree());

      fireEvent(screen.getByTestId('Concert Tags'), 'addTag', 'Friend');
      fireEvent.press(screen.getByText('Add Artist'));

      expect(artistTags(screen)[2]).toBe('Friend');
    });

    it.each([
      ['removes it', 'removeTag', 'Friend', ['Rain', 'friend,Opener', '']],
      ['clears their tags', 'clearTags', undefined, ['', 'friend,Opener', '']],
    ])(
      'drops a tag from the concert field when one artist %s',
      (_name, event, tagName, expected) => {
        mockConcert([faye, lomelda]);
        const screen = render(tree());

        fireEvent(screen.getByTestId('Concert Tags'), 'addTag', 'Friend');
        fireEvent(screen.getAllByTestId('Tags')[0], event, tagName);
        fireEvent.press(screen.getByText('Add Artist'));

        expect(concertTags(screen)).toBe('');
        expect(artistTags(screen)).toEqual(expected);
      }
    );

    it("changes one artist's tags without touching the others", () => {
      mockConcert([faye, lomelda]);
      const screen = render(tree());

      fireEvent(screen.getAllByTestId('Tags')[0], 'addTag', 'Solo');

      expect(concertTags(screen)).toBe('');
      expect(artistTags(screen)).toEqual(['Rain,Solo', 'friend,Opener']);
    });

    it('creates a new tag from the concert field', () => {
      mockAddDirectly.mockImplementation(({ value, onSuccess }) =>
        onSuccess({ id: 'best friend', name: value })
      );
      mockConcert([faye, lomelda]);
      const screen = render(tree());

      fireEvent(screen.getByTestId('Concert Tags'), 'addNew', 'Best Friend');

      expect(mockAddDirectly).toHaveBeenCalledWith(
        expect.objectContaining({ value: 'Best Friend', addOption: mockAddTagOption })
      );
      expect(concertTags(screen)).toBe('Best Friend');
      expect(artistTags(screen)).toEqual(['Rain,Best Friend', 'friend,Opener,Best Friend']);
    });

    it.each([
      [
        'the concert field',
        'Concert Tags',
        'Best Friend',
        ['Rain,Best Friend', 'friend,Opener,Best Friend'],
      ],
      ['one artist', 'Tags', '', ['Rain,Best Friend', 'friend,Opener']],
    ])(
      'adds a tag from the add sheet to %s',
      async (_name, fieldLabel, expectedConcert, expectedArtists) => {
        mockAddTagOption.mockResolvedValue({ id: 'best friend', name: 'Best Friend' });
        mockConcert([faye, lomelda]);
        const screen = render(tree());

        fireEvent(screen.getAllByTestId(fieldLabel)[0], 'addNew', '');
        await act(async () => {
          await screen.getByTestId('AddTagModal').props.onSave('Best Friend');
        });

        expect(mockAddTagOption).toHaveBeenCalledWith('Best Friend');
        expect(screen.queryByTestId('AddTagModal')).toBeNull();
        expect(concertTags(screen)).toBe(expectedConcert);
        expect(artistTags(screen)).toEqual(expectedArtists);
      }
    );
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
