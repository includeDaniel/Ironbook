import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Settings } from '@/components/icons';
import { Screen } from '@/components/screen';
import { formatReps } from '@/features/routines/domain/targets';
import { useWeightFormat } from '@/features/settings/ui/use-settings';
import type { RoutineWithExercises } from '@/features/routines/data/routine-repository';
import { exerciseCountLabel } from '@/features/routines/ui/routine-row';
import type { SessionDetail } from '@/features/workouts/data/session-repository';
import { formatDuration, formatElapsed } from '@/features/workouts/domain/format';
import { useStartWorkout } from '@/features/workouts/ui/use-start-workout';
import { useNow } from '@/features/workouts/ui/use-sessions';
import { colors, radius, spacing } from '@/theme';

import { estimateMinutes, greeting } from './domain/next-workout';
import { formatLongDate, weekDays } from './domain/week';
import { useHome, WEEK_STARTS_ON } from './use-home';

const PREVIEW_COUNT = 3;

export function HomeScreen() {
  const now = useNow(30_000);
  const { active, next, week } = useHome(now);
  const startWorkout = useStartWorkout();
  const weights = useWeightFormat();

  const days = weekDays(
    now,
    WEEK_STARTS_ON,
    week.map((session) => session.startedAt),
  );
  const weekVolume = week.reduce((total, session) => total + session.volumeKg, 0);
  const weekTime = week.reduce(
    (total, session) => total + (session.endedAt.getTime() - session.startedAt.getTime()),
    0,
  );

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.titles}>
            <AppText variant="caption" tone="secondary">
              {formatLongDate(now)}
            </AppText>
            <AppText variant="title">{greeting(now)}</AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ajustes"
            hitSlop={12}
            onPress={() => router.push('/settings')}
          >
            <Settings color={colors.text.secondary} />
          </Pressable>
        </View>

        {active ? (
          <ActiveWorkout
            session={active}
            onContinue={() => startWorkout(active.routineId ?? undefined)}
          />
        ) : next ? (
          <NextWorkout routine={next} onStart={() => startWorkout(next.id)} />
        ) : (
          <View style={styles.section}>
            <AppText variant="heading">Monte sua primeira ficha</AppText>
            <AppText tone="secondary">
              Crie fichas como Treino A, B e C para o Ironbook sugerir o próximo treino.
            </AppText>
            <Button label="Criar ficha" onPress={() => router.navigate('/routines')} />
          </View>
        )}

        {!active && (
          <Pressable
            accessibilityRole="button"
            onPress={() => startWorkout()}
            hitSlop={8}
            style={styles.freeWorkout}
          >
            <AppText tone="secondary">Começar treino livre</AppText>
          </Pressable>
        )}

        <View style={styles.week}>
          <View style={styles.weekHeader}>
            <AppText tone="secondary">Esta semana</AppText>
            <AppText>
              {week.length} {week.length === 1 ? 'treino' : 'treinos'}
            </AppText>
          </View>
          <View style={styles.days}>
            {days.map((day) => (
              <View
                key={day.date.toDateString()}
                style={styles.day}
                accessibilityLabel={`${formatLongDate(day.date)}${day.trained ? ', treinou' : ''}`}
              >
                <AppText variant="caption" tone="muted">
                  {day.letter}
                </AppText>
                <View
                  style={[
                    styles.dayCircle,
                    day.trained && styles.dayTrained,
                    day.isToday && !day.trained && styles.dayToday,
                  ]}
                >
                  <AppText style={day.trained ? styles.dayTrainedText : undefined}>
                    {day.date.getDate()}
                  </AppText>
                </View>
              </View>
            ))}
          </View>
          <View style={styles.metrics}>
            <View style={styles.metric}>
              <AppText variant="metric">{weights.volume(weekVolume)}</AppText>
              <AppText variant="caption" tone="secondary">
                Volume
              </AppText>
            </View>
            <View style={styles.divider} />
            <View style={styles.metric}>
              <AppText variant="metric">{formatDuration(weekTime)}</AppText>
              <AppText variant="caption" tone="secondary">
                Tempo treinando
              </AppText>
            </View>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

function NextWorkout({ routine, onStart }: { routine: RoutineWithExercises; onStart: () => void }) {
  const preview = routine.exercises.slice(0, PREVIEW_COUNT);
  const more = routine.exercises.length - preview.length;
  const empty = routine.exercises.length === 0;
  return (
    <View style={styles.section}>
      <View style={styles.titles}>
        <AppText variant="caption" tone="secondary">
          Próximo treino
        </AppText>
        <AppText variant="heading">{routine.name}</AppText>
        <AppText variant="caption" tone="secondary">
          {exerciseCountLabel(routine.exercises.length)}
          {empty ? '' : ` · cerca de ${estimateMinutes(routine)} min`}
        </AppText>
      </View>
      {!empty && (
        <View style={styles.preview}>
          {preview.map((item) => (
            <AppText key={item.id} numberOfLines={1}>
              {item.exercise.name}
              <AppText tone="secondary">
                {'  '}
                {item.targetSets} × {formatReps(item.repsMin, item.repsMax)}
              </AppText>
            </AppText>
          ))}
          {more > 0 && (
            <AppText tone="muted">
              + {more} {more === 1 ? 'exercício' : 'exercícios'}
            </AppText>
          )}
        </View>
      )}
      {empty ? (
        <Button
          variant="secondary"
          label="Adicionar exercícios"
          onPress={() => router.push({ pathname: '/routines/[id]', params: { id: routine.id } })}
        />
      ) : (
        <Button label="Iniciar treino" onPress={onStart} />
      )}
    </View>
  );
}

function ActiveWorkout({
  session,
  onContinue,
}: {
  session: SessionDetail;
  onContinue: () => void;
}) {
  const now = useNow();
  const sets = session.exercises.flatMap((item) => item.sets);
  const done = sets.filter((set) => set.isCompleted).length;
  return (
    <View style={styles.section}>
      <View style={styles.titles}>
        <AppText variant="caption" tone="accent">
          Treino em andamento
        </AppText>
        <AppText variant="heading">{session.name}</AppText>
        <AppText variant="caption" tone="secondary">
          {formatElapsed(now.getTime() - session.startedAt.getTime())} · {done} de {sets.length}{' '}
          séries
        </AppText>
      </View>
      <Button label="Continuar treino" onPress={onContinue} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  content: { gap: spacing.xl, paddingBottom: spacing.xxl },
  titles: { gap: spacing.xs },
  section: { gap: spacing.lg },
  preview: { gap: spacing.xs },
  freeWorkout: { alignItems: 'center', marginTop: -spacing.sm },
  week: {
    gap: spacing.lg,
    paddingTop: spacing.xl,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border.default,
  },
  weekHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  days: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { alignItems: 'center', gap: spacing.sm },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayTrained: { backgroundColor: colors.text.primary },
  dayTrainedText: { color: colors.bg.app },
  dayToday: { borderWidth: 1.5, borderColor: colors.text.primary },
  metrics: { flexDirection: 'row', gap: spacing.lg },
  metric: { flex: 1, gap: 2 },
  divider: { width: StyleSheet.hairlineWidth, backgroundColor: colors.border.default },
});
