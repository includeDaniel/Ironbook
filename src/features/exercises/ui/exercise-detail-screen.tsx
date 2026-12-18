import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { colors, radius, spacing } from '@/theme';

import { equipmentLabel, muscleLabel } from '../domain/labels';
import { useExercise } from './use-exercises';

const FRAME_LABELS = ['Início', 'Fim'];

export function ExerciseDetailScreen({ id }: { id: string }) {
  const exercise = useExercise(id);
  const [frame, setFrame] = useState(0);

  if (!exercise) {
    return (
      <Screen>
        <ScreenHeader title="Exercício não encontrado" showBack />
      </Screen>
    );
  }

  const secondary = exercise.secondaryMuscles.map(muscleLabel).join(', ');

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ScreenHeader title={exercise.name} showBack />

        {exercise.images.length > 0 && (
          <View style={styles.media}>
            <Image
              source={exercise.images[frame] ?? exercise.images[0]}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              cachePolicy="disk"
              transition={150}
              accessibilityLabel={`${exercise.name}, posição ${FRAME_LABELS[frame] ?? frame + 1}`}
            />
            {exercise.images.length > 1 && (
              <View style={styles.segmented}>
                {exercise.images.map((_, index) => (
                  <Pressable
                    key={index}
                    accessibilityRole="button"
                    accessibilityState={{ selected: index === frame }}
                    onPress={() => setFrame(index)}
                    style={[styles.segment, index === frame && styles.segmentActive]}
                  >
                    <AppText variant="caption" tone={index === frame ? 'primary' : 'secondary'}>
                      {FRAME_LABELS[index] ?? String(index + 1)}
                    </AppText>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        )}

        <View style={styles.info}>
          <View style={styles.infoColumn}>
            <AppText variant="caption" tone="secondary">
              Músculos
            </AppText>
            <AppText>{muscleLabel(exercise.primaryMuscle)}</AppText>
            {secondary ? (
              <AppText variant="caption" tone="secondary">
                {secondary}
              </AppText>
            ) : null}
          </View>
          <View style={styles.divider} />
          <View style={styles.infoColumn}>
            <AppText variant="caption" tone="secondary">
              Equipamento
            </AppText>
            <AppText>{equipmentLabel(exercise.equipment)}</AppText>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.xl, paddingBottom: spacing.xxl },
  media: {
    aspectRatio: 1.6,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.bg.surface,
  },
  segmented: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    padding: 3,
    borderRadius: radius.sm + 3,
    backgroundColor: colors.bg.app,
  },
  segment: { paddingHorizontal: spacing.md, paddingVertical: 5, borderRadius: radius.sm },
  segmentActive: { backgroundColor: colors.bg.surface2 },
  info: { flexDirection: 'row', gap: spacing.lg },
  infoColumn: { flex: 1, gap: spacing.xs },
  divider: { width: StyleSheet.hairlineWidth, backgroundColor: colors.border.default },
});
