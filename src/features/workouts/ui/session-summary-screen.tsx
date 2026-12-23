import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { KeyboardDoneButton, useKeyboardVisible } from '@/components/keyboard';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { useDatabaseVersion } from '@/db/use-database-version';
import { formatLongDate } from '@/features/home/domain/week';
import { cloudSync } from '@/features/sync/ui/cloud-sync';
import { colors, spacing } from '@/theme';

import type { SessionRecord } from '../domain/summary';
import { formatDuration, formatPercentChange } from '../domain/format';
import { useWeightFormat } from '@/features/settings/ui/use-settings';
import { restTimer } from './rest-timer';
import { sessionRepository, useSession } from './use-sessions';

export function SessionSummaryScreen({ id }: { id: string }) {
  const session = useSession(id);
  const weights = useWeightFormat();
  const version = useDatabaseVersion();
  // The duration is taken when the screen opens, which is when the user tapped "Finalizar".
  const [openedAt] = useState(() => new Date());
  const summary = useMemo(
    () => sessionRepository.summarize(id, openedAt),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [id, openedAt, version],
  );
  const [note, setNote] = useState(session?.note ?? '');
  const keyboardVisible = useKeyboardVisible();

  if (!session || !summary) {
    return (
      <Screen>
        <AppText tone="secondary">Treino não encontrado.</AppText>
      </Screen>
    );
  }

  const leave = () => {
    restTimer.stop();
    router.dismissAll();
  };

  const save = () => {
    sessionRepository.finish(id, note, openedAt);
    void cloudSync.sync();
    leave();
  };

  const confirmDiscard = () =>
    Alert.alert('Descartar treino?', 'Todas as séries deste treino serão apagadas.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Descartar',
        style: 'destructive',
        onPress: () => {
          sessionRepository.discard(id);
          leave();
        },
      },
    ]);

  const nothingDone = summary.setsDone === 0;

  return (
    <Screen style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.titles}>
          <View style={styles.dateRow}>
            <AppText variant="caption" tone="secondary">
              {formatLongDate(session.startedAt)}
            </AppText>
            {keyboardVisible && <KeyboardDoneButton />}
          </View>
          <AppText variant="title">
            {nothingDone ? 'Nenhuma série feita' : 'Treino concluído'}
          </AppText>
          <AppText variant="caption" tone="secondary">
            {session.name}
          </AppText>
        </View>

        {nothingDone ? (
          <AppText tone="secondary">
            Marque as séries que fez para salvar o treino, ou descarte-o.
          </AppText>
        ) : (
          <>
            <View style={styles.grid}>
              <View style={styles.gridRow}>
                <Metric value={formatDuration(summary.durationMs)} label="Duração" />
                <View style={styles.divider} />
                <Metric value={weights.volume(summary.volumeKg)} label="Volume" />
              </View>
              <View style={styles.gridRow}>
                <Metric
                  value={`${summary.setsDone} de ${summary.setsTotal}`}
                  label="Séries feitas"
                />
                <View style={styles.divider} />
                <Metric
                  value={
                    summary.volumeChange == null ? '–' : formatPercentChange(summary.volumeChange)
                  }
                  label="Volume vs. último treino"
                />
              </View>
            </View>

            {summary.records.length > 0 && (
              <View>
                <AppText variant="caption" tone="secondary" style={styles.sectionLabel}>
                  Recordes
                </AppText>
                {summary.records.map((record) => (
                  <RecordRow key={record.exerciseId} record={record} />
                ))}
              </View>
            )}

            <TextField
              label="Nota"
              value={note}
              onChangeText={setNote}
              placeholder="Como foi o treino? Adicione uma nota"
              multiline
            />
          </>
        )}
      </ScrollView>

      <View style={styles.actions}>
        {nothingDone ? (
          <Button label="Voltar ao treino" onPress={() => router.back()} />
        ) : (
          <Button label="Salvar treino" onPress={save} />
        )}
        <Pressable accessibilityRole="button" onPress={confirmDiscard} hitSlop={8}>
          <AppText tone="secondary" style={styles.discard}>
            Descartar treino
          </AppText>
        </Pressable>
      </View>
    </Screen>
  );
}

function Metric({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.metric}>
      <AppText variant="metric">{value}</AppText>
      <AppText variant="caption" tone="secondary">
        {label}
      </AppText>
    </View>
  );
}

function RecordRow({ record }: { record: SessionRecord }) {
  const isOneRepMax = record.type === 'estimated_1rm';
  const weights = useWeightFormat();
  return (
    <View style={styles.record}>
      <AppText style={styles.recordName} numberOfLines={1}>
        {record.name}
      </AppText>
      <AppText>
        {weights.weight(record.value, 1)}
        {isOneRepMax ? ' 1RM est.' : ''}
      </AppText>
      <AppText tone="accent">+{weights.number(record.delta, 1)}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { paddingBottom: spacing.lg },
  content: { gap: spacing.xl, paddingBottom: spacing.xl },
  titles: { gap: spacing.xs },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 26,
  },
  grid: { gap: spacing.xl },
  gridRow: { flexDirection: 'row', gap: spacing.lg },
  metric: { flex: 1, gap: 2 },
  divider: { width: StyleSheet.hairlineWidth, backgroundColor: colors.border.default },
  sectionLabel: { marginBottom: spacing.xs },
  record: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border.default,
  },
  recordName: { flex: 1 },
  actions: { gap: spacing.lg, alignItems: 'stretch' },
  discard: { textAlign: 'center' },
});
