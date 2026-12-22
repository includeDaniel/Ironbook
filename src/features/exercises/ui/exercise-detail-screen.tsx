import { router } from 'expo-router';
import { Alert, Linking, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { colors, spacing } from '@/theme';

import { equipmentLabel, muscleLabel } from '../domain/labels';
import { videoSearchUrl } from '../domain/video';
import { ExerciseDemo } from './exercise-demo';
import { exerciseRepository, useExercise } from './use-exercises';

export function ExerciseDetailScreen({ id }: { id: string }) {
  const exercise = useExercise(id);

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
          <ExerciseDemo name={exercise.name} images={exercise.images} />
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
          label="Ver vídeo no YouTube"
          onPress={() => Linking.openURL(videoSearchUrl(exercise.name))}
        />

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
  info: { flexDirection: 'row', gap: spacing.lg },
  infoColumn: { flex: 1, gap: spacing.xs },
  steps: { gap: spacing.md },
  step: { flexDirection: 'row', gap: spacing.md },
  stepNumber: { width: 20, fontVariant: ['tabular-nums'] },
  stepText: { flex: 1 },
  actions: { gap: spacing.md },
  divider: { width: StyleSheet.hairlineWidth, backgroundColor: colors.border.default },
});
