import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { colors, radius, spacing } from '@/theme';

import { equipmentLabel, muscleLabel } from '../domain/labels';
import { exerciseRepository, useExercise } from './use-exercises';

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
  // Bundled instructions are still in English, so only the user's own steps are shown.
  const steps = exercise.isCustom ? exercise.instructions : [];

  const confirmDelete = () => {
    const uses = exerciseRepository.countRoutineUses(exercise.id);
    const fromRoutines =
      uses === 0
        ? ''
        : ` Ele também sai ${uses === 1 ? 'da ficha' : `das ${uses} fichas`} em que está.`;
    Alert.alert(
      'Excluir exercício?',
      `"${exercise.name}" sai da biblioteca.${fromRoutines} Treinos já feitos continuam no histórico.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => {
            exerciseRepository.remove(exercise.id);
            router.back();
          },
        },
      ],
    );
  };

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

        {steps.length > 0 && (
          <View style={styles.steps}>
            <AppText variant="heading">Como fazer</AppText>
            {steps.map((step, index) => (
              <View key={index} style={styles.step}>
                <AppText tone="secondary" style={styles.stepNumber}>
                  {index + 1}
                </AppText>
                <AppText style={styles.stepText}>{step}</AppText>
              </View>
            ))}
          </View>
        )}

        <Button
          variant="secondary"
          label="Ver progresso"
          onPress={() =>
            router.push({ pathname: '/progress/[exerciseId]', params: { exerciseId: exercise.id } })
          }
        />

        {exercise.isCustom && (
          <View style={styles.actions}>
            <Button
              variant="secondary"
              label="Editar exercício"
              onPress={() =>
                router.push({ pathname: '/exercises/[id]/edit', params: { id: exercise.id } })
              }
            />
            <Button variant="destructive" label="Excluir exercício" onPress={confirmDelete} />
          </View>
        )}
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
  steps: { gap: spacing.md },
  step: { flexDirection: 'row', gap: spacing.md },
  stepNumber: { width: 20, fontVariant: ['tabular-nums'] },
  stepText: { flex: 1 },
  actions: { gap: spacing.md },
  divider: { width: StyleSheet.hairlineWidth, backgroundColor: colors.border.default },
});
