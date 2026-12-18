import { router } from 'expo-router';
import { Search } from '@/components/icons';
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import type { Exercise } from '@/db/schema';
import { colors, radius, spacing, typography } from '@/theme';

import { musclesForGroup, type MuscleGroupId } from '../domain/labels';
import { ExerciseRow } from './exercise-row';
import { MuscleGroupTabs } from './muscle-group-tabs';
import { useExercises } from './use-exercises';

export interface ExerciseLibraryScreenProps {
  /** When set, the screen works as a picker: tapping an exercise calls this instead of opening it. */
  onPick?: (exercise: Exercise) => void;
}

export function ExerciseLibraryScreen({ onPick }: ExerciseLibraryScreenProps = {}) {
  const [search, setSearch] = useState('');
  const [group, setGroup] = useState<MuscleGroupId | null>(null);
  const exercises = useExercises({
    search,
    primaryMuscles: group ? musclesForGroup(group) : undefined,
  });

  const openExercise = useCallback(
    (exercise: Exercise) => {
      if (onPick) onPick(exercise);
      else router.push({ pathname: '/exercises/[id]', params: { id: exercise.id } });
    },
    [onPick],
  );

  return (
    <Screen style={styles.screen}>
      <ScreenHeader
        title={onPick ? 'Adicionar exercício' : 'Exercícios'}
        subtitle={`${exercises.length} exercícios`}
        showBack={router.canGoBack()}
      />
      <View style={styles.search}>
        <Search color={colors.text.muted} size={18} strokeWidth={1.75} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Buscar exercício"
          placeholderTextColor={colors.text.muted}
          selectionColor={colors.accent.default}
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
          style={styles.input}
        />
      </View>
      <MuscleGroupTabs selected={group} onSelect={setGroup} />
      <FlatList
        data={exercises}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ExerciseRow exercise={item} onPress={openExercise} mode={onPick ? 'pick' : 'open'} />
        )}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <AppText tone="secondary" style={styles.empty}>
            Nenhum exercício encontrado.
          </AppText>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { gap: spacing.lg },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.bg.surface,
  },
  input: { flex: 1, color: colors.text.primary, ...typography.body, height: '100%' },
  list: { paddingBottom: spacing.xxl },
  empty: { paddingVertical: spacing.xl, textAlign: 'center' },
});
