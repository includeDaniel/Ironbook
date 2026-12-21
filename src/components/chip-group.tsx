import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';

import { AppText } from './app-text';

export interface ChipOption<T extends string> {
  id: T;
  label: string;
}

export interface ChipGroupProps<T extends string> {
  label: string;
  options: readonly ChipOption<T>[];
  value: T | null;
  onChange: (value: T | null) => void;
  /** Lets a second tap on the selected chip clear the choice. */
  allowNone?: boolean;
  error?: string;
}

/** Single choice from a few options, shown as wrapping chips. */
export function ChipGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  allowNone = false,
  error,
}: ChipGroupProps<T>) {
  return (
    <View style={styles.container} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <AppText variant="caption" tone="secondary">
        {label}
      </AppText>
      <View style={styles.chips}>
        {options.map((option) => {
          const selected = option.id === value;
          return (
            <Pressable
              key={option.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              onPress={() => onChange(selected && allowNone ? null : option.id)}
              style={({ pressed }) => [
                styles.chip,
                selected && styles.selected,
                pressed && styles.pressed,
              ]}
            >
              <AppText variant="caption" style={selected ? styles.selectedText : undefined}>
                {option.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      {error ? (
        <AppText variant="caption" tone="accent">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  selected: { backgroundColor: colors.text.primary, borderColor: colors.text.primary },
  selectedText: { color: colors.bg.app },
  pressed: { opacity: 0.6 },
});
