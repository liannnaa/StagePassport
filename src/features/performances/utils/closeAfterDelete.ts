import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../../navigation/types';

// The screen under a form shows the record it edits, so after a delete skip past that screen too.
export function closeAfterDelete(
  navigation: NativeStackNavigationProp<RootStackParamList>,
  deletedScreen: keyof RootStackParamList
) {
  const { routes } = navigation.getState();

  if (routes[routes.length - 2]?.name === deletedScreen) {
    navigation.pop(2);
  } else if (navigation.canGoBack()) {
    navigation.goBack();
  } else {
    navigation.navigate('MainTabs');
  }
}
