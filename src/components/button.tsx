import { ActivityIndicator, Pressable, StyleSheet, type ViewStyle } from 'react-native';

import { colors, fonts, radius, spacing } from '@/theme';

import { AppText } from './app-text';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'destructive';
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
}

/** Full-width button from the Figma component ("Botão"). */
export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  style,
}: ButtonProps) {
  const isPrimary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        (pressed || disabled) && styles.dimmed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={isPrimary ? colors.bg.app : colors.text.primary} />
      ) : (
        <AppText
          style={[
            styles.label,
            isPrimary && styles.primaryLabel,
            variant === 'destructive' && styles.destructiveLabel,
          ]}
        >
          {label}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 52,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  primary: { backgroundColor: colors.text.primary },
  secondary: { borderWidth: 1, borderColor: colors.border.default },
  destructive: { borderWidth: 1, borderColor: colors.border.default },
  dimmed: { opacity: 0.6 },
  label: { fontFamily: fonts.semibold },
  primaryLabel: { color: colors.bg.app },
  destructiveLabel: { color: colors.accent.default },
});
