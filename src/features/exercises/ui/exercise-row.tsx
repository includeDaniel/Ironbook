import { Image } from 'expo-image';
import { ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import type { Exercise } from '@/db/schema';
import { colors, radius, spacing } from '@/theme';

import { equipmentLabel, muscleLabel } from '../domain/labels';

export interface ExerciseRowProps {
  exercise: Exercise;
  onPress: (exercise: Exercise) => void;
}

export function ExerciseRow({ exercise, onPress }: ExerciseRowProps) {
  const subtitle = `${muscleLabel(exercise.primaryMuscle)} · ${equipmentLabel(exercise.equipment)}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${exercise.name}, ${subtitle}`}
      onPress={() => onPress(exercise)}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.thumbnail}>
        {exercise.images[0] ? (
          <Image
            source={exercise.images[0]}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            cachePolicy="disk"
            transition={150}
          />
        ) : null}
      </View>
      <View style={styles.text}>
        <AppText numberOfLines={1}>{exercise.name}</AppText>
        <AppText variant="caption" tone="secondary" numberOfLines={1}>
          {subtitle}
        </AppText>
      </View>
      <ChevronRight color={colors.text.muted} size={18} strokeWidth={1.75} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border.default,
  },
  pressed: { opacity: 0.6 },
  thumbnail: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: colors.bg.surface,
  },
  text: { flex: 1, gap: 2 },
});
