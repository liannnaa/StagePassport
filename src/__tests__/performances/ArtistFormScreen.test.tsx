import React from 'react';
import { TextInput } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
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
});
