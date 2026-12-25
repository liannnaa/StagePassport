import React, { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import AppTextInput from '../../../components/AppTextInput';
import TopSheetModal from '../../../components/TopSheetModal';
import { colors, radius, spacing } from '../../../theme/tokens';

type AddTagModalProps = {
  visible: boolean;
  initialTagName?: string;
  onClose: () => void;
  onSave: (tagName: string) => void | Promise<void>;
};

export default function AddTagModal({
  visible,
  initialTagName = '',
  onClose,
  onSave,
}: AddTagModalProps) {
  const [tagName, setTagName] = useState(initialTagName);
  const isSaving = useRef(false);

  useEffect(() => {
    if (visible) {
      isSaving.current = false;
      setTagName(initialTagName);
    }
  }, [visible, initialTagName]);

  function handleClose() {
    setTagName(initialTagName);
    onClose();
  }

  async function handleSave() {
    if (isSaving.current) return;

    const trimmedName = tagName.trim();

    if (!trimmedName) {
      Alert.alert('Missing required fields', 'Tag name is required.');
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
      title="Add Tag"
      onClose={handleClose}
      onConfirm={handleSave}
      confirmLabel="Save"
    >
      <View style={styles.content}>
        <AppTextInput
          value={tagName}
          onChangeText={setTagName}
          placeholder="Tag name"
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