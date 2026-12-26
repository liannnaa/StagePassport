import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import ScreenContainer from '../../../components/ScreenContainer';
import { useAuth } from '../../auth/context/AuthContext';
import { DeleteAccountTimeoutError } from '../../auth/services/authService';
import DeleteAccountModal from '../components/DeleteAccountModal';
import { colors, radius, spacing } from '../../../theme/tokens';

export default function SettingsScreen({ navigation }: any) {
  const { logOut, deleteAccount } = useAuth();
  const [isDeleteVisible, setIsDeleteVisible] = useState(false);
  const { appEnv, firebaseProjectId } = Constants.expoConfig?.extra ?? {};

  return (
    <ScreenContainer
      showHeader
      title="Settings"
      showBackButton
      onBackPress={() => navigation.goBack()}
    >
      <View style={styles.container}>
        <SettingsCard
          title="Manage Catalog"
          subtitle="Billings, tags, venues, genres"
          onPress={() => navigation.navigate('ManageCatalog')}
        />

        <SettingsCard
          title="Credits"
          subtitle="Icon attributions"
          onPress={() => navigation.navigate('Credits')}
        />

        <SettingsCard
          title="Log Out"
          subtitle="Sign out of your account"
          destructive
          onPress={() =>
            Alert.alert(
              'Log out',
              'Are you sure you want to log out?',
              [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Log Out', style: 'destructive', onPress: logOut },
              ]
            )
          }
        />

        <SettingsCard
          title="Delete Account"
          subtitle="Permanently delete your account and data"
          destructive
          onPress={() =>
            Alert.alert(
              'Delete account',
              'This permanently deletes your account and all your shows. It can\'t be undone.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Continue',
                  style: 'destructive',
                  onPress: () => setIsDeleteVisible(true),
                },
              ]
            )
          }
        />

        {appEnv !== 'production' && (
          <Text style={styles.environment}>
            Firebase project: {firebaseProjectId}
          </Text>
        )}
      </View>

      <DeleteAccountModal
        visible={isDeleteVisible}
        onClose={() => setIsDeleteVisible(false)}
        onDelete={async (password) => {
          try {
            await deleteAccount(password);
          } catch (error) {
            showDeleteError(error);
          }
        }}
      />
    </ScreenContainer>
  );
}

function showDeleteError(error: unknown) {
  const errorCode = getErrorCode(error);

  if (
    errorCode === 'auth/invalid-credential' ||
    errorCode === 'auth/wrong-password'
  ) {
    Alert.alert('Incorrect password', 'The password you entered is incorrect.');
  } else if (errorCode === 'auth/network-request-failed') {
    Alert.alert(
      'No connection',
      'Nothing was deleted. Check your connection and try again.'
    );
  } else if (errorCode === 'auth/too-many-requests') {
    Alert.alert('Too many attempts', 'Please wait a moment and try again.');
  } else {
    Alert.alert(
      'Couldn\'t finish deleting',
      error instanceof DeleteAccountTimeoutError
        ? 'Check your connection and try again. Your account wasn\'t deleted, so you can retry.'
        : 'Something went wrong. Your account wasn\'t deleted, so you can try again.'
    );
  }
}

function getErrorCode(error: unknown): string | null {
  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof (error as { code?: unknown }).code === 'string'
  ) {
    return (error as { code: string }).code;
  }

  return null;
}

function SettingsCard({
  title,
  subtitle,
  onPress,
  destructive,
}: {
  title: string;
  subtitle: string;
  onPress: () => void;
  destructive?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        pressed && styles.pressed,
      ]}
    >
      <Text
        style={[
          styles.title,
          destructive && { color: colors.destructive },
        ]}
      >
        {title}
      </Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: spacing.lg,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  pressed: {
    opacity: 0.85,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  environment: {
    color: colors.textSecondary,
    fontSize: 12,
    textAlign: 'center',
  },
});