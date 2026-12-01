import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { useThemeColors } from '../theme/theme';

interface AuthCloseButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}

export function AuthCloseButton({ label, onPress, disabled }: AuthCloseButtonProps) {
  const colors = useThemeColors();

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityLabel={label}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        disabled={disabled}
        hitSlop={8}
        onPress={onPress}
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: colors.surface, borderColor: colors.border },
          (pressed || disabled) && styles.dimmed,
        ]}
      >
        <Ionicons color={colors.text} name="close" size={28} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 56,
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  button: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 12,
  },
  dimmed: { opacity: 0.72 },
});
