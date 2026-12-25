import {
  closeAfterDelete,
  isOnlyPerformanceInGroup,
} from '../../features/performances/utils/closeAfterDelete';

function mockNavigation(routeNames: string[]) {
  return {
    getState: () => ({ routes: routeNames.map((name) => ({ name })) }),
    canGoBack: () => routeNames.length > 1,
    goBack: jest.fn(),
    pop: jest.fn(),
    navigate: jest.fn(),
  };
}

const showsDetail = (route: { name: string }) => route.name === 'PerformanceDetail';

describe('closeAfterDelete', () => {
  it('goes back past the screen showing the deleted record', () => {
    const navigation = mockNavigation(['MainTabs', 'PerformanceDetail', 'PerformanceForm']);

    closeAfterDelete(navigation as any, showsDetail);

    expect(navigation.pop).toHaveBeenCalledWith(2);
    expect(navigation.goBack).not.toHaveBeenCalled();
  });

  it('goes back past every screen that shows it, stopping at the first that does not', () => {
    const navigation = mockNavigation([
      'MainTabs',
      'ArtistForm',
      'GroupedPerformances',
      'PerformanceDetail',
      'PerformanceForm',
    ]);

    closeAfterDelete(
      navigation as any,
      (route) => route.name === 'GroupedPerformances' || route.name === 'PerformanceDetail'
    );

    expect(navigation.pop).toHaveBeenCalledWith(3);
  });

  it('never goes back past the first screen', () => {
    const navigation = mockNavigation(['PerformanceDetail', 'PerformanceForm']);

    closeAfterDelete(navigation as any, showsDetail);

    expect(navigation.goBack).toHaveBeenCalledTimes(1);
    expect(navigation.pop).not.toHaveBeenCalled();
  });

  it('goes back one screen when a different screen is underneath', () => {
    const navigation = mockNavigation(['MainTabs', 'ArtistForm']);

    closeAfterDelete(navigation as any, showsDetail);

    expect(navigation.goBack).toHaveBeenCalledTimes(1);
    expect(navigation.pop).not.toHaveBeenCalled();
  });

  it('opens the main tabs when there is nothing to go back to', () => {
    const navigation = mockNavigation(['ConcertForm']);

    closeAfterDelete(navigation as any, showsDetail);

    expect(navigation.navigate).toHaveBeenCalledWith('MainTabs');
    expect(navigation.goBack).not.toHaveBeenCalled();
    expect(navigation.pop).not.toHaveBeenCalled();
  });
});

describe('isOnlyPerformanceInGroup', () => {
  const faye = { id: 'p1', artist: 'Faye Webster', showId: 'atlanta-show|04-21-26|fox|atlanta' };
  const lomelda = { id: 'p2', artist: 'Lomelda', showId: faye.showId };
  const fayeAgain = { id: 'p3', artist: ' faye webster ', showId: 'other|05-01-26||' };

  const concertRoute = { name: 'GroupedPerformances', params: { mode: 'concert' } };
  const artistRoute = { name: 'GroupedPerformances', params: { mode: 'artist' } };

  it('is true for a concert screen with only this performance', () => {
    expect(isOnlyPerformanceInGroup(concertRoute as any, faye as any, [faye, fayeAgain] as any)).toBe(true);
  });

  it('is false for a concert screen with other performances', () => {
    expect(isOnlyPerformanceInGroup(concertRoute as any, faye as any, [faye, lomelda] as any)).toBe(false);
  });

  it('matches artists ignoring case and outer spaces', () => {
    expect(isOnlyPerformanceInGroup(artistRoute as any, faye as any, [faye, fayeAgain] as any)).toBe(false);
    expect(isOnlyPerformanceInGroup(artistRoute as any, faye as any, [faye, lomelda] as any)).toBe(true);
  });

  it('is false for screens that are not a concert or artist', () => {
    expect(isOnlyPerformanceInGroup({ name: 'MainTabs' } as any, faye as any, [faye] as any)).toBe(false);
  });
});
