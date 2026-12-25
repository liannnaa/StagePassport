import React, { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import AppTextInput from '../../../components/AppTextInput';
import TopSheetModal from '../../../components/TopSheetModal';
import { colors, radius, spacing } from '../../../theme/tokens';

type AddGenreModalProps = {
  visible: boolean;
  initialGenreName?: string;
  onClose: () => void;
  onSave: (genreName: string) => void | Promise<void>;
};

export default function AddGenreModal({
  visible,
  initialGenreName = '',
  onClose,
  onSave,
}: AddGenreModalProps) {
  const [genreName, setGenreName] = useState(initialGenreName);
  const isSaving = useRef(false);

  useEffect(() => {
    if (visible) {
      isSaving.current = false;
      setGenreName(initialGenreName);
    }
  }, [visible, initialGenreName]);

  function handleClose() {
    setGenreName(initialGenreName);
    onClose();
  }

  async function handleSave() {
    if (isSaving.current) return;

    const trimmedName = genreName.trim();

    if (!trimmedName) {
      Alert.alert('Missing required fields', 'Genre name is required.');
      return;
    }

    isSaving.current = true;
    try {
      await onSave(trimmedName);
    } finally {
      isSaving.current = false;
    }
  }

  return (
    <TopSheetModal
      visible={visible}
      title="Add Genre"
      onClose={handleClose}
      onConfirm={handleSave}
      confirmLabel="Save"
    >
      <View style={styles.content}>
        <AppTextInput
          value={genreName}
          onChangeText={setGenreName}
          placeholder="Genre name"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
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
  input: {
    backgroundColor: colors.inputBackground,
    borderRadius: radius.md,
    color: colors.textPrimary,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: spacing.md,
  },
});