import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Plus, Search } from '@/components/icons';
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
  /** Opens the form for a new exercise, prefilled with the search text. */
  onCreate?: (name: string) => void;
}

export function ExerciseLibraryScreen({ onPick, onCreate }: ExerciseLibraryScreenProps = {}) {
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
        action={
          onCreate
            ? { label: 'Criar exercício', icon: <Plus />, onPress: () => onCreate('') }
            : undefined
        }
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
          <View style={styles.empty}>
            <AppText tone="secondary" style={styles.emptyText}>
              Nenhum exercício encontrado.
            </AppText>
            {onCreate && search.trim() ? (
              <Button
                variant="secondary"
                label={`Criar “${search.trim()}”`}
                onPress={() => onCreate(search.trim())}
              />
            ) : null}
          </View>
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
  empty: { paddingVertical: spacing.xl, gap: spacing.lg },
  emptyText: { textAlign: 'center' },
});
