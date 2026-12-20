import React from 'react';
import { render } from '@testing-library/react-native';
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
jest.mock('../../features/catalog/components/SearchablePickerField', () => () => null);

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
});
