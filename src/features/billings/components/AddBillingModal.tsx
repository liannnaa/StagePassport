import React, { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import AppTextInput from '../../../components/AppTextInput';
import TopSheetModal from '../../../components/TopSheetModal';
import { colors, radius, spacing } from '../../../theme/tokens';

type AddBillingModalProps = {
  visible: boolean;
  initialBillingName?: string;
  onClose: () => void;
  onSave: (billingName: string) => void | Promise<void>;
};

export default function AddBillingModal({
  visible,
  initialBillingName = '',
  onClose,
  onSave,
}: AddBillingModalProps) {
  const [billingName, setBillingName] = useState(initialBillingName);
  const isSaving = useRef(false);

  useEffect(() => {
    if (visible) {
      isSaving.current = false;
      setBillingName(initialBillingName);
    }
  }, [visible, initialBillingName]);

  function handleClose() {
    setBillingName(initialBillingName);
    onClose();
  }

  async function handleSave() {
    if (isSaving.current) return;

    const trimmedName = billingName.trim();

    if (!trimmedName) {
      Alert.alert('Missing required fields', 'Billing name is required.');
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
      title="Add Billing"
      onClose={handleClose}
      onConfirm={handleSave}
      confirmLabel="Save"
    >
      <View style={styles.content}>
        <AppTextInput
          value={billingName}
          onChangeText={setBillingName}
          placeholder="Billing name"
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