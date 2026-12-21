import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ActionList } from '@/components/action-list';
import { AppText } from '@/components/app-text';
import { BottomSheet } from '@/components/bottom-sheet';
import { Button } from '@/components/button';
import { ChevronLeft, Ellipsis, Plus } from '@/components/icons';
import { Screen } from '@/components/screen';
import { colors, spacing, typography } from '@/theme';

import type { RoutineExerciseWithExercise } from '../data/routine-repository';
import { formatTargets } from '../domain/targets';
import { exerciseCountLabel } from './routine-row';
import { TargetsSheet } from './targets-sheet';
import { useStartWorkout } from '@/features/workouts/ui/use-start-workout';

import { routineRepository, useRoutine } from './use-routines';

export function RoutineEditorScreen({ id }: { id: string }) {
  const routine = useRoutine(id);
  const [name, setName] = useState(routine?.name ?? '');
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const startWorkout = useStartWorkout();

  if (!routine) {
    return (
      <Screen>
        <AppText tone="secondary">Ficha não encontrada.</AppText>
      </Screen>
    );
  }

  const items = routine.exercises;
  const editingIndex = items.findIndex((item) => item.id === editingItemId);
  const editingItem = editingIndex >= 0 ? items[editingIndex] : undefined;

  const saveName = () => {
    if (name.trim()) routineRepository.rename(routine.id, name);
    else setName(routine.name);
  };

  const addExercise = () =>
    router.push({ pathname: '/exercises', params: { pickFor: routine.id } });

  const runMenuAction = (action: () => void) => {
    setMenuOpen(false);
    action();
  };

  const confirmDelete = () =>
    Alert.alert(
      'Excluir ficha?',
      `"${routine.name}" será removida. Treinos já feitos continuam no histórico.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => {
            routineRepository.remove(routine.id);
            router.back();
          },
        },
      ],
    );

  return (
    <Screen style={styles.screen}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          hitSlop={12}
          onPress={() => router.back()}
          style={styles.headerButton}
        >
          <ChevronLeft />
        </Pressable>
        <View style={styles.titles}>
          <TextInput
            value={name}
            onChangeText={setName}
            onEndEditing={saveName}
            accessibilityLabel="Nome da ficha"
            placeholder="Nome da ficha"
            placeholderTextColor={colors.text.muted}
            selectionColor={colors.accent.default}
            returnKeyType="done"
            style={[typography.title, styles.nameInput]}
          />
          <AppText variant="caption" tone="secondary">
            {routine.isArchived ? 'Arquivada · ' : ''}
            {exerciseCountLabel(items.length)}
          </AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Mais opções"
          hitSlop={12}
          onPress={() => setMenuOpen(true)}
          style={styles.headerButton}
        >
          <Ellipsis />
        </Pressable>
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ExerciseItem item={item} onPress={() => setEditingItemId(item.id)} />
        )}
        contentContainerStyle={styles.list}
        ListFooterComponent={
          <Pressable
            accessibilityRole="button"
            onPress={addExercise}
            hitSlop={8}
            style={styles.addButton}
          >
            <Plus color={colors.accent.default} size={18} />
            <AppText tone="accent">Adicionar exercício</AppText>
          </Pressable>
        }
      />

      <Button label="Salvar ficha" onPress={() => router.back()} style={styles.save} />

      {editingItem && (
        <TargetsSheet
          key={editingItem.id}
          item={editingItem}
          isFirst={editingIndex === 0}
          isLast={editingIndex === items.length - 1}
          onClose={() => setEditingItemId(null)}
          onSave={(targets) => {
            routineRepository.updateTargets(editingItem.id, targets);
            setEditingItemId(null);
          }}
          onMove={(direction) => routineRepository.moveExercise(editingItem.id, direction)}
          onRemove={() => {
            routineRepository.removeExercise(editingItem.id);
            setEditingItemId(null);
          }}
          onShowExercise={() => {
            setEditingItemId(null);
            router.push({ pathname: '/exercises/[id]', params: { id: editingItem.exerciseId } });
          }}
        />
      )}

      <BottomSheet visible={menuOpen} onClose={() => setMenuOpen(false)} title={routine.name}>
        <ActionList
          actions={[
            {
              label: 'Iniciar treino',
              disabled: items.length === 0,
              onPress: () => runMenuAction(() => startWorkout(routine.id)),
            },
            {
              label: 'Duplicar',
              onPress: () =>
                runMenuAction(() => {
                  const copy = routineRepository.duplicate(routine.id);
                  if (copy) router.replace({ pathname: '/routines/[id]', params: { id: copy.id } });
                }),
            },
            {
              label: routine.isArchived ? 'Desarquivar' : 'Arquivar',
              onPress: () =>
                runMenuAction(() => {
                  routineRepository.setArchived(routine.id, !routine.isArchived);
                  router.back();
                }),
            },
            { label: 'Excluir', destructive: true, onPress: () => runMenuAction(confirmDelete) },
          ]}
        />
      </BottomSheet>
    </Screen>
  );
}

function ExerciseItem({
  item,
  onPress,
}: {
  item: RoutineExerciseWithExercise;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Editar séries, repetições e descanso"
      onPress={onPress}
      style={({ pressed }) => [styles.item, pressed && styles.pressed]}
    >
      <AppText numberOfLines={1}>{item.exercise.name}</AppText>
      <AppText variant="caption" tone="secondary">
        {formatTargets(item)}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { gap: spacing.lg, paddingBottom: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  headerButton: { paddingTop: 6 },
  titles: { flex: 1, gap: 2 },
  nameInput: { color: colors.text.primary, padding: 0 },
  list: { paddingBottom: spacing.xl },
  item: {
    gap: 2,
    paddingVertical: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border.default,
  },
  pressed: { opacity: 0.6 },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.lg,
  },
  save: { marginTop: 'auto' },
});
