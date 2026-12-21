import { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { equipmentLabel, muscleLabel } from '@/features/exercises/domain/labels';
import { useExercise } from '@/features/exercises/ui/use-exercises';
import { formatShortDate } from '@/features/home/domain/week';
import { formatSetPair, formatWeight } from '@/features/workouts/domain/format';
import { useNow } from '@/features/workouts/ui/use-sessions';
import { colors, spacing } from '@/theme';

import { LineChart } from './line-chart';
import { useExerciseProgress } from './use-progress';

const MONTH_LABELS = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
];
const RECENT_COUNT = 5;

/** Figma screen 09: estimated 1RM and max weight, the 1RM over 3 months, last sessions. */
export function ExerciseProgressScreen({ exerciseId }: { exerciseId: string }) {
  const exercise = useExercise(exerciseId);
  const sessions = useExerciseProgress(exerciseId);
  const today = useNow(60_000);

  const chart = useMemo(() => {
    const from = new Date(today.getFullYear(), today.getMonth() - 3, today.getDate());
    const span = today.getTime() - from.getTime();
    const recent = sessions.filter((s) => s.date >= from && s.estimatedOneRepMax > 0);
    return {
      points: recent.map((s) => ({
        x: (s.date.getTime() - from.getTime()) / span,
        value: s.estimatedOneRepMax,
      })),
      delta:
        recent.length > 1
          ? recent[recent.length - 1].estimatedOneRepMax - recent[0].estimatedOneRepMax
          : null,
      months: Array.from({ length: 4 }, (_, i) => MONTH_LABELS[(from.getMonth() + i) % 12]),
    };
  }, [sessions, today]);

  if (!exercise) {
    return (
      <Screen>
        <ScreenHeader title="Exercício não encontrado" showBack />
      </Screen>
    );
  }

  const best = Math.max(0, ...sessions.map((s) => s.estimatedOneRepMax));
  const heaviest = Math.max(0, ...sessions.map((s) => s.maxWeight));
  const subtitle = [
    muscleLabel(exercise.primaryMuscle),
    equipmentLabel(exercise.equipment),
    `${sessions.length} ${sessions.length === 1 ? 'sessão' : 'sessões'}`,
  ].join(' · ');
  const recent = [...sessions].reverse().slice(0, RECENT_COUNT);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ScreenHeader title={exercise.name} subtitle={subtitle} showBack />

        <View style={styles.metrics}>
          <View style={styles.metric}>
            <AppText variant="metric">{best > 0 ? `${formatWeight(best, 1)} kg` : '–'}</AppText>
            <AppText variant="caption" tone="secondary">
              1RM estimado
            </AppText>
          </View>
          <View style={styles.divider} />
          <View style={styles.metric}>
            <AppText variant="metric">
              {heaviest > 0 ? `${formatWeight(heaviest)} kg` : '–'}
            </AppText>
            <AppText variant="caption" tone="secondary">
              Carga máxima
            </AppText>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <AppText tone="secondary">1RM estimado · 3 meses</AppText>
            {chart.delta != null && (
              <AppText tone={chart.delta >= 0 ? 'accent' : 'secondary'}>
                {chart.delta >= 0 ? '+' : '−'}
                {formatWeight(Math.abs(chart.delta), 1)} kg
              </AppText>
            )}
          </View>
          {chart.points.length > 0 ? (
            <>
              <LineChart points={chart.points} />
              <View style={styles.months}>
                {chart.months.map((month) => (
                  <AppText key={month} variant="label" tone="muted">
                    {month}
                  </AppText>
                ))}
              </View>
            </>
          ) : (
            <AppText tone="secondary">Nenhuma série válida nos últimos 3 meses.</AppText>
          )}
        </View>

        {recent.length > 0 && (
          <View>
            <AppText tone="secondary" style={styles.listTitle}>
              Últimas sessões
            </AppText>
            {recent.map((session) => (
              <View key={session.sessionId} style={styles.row}>
                <AppText style={styles.flex}>{formatShortDate(session.date)}</AppText>
                <AppText tone="secondary">
                  {session.bestSet
                    ? formatSetPair(session.bestSet.weightKg, session.bestSet.reps)
                    : '–'}
                  {'  ·  '}
                  {session.workingSets} {session.workingSets === 1 ? 'série' : 'séries'}
                </AppText>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { gap: spacing.xl, paddingBottom: spacing.xxl },
  metrics: { flexDirection: 'row', gap: spacing.lg },
  metric: { flex: 1, gap: 2 },
  divider: { width: StyleSheet.hairlineWidth, backgroundColor: colors.border.default },
  section: { gap: spacing.md },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  months: { flexDirection: 'row', justifyContent: 'space-between' },
  listTitle: { marginBottom: spacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border.default,
  },
});
