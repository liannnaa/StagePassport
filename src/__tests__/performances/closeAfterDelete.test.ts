import { closeAfterDelete } from '../../features/performances/utils/closeAfterDelete';

function mockNavigation(routeNames: string[]) {
  return {
    getState: () => ({ routes: routeNames.map((name) => ({ name })) }),
    canGoBack: () => routeNames.length > 1,
    goBack: jest.fn(),
    pop: jest.fn(),
    navigate: jest.fn(),
  };
}

describe('closeAfterDelete', () => {
  it('goes back past the screen showing the deleted record', () => {
    const navigation = mockNavigation(['MainTabs', 'PerformanceDetail', 'PerformanceForm']);

    closeAfterDelete(navigation as any, 'PerformanceDetail');

    expect(navigation.pop).toHaveBeenCalledWith(2);
    expect(navigation.goBack).not.toHaveBeenCalled();
  });

  it('goes back one screen when a different screen is underneath', () => {
    const navigation = mockNavigation(['MainTabs', 'ArtistForm']);

    closeAfterDelete(navigation as any, 'GroupedPerformances');

    expect(navigation.goBack).toHaveBeenCalledTimes(1);
    expect(navigation.pop).not.toHaveBeenCalled();
  });

  it('opens the main tabs when there is nothing to go back to', () => {
    const navigation = mockNavigation(['ConcertForm']);

    closeAfterDelete(navigation as any, 'GroupedPerformances');

    expect(navigation.navigate).toHaveBeenCalledWith('MainTabs');
    expect(navigation.goBack).not.toHaveBeenCalled();
    expect(navigation.pop).not.toHaveBeenCalled();
  });
});
