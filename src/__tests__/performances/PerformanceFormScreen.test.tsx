import React from 'react';
import { Alert, TextInput } from 'react-native';
import { act, render, fireEvent, waitFor } from '@testing-library/react-native';
import PerformanceFormScreen from '../../features/performances/screens/PerformanceFormScreen';
import { Performance } from '../../features/performances/types/performance';
import { SubGenreOption } from '../../features/genres/types/genre';

const mockAddPerformance = jest.fn();
const mockUpdatePerformance = jest.fn();
const mockSyncGenresForArtist = jest.fn();
const mockAddVenueOption = jest.fn();
const mockAddGenreOption = jest.fn();
const mockAddSubGenreOption = jest.fn();
const mockAddBillingOption = jest.fn();
const mockGetPerformanceById = jest.fn();
const mockGetSubGenreOptionsByGenreId = jest.fn(
  (): SubGenreOption[] => []
);
const mockAddTagOption = jest.fn();
const mockDeletePerformance = jest.fn();
const mockUpdateConcertPerformances = jest.fn();

const mockFindMatchingPerformanceByShow = jest.fn<
  Performance | undefined,
  [Performance[], Performance | undefined, { showName: string; date: string }]
>();

const mockGetArtistGenreDefault = jest.fn<
  { genre: string; subGenre: string } | undefined,
  [string]
>();

let mockPerformances: Performance[] = [];

const navigation = {
  getState: jest.fn(() => ({
    routes: [{ name: 'MainTabs' }, { name: 'PerformanceDetail' }, { name: 'PerformanceForm' }] as any[],
  })),
  canGoBack: () => true,
  goBack: jest.fn(),
  pop: jest.fn(),
  navigate: jest.fn(),
};

async function renderScreen(
  params: any = { mode: 'add' }
) {
  const screen = render(
    <PerformanceFormScreen
      route={{ key: '1', name: 'PerformanceForm', params } as any}
      navigation={navigation as any}
    />
  );

  await waitFor(() => {
    expect(screen.UNSAFE_getAllByType(TextInput).length).toBeGreaterThan(0);
  });

  return screen;
}

const originalError = console.error;

beforeAll(() => {
  console.error = (...args: any[]) => {
    if (
      typeof args[0] === 'string' &&
      args[0].includes('not wrapped in act')
    ) {
      return;
    }
    originalError(...args);
  };
});

jest.mock('@react-native-community/datetimepicker', () => {
  const React = require('react');
  const { Pressable, Text } = require('react-native');

  return function MockDateTimePicker({
    onChange,
  }: {
    onChange?: (event: unknown, date?: Date) => void;
  }) {
    return React.createElement(
      React.Fragment,
      null,
      React.createElement(
        Pressable,
        {
          onPress: () => onChange?.({}, new Date('2026-05-01T00:00:00.000Z')),
        },
        React.createElement(Text, null, 'Pick New Date')
      ),
      React.createElement(
        Pressable,
        {
          onPress: () => onChange?.({}, undefined),
        },
        React.createElement(Text, null, 'Pick No Date')
      )
    );
  };
});

jest.mock('../../components/ScreenContainer', () => {
  const React = require('react');
  const { Pressable, Text } = require('react-native');

  return function MockScreenContainer({
    children,
    showBackButton,
    onBackPress,
    rightActionLabel,
    onRightActionPress,
  }: {
    children: React.ReactNode;
    showBackButton?: boolean;
    onBackPress?: () => void;
    rightActionLabel?: string;
    onRightActionPress?: () => void;
  }) {
    return React.createElement(
      React.Fragment,
      null,
      showBackButton
        ? React.createElement(
            Pressable,
            { onPress: onBackPress },
            React.createElement(Text, null, 'Back')
          )
        : null,
      rightActionLabel
        ? React.createElement(
            Pressable,
            { onPress: onRightActionPress },
            React.createElement(Text, null, rightActionLabel)
          )
        : null,
      children
    );
  };
});

jest.mock('../../components/AppScrollView', () => {
  const React = require('react');
  return function MockAppScrollView({
    children,
  }: {
    children: React.ReactNode;
  }) {
    return React.createElement(React.Fragment, null, children);
  };
});

jest.mock('../../components/TopSheetModal', () => {
  const React = require('react');
  const { Pressable, Text } = require('react-native');

  return function MockTopSheetModal({
    visible,
    children,
    onClose,
    onConfirm,
  }: {
    visible: boolean;
    children: React.ReactNode;
    onClose?: () => void;
    onConfirm?: () => void;
  }) {
    if (!visible) return null;

    return React.createElement(
      React.Fragment,
      null,
      children,
      onClose
        ? React.createElement(
            Pressable,
            { onPress: onClose },
            React.createElement(Text, null, 'Cancel Date Picker')
          )
        : null,
      onConfirm
        ? React.createElement(
            Pressable,
            { onPress: onConfirm },
            React.createElement(Text, null, 'Confirm Date Picker')
          )
        : null
    );
  };
});

