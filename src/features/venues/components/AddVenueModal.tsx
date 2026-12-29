import React, { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import AppTextInput from '../../../components/AppTextInput';
import TopSheetModal from '../../../components/TopSheetModal';
import { colors, radius, spacing } from '../../../theme/tokens';

type AddVenueModalProps = {
  visible: boolean;
  initialVenueName?: string;
  onClose: () => void;
  onSave: (venueName: string, city: string) => void | Promise<void>;
};

export default function AddVenueModal({
  visible,
  initialVenueName = '',
  onClose,
  onSave,
}: AddVenueModalProps) {
  const [venueName, setVenueName] = useState(initialVenueName);
  const [city, setCity] = useState('');
  const isSaving = useRef(false);

  useEffect(() => {
    if (visible) {
      isSaving.current = false;
      setVenueName(initialVenueName);
      setCity('');
    }
  }, [visible, initialVenueName]);

  function handleClose() {
    setVenueName(initialVenueName);
    setCity('');
    onClose();
  }

  async function handleSave() {
    if (isSaving.current) return;

    const trimmedName = venueName.trim();
    const trimmedCity = city.trim();

    if (!trimmedName || !trimmedCity) {
      const message = trimmedName
        ? 'City is required.'
        : trimmedCity
          ? 'Venue name is required.'
          : 'Venue name and city are required.';
      Alert.alert('Missing required fields', message);
      return;
    }

    isSaving.current = true;
    try {
      await onSave(trimmedName, trimmedCity);
    } finally {
      isSaving.current = false;
    }
  }

  return (
    <TopSheetModal
      visible={visible}
      title="Add Venue"
      onClose={handleClose}
      onConfirm={handleSave}
      confirmLabel="Save"
    >
      <View style={styles.content}>
        <AppTextInput
          value={venueName}
          onChangeText={setVenueName}
          placeholder="Venue name"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          autoFocus
        />

        <AppTextInput
          value={city}
          onChangeText={setCity}
          placeholder="City"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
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