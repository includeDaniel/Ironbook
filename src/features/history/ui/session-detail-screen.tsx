import { router } from 'expo-router';
import { useMemo } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { formatShortDate } from '@/features/home/domain/week';
import { formatDuration } from '@/features/workouts/domain/format';
import { useWeightFormat } from '@/features/settings/ui/use-settings';
import { setLabels } from '@/features/workouts/domain/session-plan';
import { sessionTotals } from '@/features/workouts/domain/summary';
import { sessionRepository, useSession } from '@/features/workouts/ui/use-sessions';
import { colors, spacing } from '@/theme';

/** A saved workout: what was done, the note, and "Excluir treino". */
export function SessionDetailScreen({ id }: { id: string }) {
  const session = useSession(id);
  const weights = useWeightFormat();
  const totals = useMemo(
    () => (session ? sessionTotals(session.exercises.flatMap((item) => item.sets)) : undefined),
    [session],
  );

  if (!session || !totals) {
    return (
      <Screen>
        <ScreenHeader title="Treino não encontrado" showBack />
      </Screen>
    );
  }

  const duration = (session.endedAt ?? session.startedAt).getTime() - session.startedAt.getTime();

  const confirmDelete = () =>
    Alert.alert(
      'Excluir treino?',
      'Ele sai do histórico, das estatísticas e dos recordes. Não dá para desfazer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => {
            sessionRepository.remove(id);
            router.back();
          },
        },
      ],
    );

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ScreenHeader
          title={session.name}
          subtitle={`${formatShortDate(session.startedAt)} · ${formatDuration(duration)}`}
          showBack
        />

        <View style={styles.metrics}>
          <View style={styles.metric}>
            <AppText variant="metric">{weights.volume(totals.volumeKg)}</AppText>
            <AppText variant="caption" tone="secondary">
              Volume
            </AppText>
          </View>
          <View style={styles.divider} />
          <View style={styles.metric}>
            <AppText variant="metric">{totals.setsDone}</AppText>
            <AppText variant="caption" tone="secondary">
              Séries
            </AppText>
          </View>
        </View>

        {session.exercises.map((item) => {
          const labels = setLabels(item.sets.map((set) => set.type));
          const isTime = item.exercise.measurementType === 'time';
          return (
            <View key={item.id} style={styles.exercise}>
              <AppText>{item.exercise.name}</AppText>
              {item.sets.map((set, i) => (
                <View key={set.id} style={styles.set}>
                  <AppText variant="caption" tone="muted" style={styles.setLabel}>
                    {labels[i]}
                  </AppText>
                  <AppText variant="caption" tone="secondary">
                    {isTime
                      ? `${set.durationSeconds ?? '–'} s`
                      : weights.setPair(set.weightKg, set.reps)}
                  </AppText>
                </View>
              ))}
            </View>
          );
        })}

        {session.note ? (
          <View style={styles.exercise}>
            <AppText variant="caption" tone="secondary">
              Nota
            </AppText>
            <AppText>{session.note}</AppText>
          </View>
        ) : null}

        <Button variant="destructive" label="Excluir treino" onPress={confirmDelete} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.xl, paddingBottom: spacing.xxl },
  metrics: { flexDirection: 'row', gap: spacing.lg },
  metric: { flex: 1, gap: 2 },
  divider: { width: StyleSheet.hairlineWidth, backgroundColor: colors.border.default },
  exercise: {
    gap: spacing.xs,
    paddingBottom: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border.default,
  },
  set: { flexDirection: 'row', gap: spacing.md },
  setLabel: { width: 16 },
});
