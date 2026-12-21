import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';

import { AppText } from './app-text';

export interface StepperProps {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  step?: number;
  min?: number;
  max?: number;
  /** Text shown for the value, e.g. "1:30" for seconds. */
  format?: (value: number) => string;
  /** Text shown when the value is null, e.g. "falha". Without it, null is not allowed. */
  emptyLabel?: string;
}

/** "–  value  +" control for small numbers (sets, reps, rest). */
export function Stepper({
  label,
  value,
  onChange,
  step = 1,
  min = 0,
  max = 999,
  format = String,
  emptyLabel,
}: StepperProps) {
  const canBeEmpty = emptyLabel !== undefined;
  const decrement = () => {
    if (value == null) return;
    const next = value - step;
    if (next < min) onChange(canBeEmpty ? null : min);
    else onChange(next);
  };
  const increment = () => onChange(Math.min(max, value == null ? min : value + step));
  const display = value == null ? (emptyLabel ?? '–') : format(value);

  return (
    <View style={styles.row}>
      <AppText tone="secondary" style={styles.label}>
        {label}
      </AppText>
      <View style={styles.control}>
        <StepButton
          symbol="−"
          label={`Diminuir ${label.toLowerCase()}`}
          onPress={decrement}
          disabled={value == null}
        />
        <AppText variant="metric" style={styles.value} accessibilityLabel={`${label}: ${display}`}>
          {display}
        </AppText>
        <StepButton
          symbol="+"
          label={`Aumentar ${label.toLowerCase()}`}
          onPress={increment}
          disabled={value != null && value >= max}
        />
      </View>
    </View>
  );
}

function StepButton({
  symbol,
  label,
  onPress,
  disabled,
}: {
  symbol: string;
  label: string;
  onPress: () => void;
  disabled: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [styles.button, (pressed || disabled) && styles.dimmed]}
    >
      <AppText variant="heading">{symbol}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { flex: 1 },
  control: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  button: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg.surface2,
  },
  dimmed: { opacity: 0.4 },
  value: { minWidth: 64, textAlign: 'center', fontSize: 20 },
});
