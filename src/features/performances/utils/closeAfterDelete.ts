import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../../navigation/types';
import type { Performance } from '../types/performance';
import { getGroupKey } from './grouping';

type Navigation = NativeStackNavigationProp<RootStackParamList>;
type Route = ReturnType<Navigation['getState']>['routes'][number];

// Screens under this one may only show the deleted record, so skip each of them too.
export function closeAfterDelete(navigation: Navigation, showsDeleted: (route: Route) => boolean) {
  const { routes } = navigation.getState();
  let skipped = 0;

  while (skipped < routes.length - 2 && showsDeleted(routes[routes.length - 2 - skipped])) {
    skipped += 1;
  }

  if (skipped > 0) {
    navigation.pop(skipped + 1);
  } else if (navigation.canGoBack()) {
    navigation.goBack();
  } else {
    navigation.navigate('MainTabs');
  }
}

export function isOnlyPerformanceInGroup(
  route: Route,
  performance: Performance,
  performances: Performance[]
) {
  if (route.name !== 'GroupedPerformances') return false;

  const { mode } = route.params as RootStackParamList['GroupedPerformances'];
  const key = getGroupKey(performance, mode);

  return performances.filter((item) => getGroupKey(item, mode) === key).length === 1;
}