jest.mock('../../components/PickerField', () => {
  const React = require('react');
  const { Text } = require('react-native');

  return function MockPickerField({
    label,
    value,
    placeholder,
  }: {
    label: string;
    value?: string;
    placeholder?: string;
  }) {
    return React.createElement(
      React.Fragment,
      null,
      React.createElement(Text, null, label),
      React.createElement(Text, null, value || placeholder || '')
    );
  };
});

jest.mock('../../features/catalog/components/SearchablePickerField', () => {
  const React = require('react');
  const { Pressable, Text } = require('react-native');

  return function MockSearchablePickerField({
    label,
    selectedLabel,
    placeholder,
    options,
    onSelect,
    onClear,
    onAddNew,
  }: {
    label: string;
    selectedLabel?: string;
    placeholder?: string;
    options?: Array<{ id: string; title: string }>;
    onSelect?: (option: { id: string; title: string }) => void;
    onClear?: () => void;
    onAddNew?: (searchText: string) => void;
  }) {
    const firstOption = options?.[0];

    return React.createElement(
      React.Fragment,
      null,
      React.createElement(Text, null, label),
      React.createElement(Text, null, selectedLabel || placeholder || ''),
      firstOption && onSelect
        ? React.createElement(
            Pressable,
            { onPress: () => onSelect(firstOption) },
            React.createElement(Text, null, `Select ${label}`)
          )
        : null,
      onClear
        ? React.createElement(
            Pressable,
            { onPress: onClear },
            React.createElement(Text, null, `Clear ${label}`)
          )
        : null,
      onAddNew
        ? React.createElement(
            Pressable,
            { onPress: () => onAddNew('') },
            React.createElement(Text, null, `Add ${label}`)
          )
        : null
    );
  };
});

jest.mock('../../features/venues/components/AddVenueModal', () => {
  const React = require('react');
  const { Pressable, Text } = require('react-native');

  return function MockAddVenueModal({
    visible,
    onSave,
  }: {
    visible: boolean;
    onSave: (venueName: string, city: string) => void;
  }) {
    if (!visible) return null;

    return React.createElement(
      Pressable,
      { onPress: () => onSave('Fox Theatre', 'Atlanta') },
      React.createElement(Text, null, 'Confirm Add Venue Modal')
    );
  };
});

jest.mock('../../features/genres/components/AddGenreModal', () => {
  const React = require('react');
  const { Pressable, Text } = require('react-native');

  return function MockAddGenreModal({
    visible,
    onSave,
  }: {
    visible: boolean;
    onSave: (name: string) => void;
  }) {
    if (!visible) return null;

    return React.createElement(
      Pressable,
      { onPress: () => onSave('Indie') },
      React.createElement(Text, null, 'Confirm Add Genre Modal')
    );
  };
});

jest.mock('../../features/genres/components/AddSubGenreModal', () => {
  const React = require('react');
  const { Pressable, Text } = require('react-native');

  return function MockAddSubGenreModal({
    visible,
    onSave,
  }: {
    visible: boolean;
    onSave: (name: string) => void;
  }) {
    if (!visible) return null;

    return React.createElement(
      Pressable,
      { onPress: () => onSave('Indie Pop') },
      React.createElement(Text, null, 'Confirm Add SubGenre Modal')
    );
  };
});

jest.mock('../../features/billings/components/AddBillingModal', () => {
  const React = require('react');
  const { Pressable, Text } = require('react-native');

  return function MockAddBillingModal({
    visible,
    onSave,
  }: {
    visible: boolean;
    onSave: (name: string) => void;
  }) {
    if (!visible) return null;

    return React.createElement(
      Pressable,
      { onPress: () => onSave('Headliner') },
      React.createElement(Text, null, 'Confirm Add Billing Modal')
    );
  };
});

jest.mock('../../features/venues/utils/venueMatching', () => ({
  findMatchingPerformanceByShow: (
    performances: Performance[],
    currentPerformance: Performance | undefined,
    show: { showName: string; date: string }
  ) =>
    mockFindMatchingPerformanceByShow(
      performances,
      currentPerformance,
      show
    ),
}));

