import React, { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import AppTextInput from '../../../components/AppTextInput';
import TopSheetModal from '../../../components/TopSheetModal';
import { colors, radius, spacing } from '../../../theme/tokens';

type DeleteAccountModalProps = {
  visible: boolean;
  onClose: () => void;
  onDelete: (password: string) => Promise<void>;
};

export default function DeleteAccountModal({
  visible,
  onClose,
  onDelete,
}: DeleteAccountModalProps) {
  const [password, setPassword] = useState('');
  const isDeleting = useRef(false);

  useEffect(() => {
    if (visible) {
      isDeleting.current = false;
      setPassword('');
    }
  }, [visible]);

  function handleClose() {
    if (isDeleting.current) return;
    onClose();
  }

  async function handleDelete() {
    if (isDeleting.current) return;

    if (!password) {
      Alert.alert('Missing required fields', 'Password is required.');
      return;
    }

    isDeleting.current = true;
    try {
      await onDelete(password);
    } finally {
      isDeleting.current = false;
    }
  }

  return (
    <TopSheetModal
      visible={visible}
      title="Delete Account"
      onClose={handleClose}
      onConfirm={handleDelete}
      confirmLabel="Delete"
      destructive
    >
      <View style={styles.content}>
        <Text style={styles.message}>
          Enter your password to permanently delete your account and all of
          your shows.
        </Text>
        <AppTextInput
          value={password}
          onChangeText={setPassword}
          placeholder="Password"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          secureTextEntry
          autoCapitalize="none"
          autoFocus
        />
      </View>
    </TopSheetModal>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
  },
  message: {
    color: colors.textSecondary,
    fontSize: 14,
    marginBottom: spacing.md,
  },
  input: {
    backgroundColor: colors.inputBackground,
    borderRadius: radius.md,
    color: colors.textPrimary,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: spacing.md,
  },
});
