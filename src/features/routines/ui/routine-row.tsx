import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { ChevronRight } from '@/components/icons';
import { colors, spacing } from '@/theme';

import type { RoutineSummary } from '../data/routine-repository';

export function exerciseCountLabel(count: number): string {
  return count === 1 ? '1 exercício' : `${count} exercícios`;
}

export function RoutineRow({
  routine,
  onPress,
}: {
  routine: RoutineSummary;
  onPress: (routine: RoutineSummary) => void;
}) {
  const subtitle = exerciseCountLabel(routine.exerciseCount);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${routine.name}, ${subtitle}`}
      onPress={() => onPress(routine)}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.text}>
        <AppText numberOfLines={1}>{routine.name}</AppText>
        <AppText variant="caption" tone="secondary">
          {subtitle}
        </AppText>
      </View>
      <ChevronRight color={colors.text.muted} size={18} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingVertical: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border.default,
  },
  pressed: { opacity: 0.6 },
  text: { flex: 1, gap: 2 },
});
