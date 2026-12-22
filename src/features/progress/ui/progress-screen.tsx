import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { ChevronRight } from '@/components/icons';
import { Screen } from '@/components/screen';
import { SegmentedControl } from '@/components/segmented-control';
import { useWeightFormat } from '@/features/settings/ui/use-settings';
import { formatPercentChange, formatWeight } from '@/features/workouts/domain/format';
import { useNow } from '@/features/workouts/ui/use-sessions';
import { colors, radius, spacing } from '@/theme';

import { RANGE_OPTIONS, type ProgressRange } from '../domain/progress';
import { useProgress } from './use-progress';

const RANGE_LABELS: Record<ProgressRange, string> = {
  '8w': 'Volume em 8 semanas',
  '3m': 'Volume em 3 meses',
  '1y': 'Volume em 1 ano',
};

const CHART_HEIGHT = 120;

export function ProgressScreen() {
  const today = useNow(60_000);
  const [range, setRange] = useState<ProgressRange>('8w');
  const data = useProgress(range, today);
  const weights = useWeightFormat();

  const hasData = data.volumes.some((volume) => volume > 0);
  const maxVolume = Math.max(1, ...data.volumes);
  const maxSets = Math.max(1, ...data.muscleGroups.map((group) => group.sets));
  // Thin out labels when there are many bars, so they don't collide.
  const labelEvery = data.buckets.length > 8 ? 2 : 1;
  const lastIndex = data.buckets.length - 1;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <AppText variant="title">Progresso</AppText>
        <SegmentedControl options={RANGE_OPTIONS} value={range} onChange={setRange} />

        <View style={styles.metrics}>
          <View style={styles.metric}>
            <AppText variant="metric">{formatWeight(data.workoutsPerWeek, 1)}</AppText>
            <AppText variant="caption" tone="secondary">
              Treinos por semana
            </AppText>
          </View>
          <View style={styles.divider} />
          <View style={styles.metric}>
            <AppText variant="metric">
              {data.volumeChange == null ? '–' : formatPercentChange(data.volumeChange)}
            </AppText>
            <AppText variant="caption" tone="secondary">
              {RANGE_LABELS[range]}
            </AppText>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <AppText tone="secondary">
              {range === '1y' ? 'Volume mensal' : 'Volume semanal'}
            </AppText>
            <AppText>{weights.volume(data.volumes[lastIndex])}</AppText>
          </View>
          <View
            style={styles.chart}
            accessibilityLabel={`Volume: ${data.buckets
              .map((bucket, i) => `${bucket.label} ${weights.volume(data.volumes[i])}`)
              .join(', ')}`}
          >
            {data.volumes.map((volume, i) => (
              <View key={data.buckets[i].label} style={styles.barColumn}>
                <View style={styles.barArea}>
                  <View
                    style={[
                      styles.bar,
                      { height: Math.max(4, (volume / maxVolume) * CHART_HEIGHT) },
                      i === lastIndex && styles.barCurrent,
                      volume === 0 && styles.barEmpty,
                    ]}
                  />
                </View>
                <AppText variant="label" tone="muted" numberOfLines={1}>
                  {(lastIndex - i) % labelEvery === 0 ? data.buckets[i].label : ' '}
                </AppText>
              </View>
            ))}
          </View>
        </View>

        {!hasData && (
          <AppText tone="secondary">
            Salve treinos para ver aqui a sua evolução de volume, frequência e cargas.
          </AppText>
        )}

        {data.muscleGroups.length > 0 && (
          <View style={styles.section}>
            <AppText tone="secondary">Séries por grupo muscular</AppText>
            {data.muscleGroups.map((group) => (
              <View key={group.label} style={styles.groupRow}>
                <AppText style={styles.groupLabel}>{group.label}</AppText>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${(group.sets / maxSets) * 100}%` }]} />
                </View>
                <AppText style={styles.groupValue}>{group.sets}</AppText>
              </View>
            ))}
          </View>
        )}

        {data.exercises.length > 0 && (
          <View>
            <AppText tone="secondary" style={styles.listTitle}>
              Exercícios
            </AppText>
            {data.exercises.map((exercise) => (
              <Pressable
                key={exercise.exerciseId}
                accessibilityRole="button"
                onPress={() =>
                  router.push({
                    pathname: '/progress/[exerciseId]',
                    params: { exerciseId: exercise.exerciseId },
                  })
                }
                style={({ pressed }) => [styles.exerciseRow, pressed && styles.pressed]}
              >
                <View style={styles.flex}>
                  <AppText numberOfLines={1}>{exercise.name}</AppText>
                  <AppText variant="caption" tone="secondary">
                    {exercise.sessions} {exercise.sessions === 1 ? 'sessão' : 'sessões'}
                  </AppText>
                </View>
                {exercise.estimatedOneRepMax > 0 && (
                  <AppText variant="caption" tone="secondary">
                    1RM {weights.weight(exercise.estimatedOneRepMax, 1)}
                  </AppText>
                )}
                <ChevronRight color={colors.text.muted} size={18} />
              </Pressable>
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
  chart: { flexDirection: 'row', gap: spacing.sm },
  barColumn: { flex: 1, alignItems: 'center', gap: spacing.sm },
  barArea: { height: CHART_HEIGHT, width: '100%', justifyContent: 'flex-end' },
  bar: { width: '100%', borderRadius: radius.sm, backgroundColor: colors.bg.surface2 },
  barCurrent: { backgroundColor: colors.accent.default },
  barEmpty: { opacity: 0.4 },
  groupRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  groupLabel: { width: 72 },
  track: {
    flex: 1,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.bg.surface,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: radius.full, backgroundColor: colors.text.primary },
  groupValue: { width: 28, textAlign: 'right', fontVariant: ['tabular-nums'] },
  listTitle: { marginBottom: spacing.xs },
  exerciseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border.default,
  },
  pressed: { opacity: 0.6 },
});
