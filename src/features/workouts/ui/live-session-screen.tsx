import { router } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { ActionList } from '@/components/action-list';
import { AppText } from '@/components/app-text';
import { BottomSheet } from '@/components/bottom-sheet';
import { Button } from '@/components/button';
import { ChevronDown, ChevronRight, Plus } from '@/components/icons';
import { KeyboardDoneButton, useKeyboardVisible } from '@/components/keyboard';
import { Screen } from '@/components/screen';
import type { ExerciseSet, SetType } from '@/db/schema';
import { formatReps, formatRest } from '@/features/routines/domain/targets';
import { colors, radius, spacing } from '@/theme';

import type { SessionDetail, SessionExerciseDetail } from '../data/session-repository';
import { formatElapsed } from '../domain/format';
import { matchPrevious, setLabels } from '../domain/session-plan';
import { RestCard } from './rest-card';
import { restTimer } from './rest-timer';
import { SetRow, SetTableHeader } from './set-row';
import { sessionRepository, useNow, useSession } from './use-sessions';

const SET_TYPE_OPTIONS: { type: SetType; label: string }[] = [
  { type: 'warmup', label: 'Aquecimento' },
  { type: 'preparation', label: 'Preparação' },
  { type: 'normal', label: 'Série válida' },
  { type: 'drop', label: 'Drop set' },
  { type: 'failure', label: 'Até a falha' },
];

function firstUnfinishedIndex(session: SessionDetail): number {
  const index = session.exercises.findIndex((item) => item.sets.some((set) => !set.isCompleted));
  return index === -1 ? 0 : index;
}

/** "1 de 6 · meta 4 × 8–12 · descanso 1:30" */
function exerciseCaption(item: SessionExerciseDetail, index: number, total: number): string {
  const parts = [`${index + 1} de ${total}`];
  const working = item.sets.filter((set) => set.type !== 'warmup' && set.type !== 'preparation');
  if (item.targetRepsMin != null || item.targetRepsMax != null) {
    parts.push(`meta ${working.length} × ${formatReps(item.targetRepsMin, item.targetRepsMax)}`);
  }
  if (item.restSeconds) parts.push(`descanso ${formatRest(item.restSeconds)}`);
  return parts.join(' · ');
}

