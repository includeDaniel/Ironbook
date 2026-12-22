import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Check } from '@/components/icons';
import type { ExerciseSet, MeasurementType } from '@/db/schema';
import { colors, radius, spacing, typography } from '@/theme';

import { useWeightFormat } from '@/features/settings/ui/use-settings';
import type { WeightFormat } from '@/features/settings/domain/weight-unit';

import { parseReps } from '../domain/format';
import type { LoggedSet } from '../domain/session-plan';
import type { SetPatch } from '../data/session-repository';

export interface SetRowProps {
  set: ExerciseSet;
  /** "A", "P", "1"… */
  label: string;
  previous?: LoggedSet;
  measurementType: MeasurementType;
  /** Shown as the reps placeholder when there is nothing from last time. */
  targetReps: number | null;
  onChange: (patch: SetPatch) => void;
  /** Called when the set is marked done, to start the rest timer. */
  onComplete: () => void;
  /** Opens the set's options (type, remove). From the set number or a long press. */
  onOpenMenu: () => void;
}

const toText = (value: number | null | undefined, format: (n: number) => string = String) =>
  value == null ? '' : format(value);

/** One line of the sets table: previous, weight, reps (or seconds) and the done check. */
export function SetRow(props: SetRowProps) {
  const weights = useWeightFormat();
  // Remount when the unit changes so the typed text is shown in the new unit.
  return <SetRowContent key={weights.unit} {...props} weights={weights} />;
}

function SetRowContent({
  weights,
  set,
  label,
  previous,
  measurementType,
  targetReps,
  onChange,
  onComplete,
  onOpenMenu,
}: SetRowProps & { weights: WeightFormat }) {
  const isTime = measurementType === 'time';
  const countOf = (s: { reps: number | null; durationSeconds?: number | null } | undefined) =>
    isTime ? s?.durationSeconds : s?.reps;

  const [weight, setWeight] = useState(toText(set.weightKg, weights.number));
  const [count, setCount] = useState(toText(countOf(set)));
  const countInput = useRef<ComponentRef<typeof TextInput>>(null);

  const countPatch = (value: number | null): SetPatch =>
    isTime ? { durationSeconds: value } : { reps: value };

  // The typed weight in kg. Text that still shows the stored value keeps it as is,
  // so an unchanged value in lb doesn't drift through rounding.
  const typedWeight = () =>
    weight === toText(set.weightKg, weights.number) ? set.weightKg : weights.parse(weight);

  const commitWeight = () => {
    const value = typedWeight();
    if (value !== set.weightKg) onChange({ weightKg: value });
  };
  const commitCount = () => {
    const value = parseReps(count);
    if (value !== countOf(set)) onChange(countPatch(value));
  };

  const toggleDone = () => {
    if (set.isCompleted) {
      onChange({ isCompleted: false });
      return;
    }
    // Empty fields take the placeholder: last time's values, or the target reps.
    const weightKg = typedWeight() ?? previous?.weightKg ?? null;
    const value = parseReps(count) ?? countOf(previous) ?? (isTime ? null : targetReps);
    if (value == null) {
      countInput.current?.focus();
      return;
    }
    setWeight(toText(weightKg, weights.number));
    setCount(String(value));
    onChange({ weightKg, ...countPatch(value), isCompleted: true });
    onComplete();
  };

  const previousText = previous
    ? isTime
      ? previous.durationSeconds != null
        ? `${previous.durationSeconds} s`
        : '–'
      : weights.setPair(previous.weightKg, previous.reps)
    : '–';
  const countPlaceholder = toText(countOf(previous) ?? (isTime ? null : targetReps));

  return (
    <Pressable onLongPress={onOpenMenu} delayLongPress={350} style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Série ${label}`}
        accessibilityHint="Mudar o tipo ou apagar a série"
        hitSlop={8}
        onPress={onOpenMenu}
        style={({ pressed }) => [styles.labelChip, pressed && styles.pressed]}
      >
        <AppText variant="caption" tone="secondary">
          {label}
        </AppText>
      </Pressable>
      <AppText tone="muted" style={styles.previous} numberOfLines={1}>
        {previousText}
      </AppText>
      <TextInput
        value={weight}
        onChangeText={setWeight}
        onEndEditing={commitWeight}
        placeholder={toText(previous?.weightKg, weights.number) || '–'}
        placeholderTextColor={colors.text.muted}
        selectionColor={colors.accent.default}
        keyboardType="decimal-pad"
        selectTextOnFocus
        accessibilityLabel={`Peso da série ${label}`}
        style={[styles.input, styles.weight]}
      />
      <TextInput
        ref={countInput}
        value={count}
        onChangeText={setCount}
        onEndEditing={commitCount}
        placeholder={countPlaceholder || '–'}
        placeholderTextColor={colors.text.muted}
        selectionColor={colors.accent.default}
        keyboardType="number-pad"
        selectTextOnFocus
        accessibilityLabel={`${isTime ? 'Segundos' : 'Repetições'} da série ${label}`}
        style={[styles.input, styles.count]}
      />
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: set.isCompleted }}
        accessibilityLabel={`Série ${label} feita`}
        hitSlop={8}
        onPress={toggleDone}
        style={[styles.check, set.isCompleted && styles.checkDone]}
      >
        {set.isCompleted ? <Check size={16} color={colors.bg.app} strokeWidth={2.5} /> : null}
      </Pressable>
    </Pressable>
  );
}

/** Column headers matching SetRow's layout. */
export function SetTableHeader({ measurementType }: { measurementType: MeasurementType }) {
  const { unit } = useWeightFormat();
  return (
    <View style={[styles.row, styles.header]}>
      <AppText variant="caption" tone="muted" style={[styles.labelChip, styles.center]}>
        #
      </AppText>
      <AppText variant="caption" tone="muted" style={styles.previous}>
        Anterior
      </AppText>
      <AppText variant="caption" tone="muted" style={[styles.weight, styles.center]}>
        {unit}
      </AppText>
      <AppText variant="caption" tone="muted" style={[styles.count, styles.center]}>
        {measurementType === 'time' ? 'Seg' : 'Reps'}
      </AppText>
      <View style={styles.checkSpace} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 56,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border.default,
  },
  header: { minHeight: 32 },
  labelChip: {
    width: 28,
    height: 28,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg.surface,
  },
  pressed: { opacity: 0.6 },
  previous: { flex: 1 },
  center: { textAlign: 'center' },
  input: {
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: colors.bg.surface,
    color: colors.text.primary,
    textAlign: 'center',
    ...typography.body,
    fontVariant: ['tabular-nums'],
    paddingVertical: 0,
  },
  weight: { width: 72 },
  count: { width: 56 },
  check: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.text.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkDone: { backgroundColor: colors.status.success, borderColor: colors.status.success },
  checkSpace: { width: 28 },
});
