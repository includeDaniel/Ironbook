import { router } from 'expo-router';
import { useCallback } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { ChevronRight, Plus } from '@/components/icons';
import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { colors, spacing } from '@/theme';

import type { RoutineSummary } from '../data/routine-repository';
import { RoutineRow } from './routine-row';
import { routineRepository, useRoutines } from './use-routines';

export function RoutinesScreen({ archived = false }: { archived?: boolean }) {
  const { routines, archivedCount } = useRoutines({ archived });

  const openRoutine = useCallback((routine: RoutineSummary) => {
    router.push({ pathname: '/routines/[id]', params: { id: routine.id } });
  }, []);

  const createRoutine = useCallback(() => {
    const routine = routineRepository.create();
    router.push({ pathname: '/routines/[id]', params: { id: routine.id } });
  }, []);

  return (
    <Screen style={styles.screen}>
      {archived ? (
        <ScreenHeader title="Arquivadas" showBack />
      ) : (
        <View style={styles.header}>
          <AppText variant="title">Fichas</AppText>
          <Pressable
            accessibilityRole="button"
            onPress={createRoutine}
            hitSlop={8}
            style={styles.newButton}
          >
            <Plus size={18} />
            <AppText>Nova</AppText>
          </Pressable>
        </View>
      )}
      <FlatList
        data={routines}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <RoutineRow routine={item} onPress={openRoutine} />}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          archived ? (
            <AppText tone="secondary" style={styles.empty}>
              Nenhuma ficha arquivada.
            </AppText>
          ) : (
            <View style={styles.emptyState}>
              <AppText variant="heading">Monte sua primeira ficha</AppText>
              <AppText tone="secondary">
                Crie fichas como Treino A, B e C e escolha os exercícios de cada uma.
              </AppText>
              <Button label="Criar ficha" onPress={createRoutine} />
            </View>
          )
        }
        ListFooterComponent={
          archived ? undefined : (
            <View style={styles.footer}>
              {archivedCount > 0 && (
                <Pressable
                  accessibilityRole="link"
                  onPress={() => router.push('/routines/archived')}
                >
                  <AppText tone="secondary">
                    {archivedCount === 1
                      ? '1 ficha arquivada'
                      : `${archivedCount} fichas arquivadas`}
                  </AppText>
                </Pressable>
              )}
              <Pressable
                accessibilityRole="link"
                onPress={() => router.push('/exercises')}
                style={styles.libraryLink}
              >
                <AppText>Biblioteca de exercícios</AppText>
                <ChevronRight color={colors.text.muted} size={18} />
              </Pressable>
            </View>
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { gap: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  newButton: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  list: { paddingBottom: spacing.xxl },
  empty: { paddingVertical: spacing.xl },
  emptyState: { gap: spacing.md, paddingVertical: spacing.xl },
  footer: { gap: spacing.xl, paddingTop: spacing.xl },
  libraryLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border.default,
  },
});