export function LiveSessionScreen({ id }: { id: string }) {
  const session = useSession(id);
  const now = useNow();
  const [index, setIndex] = useState(() => (session ? firstUnfinishedIndex(session) : 0));
  const [listOpen, setListOpen] = useState(false);
  const [setMenu, setSetMenu] = useState<ExerciseSet | null>(null);
  const keyboardVisible = useKeyboardVisible();

  // Jump to an exercise right after it is added (adjusting state during render,
  // as React recommends, instead of in an effect).
  const count = session?.exercises.length ?? 0;
  const [seenCount, setSeenCount] = useState(count);
  if (count !== seenCount) {
    if (count > seenCount) setIndex(count - 1);
    setSeenCount(count);
  }

  if (!session) {
    return (
      <Screen>
        <AppText tone="secondary">Treino não encontrado.</AppText>
      </Screen>
    );
  }

  const items = session.exercises;
  const current = items[Math.min(index, items.length - 1)] as SessionExerciseDetail | undefined;
  const currentIndex = current ? items.indexOf(current) : -1;
  const next = items[currentIndex + 1];
  const allSets = items.flatMap((item) => item.sets);
  const done = allSets.filter((set) => set.isCompleted).length;
  const progress = allSets.length ? done / allSets.length : 0;

  const addExercise = () => {
    setListOpen(false);
    router.push({ pathname: '/exercises', params: { pickForSession: session.id } });
  };

  return (
    <Screen style={styles.screen}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Minimizar treino"
          hitSlop={12}
          onPress={() => router.back()}
          style={styles.headerButton}
        >
          <ChevronDown />
        </Pressable>
        <View style={styles.titles}>
          <AppText variant="heading" numberOfLines={1}>
            {session.name}
          </AppText>
          <AppText variant="caption" tone="secondary">
            {formatElapsed(now.getTime() - session.startedAt.getTime())} · {done} de{' '}
            {allSets.length} séries
          </AppText>
        </View>
        {keyboardVisible ? (
          <KeyboardDoneButton />
        ) : (
          <Pressable
            accessibilityRole="button"
            hitSlop={12}
            onPress={() => router.push({ pathname: '/session/[id]/summary', params: { id } })}
            style={styles.headerButton}
          >
            <AppText tone="accent" style={styles.finish}>
              Finalizar
            </AppText>
          </Pressable>
        )}
      </View>

      <View
        style={styles.progressTrack}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: allSets.length, now: done }}
      >
        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
      </View>

      <RestCard />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {current ? (
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityHint="Ver todos os exercícios do treino"
              onPress={() => setListOpen(true)}
              style={styles.exerciseTitle}
            >
              <AppText variant="heading">{current.exercise.name}</AppText>
              <AppText variant="caption" tone="secondary">
                {exerciseCaption(current, currentIndex, items.length)}
              </AppText>
            </Pressable>

            <ExerciseSets key={current.id} item={current} onSetMenu={setSetMenu} />

            <Pressable
              accessibilityRole="button"
              onPress={() => sessionRepository.addSet(current.id)}
              hitSlop={8}
              style={styles.addSet}
            >
              <Plus size={18} />
              <AppText>Adicionar série</AppText>
            </Pressable>
          </ScrollView>
        ) : (
          <View style={styles.empty}>
            <AppText variant="heading">Treino livre</AppText>
            <AppText tone="secondary">Adicione os exercícios conforme for treinando.</AppText>
            <Button label="Adicionar exercício" onPress={addExercise} />
          </View>
        )}
      </KeyboardAvoidingView>

      {current && (
        <Pressable
          accessibilityRole="button"
          onPress={() => (next ? setIndex(currentIndex + 1) : addExercise())}
          style={({ pressed }) => [styles.next, pressed && styles.pressed]}
        >
          <View style={styles.flex}>
            <AppText variant="caption" tone="secondary">
              {next ? 'A seguir' : 'Último exercício'}
            </AppText>
            <AppText numberOfLines={1}>{next ? next.exercise.name : 'Adicionar exercício'}</AppText>
          </View>
          <ChevronRight color={colors.text.muted} size={18} />
        </Pressable>
      )}

      <BottomSheet visible={listOpen} onClose={() => setListOpen(false)} title="Exercícios">
        <View>
          {items.map((item, i) => {
            const doneSets = item.sets.filter((set) => set.isCompleted).length;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityState={{ selected: i === currentIndex }}
                onPress={() => {
                  setIndex(i);
                  setListOpen(false);
                }}
                style={styles.listRow}
              >
                <AppText style={styles.flex} tone={i === currentIndex ? 'accent' : 'primary'}>
                  {item.exercise.name}
                </AppText>
                <AppText variant="caption" tone="secondary">
                  {doneSets}/{item.sets.length}
                </AppText>
              </Pressable>
            );
          })}
        </View>
        <ActionList
          actions={[
            { label: 'Adicionar exercício', onPress: addExercise },
            ...(current
              ? [
                  {
                    label: 'Remover exercício atual',
                    destructive: true,
                    onPress: () => {
                      sessionRepository.removeExercise(current.id);
                      setIndex(Math.max(0, currentIndex - 1));
                      setListOpen(false);
                    },
                  },
                ]
              : []),
          ]}
        />
      </BottomSheet>

      <BottomSheet visible={setMenu !== null} onClose={() => setSetMenu(null)} title="Série">
        <ActionList
          actions={[
            ...SET_TYPE_OPTIONS.map(({ type, label }) => ({
              label: setMenu?.type === type ? `${label} ✓` : label,
              onPress: () => {
                if (setMenu) sessionRepository.updateSet(setMenu.id, { type });
                setSetMenu(null);
              },
            })),
            {
              label: 'Remover série',
              destructive: true,
              onPress: () => {
                if (setMenu) sessionRepository.removeSet(setMenu.id);
                setSetMenu(null);
              },
            },
          ]}
        />
      </BottomSheet>
    </Screen>
  );
}

function ExerciseSets({
  item,
  onSetMenu,
}: {
  item: SessionExerciseDetail;
  onSetMenu: (set: ExerciseSet) => void;
}) {
  const labels = setLabels(item.sets.map((set) => set.type));
  const previous = matchPrevious(item.sets, item.previous);
  return (
    <View>
      <SetTableHeader measurementType={item.exercise.measurementType} />
      {item.sets.map((set, i) => (
        <SetRow
          // Remount when values change elsewhere (e.g. a new set copying the last one).
          key={`${set.id}:${set.weightKg}:${set.reps}:${set.durationSeconds}`}
          set={set}
          label={labels[i]}
          previous={previous[i]}
          measurementType={item.exercise.measurementType}
          targetReps={item.targetRepsMax ?? item.targetRepsMin}
          onChange={(patch) => sessionRepository.updateSet(set.id, patch)}
          onComplete={() => {
            if (item.restSeconds) restTimer.start(item.restSeconds);
          }}
          onOpenMenu={() => onSetMenu(set)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { gap: spacing.lg, paddingBottom: spacing.lg },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  headerButton: { paddingVertical: 4 },
  titles: { flex: 1, gap: 2 },
  finish: { fontWeight: '600' },
  progressTrack: {
    height: 3,
    borderRadius: radius.full,
    backgroundColor: colors.bg.surface2,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: colors.accent.default },
  content: { gap: spacing.md, paddingBottom: spacing.xl },
  exerciseTitle: { gap: 2, paddingTop: spacing.sm },
  addSet: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  empty: { flex: 1, gap: spacing.md, justifyContent: 'center' },
  next: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingTop: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border.default,
  },
  pressed: { opacity: 0.6 },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border.default,
  },
});
