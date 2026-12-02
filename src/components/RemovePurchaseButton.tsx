import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';
import { useThemeColors } from '../theme/theme';
import { Spinner } from './primitives/Spinner';

export function RemovePurchaseButton({ item, armed, removing, disabled, onPress }: {
  item: string;
  armed: boolean;
  removing: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const colors = useThemeColors();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(armed ? 'purchase.confirmRemove' : 'purchase.remove', { item })}
      accessibilityState={{ disabled, busy: removing }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, armed && { backgroundColor: colors.danger }]}
    >
      {removing ? <Spinner size="small" color={colors.mutedText} /> : (
        <Ionicons name="close" size={22} color={armed ? '#FFFFFF' : colors.mutedText} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
});