jest.mock('../../features/performances/context/PerformancesContext', () => ({
  usePerformances: () => ({
    performances: mockPerformances,

    venueOptions: [
      {
        id: 'fox-theatre-atlanta',
        venueName: 'Fox Theatre',
        city: 'Atlanta',
        normalizedKey: 'fox-theatre-atlanta',
      },
    ],

    genreOptions: [
      {
        id: 'indie',
        name: 'Indie',
        normalizedName: 'indie',
      },
      {
        id: 'rock',
        name: 'Rock',
        normalizedName: 'rock',
      },
    ],

    billingOptions: [
      {
        id: 'headliner',
        name: 'Headliner',
      },
    ],

    tagOptions: [
      {
        id: 'favorite',
        name: 'Favorite',
      },
      {
        id: 'festival',
        name: 'Festival',
      },
    ],

    addVenueOption: mockAddVenueOption,
    addGenreOption: mockAddGenreOption,
    addSubGenreOption: mockAddSubGenreOption,
    addBillingOption: mockAddBillingOption,
    addTagOption: mockAddTagOption,

    getSubGenreOptionsByGenreId: mockGetSubGenreOptionsByGenreId,

    addPerformance: mockAddPerformance,
    updatePerformance: mockUpdatePerformance,
    updateConcertPerformances: mockUpdateConcertPerformances,

    syncGenresForArtist: mockSyncGenresForArtist,
    getArtistGenreDefault: (artistName: string) => mockGetArtistGenreDefault(artistName),

    getPerformanceById: mockGetPerformanceById,

    deletePerformance: mockDeletePerformance,
  }),
}));

