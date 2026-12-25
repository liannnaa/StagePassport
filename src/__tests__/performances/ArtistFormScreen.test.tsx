import React from 'react';
import { Alert, TextInput } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import ArtistFormScreen from '../../features/performances/screens/ArtistFormScreen';

const mockUsePerformances = jest.fn();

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

const performance = {
  id: 'p1',
  artist: 'mitski',
  showName: 'Mitski Live',
  venue: 'The Eastern',
  city: 'Atlanta',
  date: '04-22-26',
  billing: '',
  tags: [],
  genre: '',
  subGenre: '',
  showId: 'mitski-live|04-22-26|the-eastern|atlanta',
};

describe('ArtistFormScreen', () => {
  it('starts with the most used spelling, not the first one', () => {
    mockUsePerformances.mockReturnValue({
      venueOptions: [],
      genreOptions: [],
      billingOptions: [],
      tagOptions: [],
      getSubGenreOptionsByGenreId: () => [],
      getPerformancesByArtistName: () => [
        performance,
        { ...performance, id: 'p2', artist: 'Mitski', date: '04-21-26' },
        { ...performance, id: 'p3', artist: 'Mitski', date: '04-20-26' },
      ],
    });

    const screen = render(
      <ArtistFormScreen
        route={{ key: '1', name: 'ArtistForm', params: { mode: 'edit', artistName: 'Mitski' } } as any}
        navigation={{ canGoBack: () => true, goBack: jest.fn(), navigate: jest.fn() } as any}
      />
    );

    expect(screen.getByDisplayValue('Mitski')).toBeTruthy();
    expect(screen.queryByDisplayValue('mitski')).toBeNull();
  });

  describe('genre autofill', () => {
    const artistGenres: Record<string, { genre: string; subGenre: string }> = {
      'Faye Webster': { genre: 'Indie', subGenre: 'Indie Pop' },
      'Green Day': { genre: 'Rock', subGenre: 'Punk' },
    };

    function renderForm(params: object, performances: unknown[] = []) {
      mockUsePerformances.mockReturnValue({
        venueOptions: [],
        genreOptions: [
          { id: 'indie', name: 'Indie', normalizedName: 'indie' },
          { id: 'rock', name: 'Rock', normalizedName: 'rock' },
        ],
        billingOptions: [],
        tagOptions: [],
        getSubGenreOptionsByGenreId: () => [],
        getPerformancesByArtistName: () => performances,
        getArtistGenreDefault: (artistName: string) => artistGenres[artistName],
      });

      return render(
        <ArtistFormScreen
          route={{ key: '1', name: 'ArtistForm', params } as any}
          navigation={{ canGoBack: () => true, goBack: jest.fn(), navigate: jest.fn() } as any}
        />
      );
    }

    function genreAndSubGenre(screen: ReturnType<typeof render>) {
      return ['Genre', 'Sub-Genre'].map((label) =>
        screen.getAllByTestId(label).map((field) => field.props.children)
      );
    }

    function changeArtist(screen: ReturnType<typeof render>, artist: string) {
      fireEvent.changeText(screen.UNSAFE_getAllByType(TextInput)[0], artist);
    }

    it("changes to the new artist's genre and sub-genre", () => {
      const screen = renderForm({ mode: 'add' });

      changeArtist(screen, 'Faye Webster');
      expect(genreAndSubGenre(screen)).toEqual([['Indie'], ['Indie Pop']]);
      changeArtist(screen, 'Green Day');

      expect(genreAndSubGenre(screen)).toEqual([['Rock'], ['Punk']]);
    });

    it('clears both when the new artist has no genre', () => {
      const screen = renderForm({ mode: 'add' });

      changeArtist(screen, 'Faye Webster');
      changeArtist(screen, 'Nobody');

      expect(genreAndSubGenre(screen)).toEqual([[''], ['']]);
    });

    it('keeps a genre chosen by hand', () => {
      const screen = renderForm({ mode: 'add' });

      fireEvent.press(screen.getByTestId('Genre'));
      changeArtist(screen, 'Green Day');

      expect(genreAndSubGenre(screen)).toEqual([['Indie'], ['']]);
    });

    it("keeps each saved show's genre when the artist is renamed", () => {
      const screen = renderForm({ mode: 'edit', artistName: 'mitski' }, [
        { ...performance, genre: 'Indie', subGenre: 'Indie Pop' },
        { ...performance, id: 'p2', genre: 'Rock', subGenre: 'Punk' },
      ]);

      changeArtist(screen, 'Green Day');

      expect(genreAndSubGenre(screen)).toEqual([
        ['Indie', 'Rock'],
        ['Indie Pop', 'Punk'],
      ]);
    });
  });

  describe('closing', () => {
    const mockUpdateArtistPerformances = jest.fn();
    const mockDeleteArtistPerformances = jest.fn();
    const navigation = {
      getState: () => ({
        routes: [{ name: 'MainTabs' }, { name: 'GroupedPerformances' }, { name: 'ArtistForm' }],
      }),
      canGoBack: () => true,
      goBack: jest.fn(),
      pop: jest.fn(),
      navigate: jest.fn(),
    };

    function mockArtist(performances: unknown[]) {
      mockUsePerformances.mockReturnValue({
        venueOptions: [],
        genreOptions: [],
        billingOptions: [],
        tagOptions: [],
        getSubGenreOptionsByGenreId: () => [],
        getPerformancesByArtistName: () => performances,
        getArtistGenreDefault: () => undefined,
        updateArtistPerformances: mockUpdateArtistPerformances,
        deleteArtistPerformances: mockDeleteArtistPerformances,
      });
    }

    function tree() {
      return (
        <ArtistFormScreen
          route={{ key: '1', name: 'ArtistForm', params: { mode: 'edit', artistName: 'mitski' } } as any}
          navigation={navigation as any}
        />
      );
    }

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('keeps the form on screen while a rename saves and closes', async () => {
      let finishSave!: () => void;
      mockUpdateArtistPerformances.mockReturnValue(
        new Promise<void>((resolve) => {
          finishSave = resolve;
        })
      );
      mockArtist([performance]);
      const screen = render(tree());

      fireEvent.changeText(screen.getByDisplayValue('mitski'), 'Mitski');
      await act(async () => {
        fireEvent.press(screen.getByText('Save Changes'));
      });
      mockArtist([]);
      screen.rerender(tree());

      expect(screen.queryByText('Artist not found.')).toBeNull();
      expect(screen.getByDisplayValue('Mitski')).toBeTruthy();

      await act(async () => finishSave());

      expect(navigation.goBack).toHaveBeenCalledTimes(1);
      expect(screen.queryByText('Artist not found.')).toBeNull();
    });

    async function pressDelete(choice: 'Delete' | 'Cancel') {
      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
      mockArtist([performance]);
      const screen = render(tree());
      fireEvent.press(screen.getByText('Delete Artist'));

      const buttons = alertSpy.mock.calls[0][2]!;
      await act(async () => {
        await buttons.find((button) => button.text === choice)!.onPress?.();
      });

      return { screen, alertSpy };
    }

    it('goes back past the deleted artist screen', async () => {
      mockDeleteArtistPerformances.mockResolvedValue(undefined);

      const { screen } = await pressDelete('Delete');
      mockArtist([]);
      screen.rerender(tree());

      expect(mockDeleteArtistPerformances).toHaveBeenCalledWith('mitski');
      expect(navigation.pop).toHaveBeenCalledWith(2);
      expect(navigation.goBack).not.toHaveBeenCalled();
      expect(screen.queryByText('Artist not found.')).toBeNull();
    });

    it('stays open when the delete is canceled', async () => {
      await pressDelete('Cancel');

      expect(mockDeleteArtistPerformances).not.toHaveBeenCalled();
      expect(navigation.pop).not.toHaveBeenCalled();
      expect(navigation.goBack).not.toHaveBeenCalled();
    });

    it('stays open when the delete fails', async () => {
      mockDeleteArtistPerformances.mockRejectedValue(new Error('Network failed'));

      const { screen, alertSpy } = await pressDelete('Delete');

      expect(alertSpy).toHaveBeenLastCalledWith('Delete failed', 'Network failed');
      expect(navigation.pop).not.toHaveBeenCalled();
      expect(navigation.goBack).not.toHaveBeenCalled();
      expect(screen.getByText('Delete Artist')).toBeEnabled();
    });

    it('unlocks Save and Delete after a failed save', async () => {
      jest.spyOn(Alert, 'alert').mockImplementation(() => {});
      mockUpdateArtistPerformances.mockRejectedValueOnce(new Error('Network failed'));
      mockArtist([performance]);
      const screen = render(tree());

      await act(async () => {
        fireEvent.press(screen.getByText('Save Changes'));
      });

      expect(navigation.goBack).not.toHaveBeenCalled();
      expect(screen.getByText('Save Changes')).toBeEnabled();
      expect(screen.getByText('Delete Artist')).toBeEnabled();
    });
  });
});