describe('PerformanceFormScreen', () => {
  const alertSpy = jest.spyOn(Alert, 'alert');

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetPerformanceById.mockReturnValue(undefined);
    mockGetSubGenreOptionsByGenreId.mockReturnValue([
      {
        id: 'indie|indie pop',
        genreId: 'indie',
        name: 'Indie Pop',
        normalizedKey: 'indie|indie pop',
      },
    ]);
    mockFindMatchingPerformanceByShow.mockReturnValue(undefined);
    mockGetArtistGenreDefault.mockReturnValue(undefined);
  });

  function getInputs(screen: ReturnType<typeof render>) {
    return screen.UNSAFE_getAllByType(TextInput);
  }

  it('lets a user add a performance with required fields only', async () => {
    const screen = await renderScreen({ mode: 'add' });

    const inputs = getInputs(screen);
    fireEvent.changeText(inputs[0], 'Faye Webster');
    fireEvent.changeText(inputs[1], 'Atlanta Show');

    fireEvent.press(screen.getByText('Add Performance'));

    await waitFor(() => {
      expect(mockAddPerformance).toHaveBeenCalledWith(
        expect.objectContaining({
          artist: 'Faye Webster',
          showName: 'Atlanta Show',
          venue: '',
          city: '',
          billing: '',
          genre: '',
          subGenre: '',
        })
      );
    });

    expect(mockSyncGenresForArtist).not.toHaveBeenCalled();
    expect(navigation.goBack).toHaveBeenCalled();
  });

  it('blocks save when required fields are missing', async () => {
    const screen = await renderScreen({ mode: 'add' });

    fireEvent.press(screen.getByText('Add Performance'));

    await waitFor(() => {
      expect(mockAddPerformance).not.toHaveBeenCalled();
      expect(alertSpy).toHaveBeenCalledWith(
        'Missing required fields',
        'Artist and show name are required.'
      );
    });
  });

  it('loads existing values in edit mode', async () => {
    mockGetPerformanceById.mockReturnValue({
      id: 'p1',
      artist: 'Faye Webster',
      venue: 'Fox Theatre',
      city: 'Atlanta',
      date: '04-21-26',
      billing: 'Headliner',
      tags: [],
      genre: 'Indie',
      subGenre: 'Indie Pop',
      showId: 'atlanta-show-04-21-26',
      showName: 'Atlanta Show',
    });

    mockGetSubGenreOptionsByGenreId.mockReturnValue([
      {
        id: 'indie|indie pop',
        genreId: 'indie',
        name: 'Indie Pop',
        normalizedKey: 'indie|indie pop'
      }
    ]);

    const screen = await renderScreen({
      mode: 'edit',
      performanceId: 'p1',
    });

    const inputs = getInputs(screen);

    expect(inputs[0].props.value).toBe('Faye Webster');
    expect(inputs[1].props.value).toBe('Atlanta Show');
    expect(screen.getByText('Headliner')).toBeTruthy();
    expect(screen.getByText('Fox Theatre • Atlanta')).toBeTruthy();
    expect(screen.getByText('Indie')).toBeTruthy();
    expect(screen.getByText('Indie Pop')).toBeTruthy();
  });

  it('updates an existing performance in edit mode', async () => {
    mockGetPerformanceById.mockReturnValue({
      id: 'p1',
      artist: 'Faye Webster',
      venue: '',
      city: '',
      date: '04-21-26',
      billing: '',
      tags: [],
      genre: '',
      subGenre: '',
      showId: 'old-name-04-21-26',
      showName: 'Old Name',
    });

    const screen = await renderScreen({
      mode: 'edit',
      performanceId: 'p1',
    });

    const inputs = getInputs(screen);

    fireEvent.changeText(inputs[1], 'New Name');

    fireEvent.press(screen.getByText('Save Changes'));

    await waitFor(() => {
      expect(mockUpdateConcertPerformances).toHaveBeenCalledWith(
        'old-name-04-21-26',
        expect.objectContaining({
          shared: expect.objectContaining({
            showName: 'New Name',
          }),
        })
      );
    });

    expect(navigation.goBack).toHaveBeenCalled();
  });

  it('shows locked venue helper text when a matching show id exists', async () => {
    mockFindMatchingPerformanceByShow.mockReturnValue({
      id: 'existing-1',
      artist: 'Faye Webster',
      venue: 'Fox Theatre',
      city: 'Atlanta',
      date: '04-21-26',
      billing: '',
      tags: [],
      genre: '',
      subGenre: '',
      showId: 'atlanta-show-04-21-26',
      showName: 'Atlanta Show',
    });

    const screen = await renderScreen({ mode: 'add' });

    const inputs = getInputs(screen);
    fireEvent.changeText(inputs[1], 'Atlanta Show');

    await waitFor(() => {
      expect(
        screen.getByText(
          'Saving will update venue for all performances under this concert.'
        )
      ).toBeTruthy();
      expect(screen.getByText('Fox Theatre • Atlanta')).toBeTruthy();
    });
  });

  it('prefills genre and sub-genre when a matching artist exists', async () => {
    mockGetArtistGenreDefault.mockReturnValue({ genre: 'Indie', subGenre: 'Indie Pop' });

    const screen = await renderScreen({ mode: 'add' });

    const inputs = getInputs(screen);
    fireEvent.changeText(inputs[0], 'Faye Webster');

    await waitFor(() => {
      expect(screen.getByText('Indie')).toBeTruthy();
      expect(screen.getByText('Indie Pop')).toBeTruthy();
    });
  });

  it('clears sub-genre when current sub-genre is no longer valid for the selected genre', async () => {
    mockGetPerformanceById.mockReturnValue({
      id: 'p1',
      artist: 'Faye Webster',
      venue: '',
      city: '',
      date: '04-21-26',
      billing: '',
      tags: [],
      genre: 'Indie',
      subGenre: 'Indie Pop',
      showId: 'atlanta-show-04-21-26',
      showName: 'Atlanta Show',
    });

    mockGetSubGenreOptionsByGenreId.mockReturnValue([
      { id: 'dream-pop', genreId: 'indie', name: 'Dream Pop', normalizedKey: 'dream-pop' },
    ]);

    const screen = await renderScreen({
      mode: 'edit',
      performanceId: 'p1',
    });

    expect(screen.queryByText('Indie Pop')).toBeNull();
    expect(screen.getByText('Choose or add a sub-genre')).toBeTruthy();
  });

  it('clears genre and sub-genre when genre is cleared', async () => {
    mockGetPerformanceById.mockReturnValue({
      id: 'p1',
      artist: 'Faye Webster',
      venue: '',
      city: '',
      date: '04-21-26',
      billing: '',
      tags: [],
      genre: 'Indie',
      subGenre: 'Indie Pop',
      showId: 'atlanta-show-04-21-26',
      showName: 'Atlanta Show',
    });

    const screen = await renderScreen({
      mode: 'edit',
      performanceId: 'p1',
    });

    fireEvent.press(screen.getByText('Clear Genre'));

    await waitFor(() => {
      expect(screen.getByText('Choose or add a genre')).toBeTruthy();
      expect(screen.getByText('Select a genre first')).toBeTruthy();
    });
  });

  it('uses existing billing option when add matches existing value', async () => {
    const screen = await renderScreen({ mode: 'add' });

    fireEvent.press(screen.getByText('Add Billing'));
    fireEvent.press(screen.getByText('Confirm Add Billing Modal'));

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith('Using existing option');
    });

    expect(screen.getByText('Headliner')).toBeTruthy();
  });

  it('uses existing venue option when add matches existing value', async () => {
    const screen = await renderScreen({ mode: 'add' });

    fireEvent.press(screen.getByText('Add Venue'));
    fireEvent.press(screen.getByText('Confirm Add Venue Modal'));

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith('Using existing option');
    });

    expect(screen.getByText('Fox Theatre • Atlanta')).toBeTruthy();
  });

  it('uses existing genre option when add matches existing value', async () => {
    const screen = await renderScreen({ mode: 'add' });

    fireEvent.press(screen.getByText('Add Genre'));
    fireEvent.press(screen.getByText('Confirm Add Genre Modal'));

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith('Using existing option');
    });

    expect(screen.getByText('Indie')).toBeTruthy();
  });

  it('uses existing sub-genre option when add matches existing value', async () => {
    mockGetPerformanceById.mockReturnValue({
      id: 'p1',
      artist: 'Faye Webster',
      venue: '',
      city: '',
      date: '04-21-26',
      billing: '',
      tags: [],
      genre: 'Indie',
      subGenre: '',
      showId: 'atlanta-show-04-21-26',
      showName: 'Atlanta Show',
    });

    const screen = await renderScreen({
      mode: 'edit',
      performanceId: 'p1',
    });

    fireEvent.press(screen.getByText('Add Sub-Genre'));
    fireEvent.press(screen.getByText('Confirm Add SubGenre Modal'));

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith('Using existing option');
    });

    expect(screen.getByText('Indie Pop')).toBeTruthy();
  });

  it('shows save failed alert when addPerformance rejects', async () => {
    mockAddPerformance.mockRejectedValueOnce(new Error('Network failed'));

    const screen = await renderScreen({ mode: 'add' });

    const inputs = getInputs(screen);
    fireEvent.changeText(inputs[0], 'Faye Webster');
    fireEvent.changeText(inputs[1], 'Atlanta Show');

    fireEvent.press(screen.getByText('Add Performance'));

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith('Save failed', 'Network failed');
    });
  });

  it('closes with a separate alert when only the genre copy fails', async () => {
    mockSyncGenresForArtist.mockRejectedValueOnce(new Error('Copy failed'));

    const screen = await renderScreen({ mode: 'add' });

    const inputs = getInputs(screen);
    fireEvent.changeText(inputs[0], 'Faye Webster');
    fireEvent.changeText(inputs[1], 'Atlanta Show');

    fireEvent.press(screen.getByText('Select Genre'));
    fireEvent.press(screen.getByText('Add Performance'));

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith(
        'Performance saved',
        "The genre wasn't updated on this artist's other performances."
      );
    });
    expect(alertSpy).toHaveBeenCalledTimes(1);
    expect(navigation.goBack).toHaveBeenCalledTimes(1);
  });

  it('shows save failed alert when updatePerformance rejects in edit mode', async () => {
    mockGetPerformanceById.mockReturnValue({
      id: 'p1',
      artist: 'Faye Webster',
      venue: '',
      city: '',
      date: '04-21-26',
      billing: '',
      tags: [],
      genre: '',
      subGenre: '',
      showId: 'old-name-04-21-26',
      showName: 'Old Name',
    });

    mockUpdateConcertPerformances.mockRejectedValueOnce(
      new Error('Update failed')
    );

    const screen = await renderScreen({
      mode: 'edit',
      performanceId: 'p1',
    });

    fireEvent.press(screen.getByText('Save Changes'));

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith(
        'Save failed',
        'Update failed'
      );
    });
  });

  it('locks venue when a matching show exists even if venue and city are blank', async () => {
    mockFindMatchingPerformanceByShow.mockReturnValue({
      id: 'existing-1',
      artist: 'Faye Webster',
      venue: '',
      city: '',
      date: '04-21-26',
      billing: '',
      tags: [],
      genre: '',
      subGenre: '',
      showId: 'atlanta-show-04-21-26',
      showName: 'Atlanta Show',
    });

    const screen = await renderScreen({ mode: 'add' });

    const inputs = getInputs(screen);
    fireEvent.changeText(inputs[1], 'Atlanta Show');

    await waitFor(() => {
      expect(
        screen.getByText(
          'Saving will update venue for all performances under this concert.'
        )
      ).toBeTruthy();
      expect(screen.getByText('Choose or add a venue')).toBeTruthy();
    });
  });

  it('keeps venue unlocked when show name is blank', async () => {
    const screen = await renderScreen({ mode: 'add' });

    expect(
      screen.queryByText(
        'Venue is locked because another performance already uses this show ID.'
      )
    ).toBeNull();
  });

  it('does not prefill genre when matching artist has no genre', async () => {
    const screen = await renderScreen({ mode: 'add' });

    const inputs = getInputs(screen);
    fireEvent.changeText(inputs[0], 'Faye Webster');

    await waitFor(() => {
      expect(screen.getByText('Choose or add a genre')).toBeTruthy();
      expect(screen.getByText('Select a genre first')).toBeTruthy();
    });
  });

  it('does not add a sub-genre when genre is blank during save', async () => {
    const screen = await renderScreen({ mode: 'add' });

    const inputs = getInputs(screen);
    fireEvent.changeText(inputs[0], 'Faye Webster');
    fireEvent.changeText(inputs[1], 'Atlanta Show');

    fireEvent.press(screen.getByText('Add Performance'));

    await waitFor(() => {
      expect(mockAddPerformance).toHaveBeenCalled();
    });

    expect(mockAddSubGenreOption).not.toHaveBeenCalled();
  });

  it('does not sync genres when artist is blank', async () => {
    const screen = await renderScreen({ mode: 'add' });

    const inputs = getInputs(screen);
    fireEvent.changeText(inputs[1], 'Atlanta Show');

    fireEvent.press(screen.getByText('Add Performance'));

    expect(mockSyncGenresForArtist).not.toHaveBeenCalled();
  });

  it('shows generic save failed message for non-Error rejection', async () => {
    mockAddPerformance.mockRejectedValueOnce('bad failure');

    const screen = await renderScreen({ mode: 'add' });

    const inputs = getInputs(screen);
    fireEvent.changeText(inputs[0], 'Faye Webster');
    fireEvent.changeText(inputs[1], 'Atlanta Show');

    fireEvent.press(screen.getByText('Add Performance'));

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith(
        'Save failed',
        'Something went wrong.'
      );
    });
  });

  describe('genre autofill', () => {
    const savedRockShow = {
      id: 'p1',
      artist: 'Mitski',
      venue: '',
      city: '',
      date: '04-21-26',
      billing: '',
      tags: [],
      genre: 'Rock',
      subGenre: 'Punk',
      showId: 'mitski-live|04-21-26||',
      showName: 'Mitski Live',
    };

    afterEach(() => {
      mockPerformances = [];
    });

    beforeEach(() => {
      mockPerformances = [
        { ...savedRockShow, id: 'p2', genre: 'Indie', subGenre: 'Indie Pop' },
        savedRockShow,
        { ...savedRockShow, id: 'p3', artist: 'Faye Webster', genre: 'Indie', subGenre: 'Indie Pop' },
        { ...savedRockShow, id: 'p4', artist: 'Green Day' },
      ];
      mockGetSubGenreOptionsByGenreId.mockReturnValue([
        { id: 'indie|indie pop', genreId: 'indie', name: 'Indie Pop', normalizedKey: 'indie|indie pop' },
        { id: 'rock|punk', genreId: 'rock', name: 'Punk', normalizedKey: 'rock|punk' },
      ]);
      mockGetArtistGenreDefault.mockImplementation(
        (artistName) =>
          ({
            'Faye Webster': { genre: 'Indie', subGenre: 'Indie Pop' },
            'Green Day': { genre: 'Rock', subGenre: 'Punk' },
            Mitski: { genre: 'Indie', subGenre: 'Indie Pop' },
          })[artistName]
      );
    });

    it("changes to the new artist's genre and sub-genre", async () => {
      const screen = await renderScreen({ mode: 'add' });
      const artistInput = getInputs(screen)[0];

      fireEvent.changeText(artistInput, 'Faye Webster');
      expect(screen.getByText('Indie')).toBeTruthy();
      fireEvent.changeText(artistInput, 'Green Day');

      expect(screen.getByText('Rock')).toBeTruthy();
      expect(screen.getByText('Punk')).toBeTruthy();
    });

    it('clears both when the new artist has no genre', async () => {
      const screen = await renderScreen({ mode: 'add' });
      const artistInput = getInputs(screen)[0];

      fireEvent.changeText(artistInput, 'Faye Webster');
      fireEvent.changeText(artistInput, 'Nobody');

      expect(screen.getByText('Choose or add a genre')).toBeTruthy();
      expect(screen.getByText('Select a genre first')).toBeTruthy();
    });

    it('keeps a genre chosen by hand when the artist changes', async () => {
      const screen = await renderScreen({ mode: 'add' });

      fireEvent.press(screen.getByText('Select Genre'));
      fireEvent.changeText(getInputs(screen)[0], 'Green Day');

      expect(screen.getByText('Indie')).toBeTruthy();
    });

    it("opens a saved performance with its own genre, not the artist's other one", async () => {
      mockGetPerformanceById.mockReturnValue(savedRockShow);

      const screen = await renderScreen({ mode: 'edit', performanceId: 'p1' });

      expect(screen.getByText('Rock')).toBeTruthy();
      expect(screen.getByText('Punk')).toBeTruthy();
    });

    it("copies a cleared genre to the artist's other performances", async () => {
      mockGetPerformanceById.mockReturnValue(savedRockShow);
      const screen = await renderScreen({ mode: 'edit', performanceId: 'p1' });

      fireEvent.press(screen.getByText('Clear Genre'));
      fireEvent.press(screen.getByText('Save Changes'));

      await waitFor(() => {
        expect(mockSyncGenresForArtist).toHaveBeenCalledWith('Mitski', '', '');
      });
    });
  });

  describe('date picker', () => {
    beforeEach(() => {
      jest.useFakeTimers({ now: new Date(2026, 4, 25) });
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('cancels the date picker and keeps the original date', async () => {
      const screen = await renderScreen({ mode: 'add' });

      fireEvent.press(screen.getByText('05-25-26'));
      fireEvent.press(screen.getByText('Pick New Date'));
      fireEvent.press(screen.getByText('Cancel Date Picker'));

      await waitFor(() => {
        expect(screen.getByText('05-25-26')).toBeTruthy();
      });
    });

    it('ignores date picker onChange when no date is selected', async () => {
      const screen = await renderScreen({ mode: 'add' });

      fireEvent.press(screen.getByText('05-25-26'));
      fireEvent.press(screen.getByText('Pick No Date'));
      fireEvent.press(screen.getByText('Confirm Date Picker'));

      await waitFor(() => {
        expect(screen.getByText('05-25-26')).toBeTruthy();
      });
    });
  });

  describe('delete', () => {
    const deleted = {
      id: 'p1',
      artist: 'Faye Webster',
      venue: '',
      city: '',
      date: '04-21-26',
      billing: '',
      tags: [],
      genre: '',
      subGenre: '',
      showId: 'atlanta-show|04-21-26||',
      showName: 'Atlanta Show',
    };

    beforeEach(() => {
      mockGetPerformanceById.mockReturnValue(deleted);
    });

    afterEach(() => {
      mockPerformances = [];
    });

    function openedFrom(mode: 'concert' | 'artist') {
      navigation.getState.mockReturnValueOnce({
        routes: [
          { name: 'MainTabs' },
          { name: 'GroupedPerformances', params: { mode } },
          { name: 'PerformanceDetail' },
          { name: 'PerformanceForm' },
        ],
      });
    }

    async function pressDelete(choice: 'Delete' | 'Cancel') {
      const screen = await renderScreen({ mode: 'edit', performanceId: 'p1' });
      fireEvent.press(screen.getByText('Delete Performance'));

      const buttons = alertSpy.mock.calls[alertSpy.mock.calls.length - 1][2]!;
      await act(async () => {
        await buttons.find((button) => button.text === choice)!.onPress?.();
      });

      return screen;
    }

    it('goes back past the deleted performance detail screen', async () => {
      mockDeletePerformance.mockResolvedValue(undefined);

      await pressDelete('Delete');

      expect(mockDeletePerformance).toHaveBeenCalledWith('p1');
      expect(navigation.pop).toHaveBeenCalledWith(2);
      expect(navigation.goBack).not.toHaveBeenCalled();
    });

    it.each(['concert', 'artist'] as const)(
      "goes back past the %s screen when it was that screen's only performance",
      async (mode) => {
        mockDeletePerformance.mockResolvedValue(undefined);
        mockPerformances = [
          deleted,
          { ...deleted, id: 'p2', artist: 'Lomelda', showId: 'other|05-01-26||' },
        ];
        openedFrom(mode);

        await pressDelete('Delete');

        expect(navigation.pop).toHaveBeenCalledWith(3);
      }
    );

    it.each([
      ['concert', { artist: 'Lomelda' }],
      ['artist', { artist: 'faye webster', showId: 'other|05-01-26||' }],
    ] as const)('stops at the %s screen when other performances are left', async (mode, other) => {
      mockDeletePerformance.mockResolvedValue(undefined);
      mockPerformances = [deleted, { ...deleted, id: 'p2', ...other }];
      openedFrom(mode);

      await pressDelete('Delete');

      expect(navigation.pop).toHaveBeenCalledWith(2);
    });

    it('stays open when the delete is canceled', async () => {
      await pressDelete('Cancel');

      expect(mockDeletePerformance).not.toHaveBeenCalled();
      expect(navigation.pop).not.toHaveBeenCalled();
      expect(navigation.goBack).not.toHaveBeenCalled();
    });

    it('stays open when the delete fails', async () => {
      mockDeletePerformance.mockRejectedValue(new Error('Network failed'));

      const screen = await pressDelete('Delete');

      expect(alertSpy).toHaveBeenLastCalledWith('Delete failed', 'Network failed');
      expect(navigation.pop).not.toHaveBeenCalled();
      expect(navigation.goBack).not.toHaveBeenCalled();
      expect(screen.getByText('Delete Performance')).toBeEnabled();
    });
  });

  it('goes back when the back button is pressed', async () => {
    const screen = await renderScreen({ mode: 'add' });

    fireEvent.press(screen.getByText('Back'));
    expect(navigation.goBack).toHaveBeenCalled();
  });

  it('navigates to the catalog screen when Catalog is pressed', async () => {
    const screen = await renderScreen({ mode: 'add' });

    fireEvent.press(screen.getByText('Catalog'));
    expect(navigation.navigate).toHaveBeenCalledWith('ManageCatalog');
  });

  it('selects an existing billing from the picker', async () => {
    const screen = await renderScreen({ mode: 'add' });

    fireEvent.press(screen.getByText('Select Billing'));

    await waitFor(() => {
      expect(screen.getByText('Headliner')).toBeTruthy();
    });
  });

  it('clears the selected billing', async () => {
    const screen = await renderScreen({ mode: 'add' });

    fireEvent.press(screen.getByText('Select Billing'));

    await waitFor(() => {
      expect(screen.getByText('Headliner')).toBeTruthy();
    });

    fireEvent.press(screen.getByText('Clear Billing'));

    await waitFor(() => {
      expect(screen.getByText('Choose or add a billing')).toBeTruthy();
    });
  });

  it('selects an existing venue from the picker', async () => {
    const screen = await renderScreen({ mode: 'add' });

    fireEvent.press(screen.getByText('Select Venue'));

    await waitFor(() => {
      expect(screen.getByText('Fox Theatre • Atlanta')).toBeTruthy();
    });
  });

  it('clears the selected venue', async () => {
    const screen = await renderScreen({ mode: 'add' });

    fireEvent.press(screen.getByText('Select Venue'));

    await waitFor(() => {
      expect(screen.getByText('Fox Theatre • Atlanta')).toBeTruthy();
    });

    fireEvent.press(screen.getByText('Clear Venue'));

    await waitFor(() => {
      expect(screen.getByText('Choose or add a venue')).toBeTruthy();
    });
  });

  it('selects an existing genre from the picker and resets sub-genre', async () => {
    mockGetPerformanceById.mockReturnValue({
      id: 'p1',
      artist: 'Faye Webster',
      venue: '',
      city: '',
      date: '04-21-26',
      billing: '',
      tags: [],
      genre: '',
      subGenre: 'Indie Pop',
      showId: 'atlanta-show-04-21-26',
      showName: 'Atlanta Show',
    });

    const screen = await renderScreen({
      mode: 'edit',
      performanceId: 'p1',
    });

    fireEvent.press(screen.getByText('Select Genre'));

    await waitFor(() => {
      expect(screen.getByText('Indie')).toBeTruthy();
      expect(screen.getByText('Choose or add a sub-genre')).toBeTruthy();
    });
  });

  it('selects an existing sub-genre from the picker', async () => {
    mockGetPerformanceById.mockReturnValue({
      id: 'p1',
      artist: 'Faye Webster',
      venue: '',
      city: '',
      date: '04-21-26',
      billing: '',
      tags: [],
      genre: 'Indie',
      subGenre: '',
      showId: 'atlanta-show-04-21-26',
      showName: 'Atlanta Show',
    });

    mockGetSubGenreOptionsByGenreId.mockReturnValue([
      {
        id: 'indie|indie pop',
        genreId: 'indie',
        name: 'Indie Pop',
        normalizedKey: 'indie|indie pop',
      },
    ]);

    const screen = await renderScreen({
      mode: 'edit',
      performanceId: 'p1',
    });

    fireEvent.press(screen.getByText('Select Sub-Genre'));

    await waitFor(() => {
      expect(screen.getByText('Indie Pop')).toBeTruthy();
    });
  });

  it('clears the selected sub-genre', async () => {
    mockGetPerformanceById.mockReturnValue({
      id: 'p1',
      artist: 'Faye Webster',
      venue: '',
      city: '',
      date: '04-21-26',
      billing: '',
      tags: [],
      genre: 'Indie',
      subGenre: 'Indie Pop',
      showId: 'atlanta-show-04-21-26',
      showName: 'Atlanta Show',
    });

    mockGetSubGenreOptionsByGenreId.mockReturnValue([
      {
        id: 'indie|indie pop',
        genreId: 'indie',
        name: 'Indie Pop',
        normalizedKey: 'indie|indie pop',
      },
    ]);

    const screen = await renderScreen({
      mode: 'edit',
      performanceId: 'p1',
    });

    fireEvent.press(screen.getByText('Clear Sub-Genre'));

    await waitFor(() => {
      expect(screen.getByText('Choose or add a sub-genre')).toBeTruthy();
    });
  });

  it('clears selectedGenreId and subGenre when genre does not match a known option', async () => {
    mockGetPerformanceById.mockReturnValue({
      id: 'p1',
      artist: 'Faye Webster',
      venue: '',
      city: '',
      date: '04-21-26',
      billing: '',
      tags: [],
      genre: 'Unknown Genre',
      subGenre: 'Indie Pop',
      showId: 'atlanta-show-04-21-26',
      showName: 'Atlanta Show',
    });

    const screen = await renderScreen({
      mode: 'edit',
      performanceId: 'p1',
    });

    await waitFor(() => {
      expect(screen.getByText('Unknown Genre')).toBeTruthy();
      expect(screen.getByText('Select a genre first')).toBeTruthy();
    });
  });

  it('does nothing when trying to add a sub-genre without a selected genre id', async () => {
    const screen = await renderScreen({ mode: 'add' });

    fireEvent.press(screen.getByText('Add Sub-Genre'));

    expect(screen.queryByText('Confirm Add SubGenre Modal')).toBeNull();
    expect(mockAddSubGenreOption).not.toHaveBeenCalled();
  });
});