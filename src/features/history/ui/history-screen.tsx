import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { ChevronLeft, ChevronRight } from '@/components/icons';
import { Screen } from '@/components/screen';
import { useDatabaseVersion } from '@/db/use-database-version';
import {
  formatMonth,
  formatShortDate,
  monthName,
  weekdayLetters,
} from '@/features/home/domain/week';
import { WEEK_STARTS_ON } from '@/features/home/use-home';
import type { FinishedSessionStats } from '@/features/workouts/data/session-repository';
import { formatDuration } from '@/features/workouts/domain/format';
import { useWeightFormat } from '@/features/settings/ui/use-settings';
import { sessionRepository, useNow } from '@/features/workouts/ui/use-sessions';
import { colors, radius, spacing } from '@/theme';

import { addMonths, isSameDay, monthGrid, startOfMonth } from '../domain/calendar';

function useMonthSessions(month: Date) {
  const version = useDatabaseVersion();
  const key = month.getTime();
  return useMemo(
    () => sessionRepository.finishedBetween(month, addMonths(month, 1)).reverse(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, version],
  );
}

export function HistoryScreen() {
  const today = useNow(60_000);
  const [month, setMonth] = useState(() => startOfMonth(today));
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const sessions = useMonthSessions(month);

  const shown = selectedDay
    ? sessions.filter((session) => isSameDay(session.startedAt, selectedDay))
    : sessions;
  const isCurrentMonth = month.getTime() === startOfMonth(today).getTime();

  const changeMonth = (delta: number) => {
    setMonth(addMonths(month, delta));
    setSelectedDay(null);
  };

  const header = (
    <View style={styles.header}>
      <AppText variant="title">Histórico</AppText>

      <View style={styles.monthRow}>
        <AppText variant="heading" style={styles.flex}>
          {formatMonth(month)}
        </AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Mês anterior"
          hitSlop={10}
          onPress={() => changeMonth(-1)}
        >
          <ChevronLeft size={20} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Próximo mês"
          accessibilityState={{ disabled: isCurrentMonth }}
          disabled={isCurrentMonth}
          hitSlop={10}
          onPress={() => changeMonth(1)}
          style={isCurrentMonth && styles.dimmed}
        >
          <ChevronRight size={20} />
        </Pressable>
      </View>

      <View>
        <View style={styles.week}>
          {weekdayLetters(WEEK_STARTS_ON).map((letter, i) => (
            <AppText key={i} variant="caption" tone="muted" style={styles.cell}>
              {letter}
            </AppText>
          ))}
        </View>
        {monthGrid(month, WEEK_STARTS_ON).map((row, r) => (
          <View key={r} style={styles.week}>
            {row.map((day, c) =>
              day ? (
                <DayCell
                  key={c}
                  day={day}
                  today={today}
                  trained={sessions.some((s) => isSameDay(s.startedAt, day))}
                  selected={selectedDay !== null && isSameDay(selectedDay, day)}
                  onPress={() =>
                    setSelectedDay(selectedDay && isSameDay(selectedDay, day) ? null : day)
                  }
                />
              ) : (
                <View key={c} style={styles.cell} />
              ),
            )}
          </View>
        ))}
      </View>

      <View style={styles.countRow}>
        <View style={styles.dot} />
        <AppText variant="caption" tone="secondary">
          {sessions.length} {sessions.length === 1 ? 'treino' : 'treinos'} em {monthName(month)}
        </AppText>
      </View>

      <AppText variant="caption" tone="secondary">
        {selectedDay ? formatShortDate(selectedDay) : 'Recentes'}
      </AppText>
    </View>
  );

  return (
    <Screen>
      <FlatList
        data={shown}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={header}
        renderItem={({ item }) => <SessionRow session={item} />}
        ListEmptyComponent={
          <AppText tone="secondary" style={styles.empty}>
            {selectedDay ? 'Nenhum treino neste dia.' : 'Nenhum treino neste mês.'}
          </AppText>
        }
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      />
    </Screen>
  );
}

function DayCell({
  day,
  today,
  trained,
  selected,
  onPress,
}: {
  day: Date;
  today: Date;
  trained: boolean;
  selected: boolean;
  onPress: () => void;
}) {
  const isToday = isSameDay(day, today);
  const isFuture = day > today && !isToday;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${formatShortDate(day)}${trained ? ', treinou' : ''}`}
      accessibilityState={{ selected, disabled: isFuture }}
      disabled={isFuture}
      onPress={onPress}
      style={styles.cell}
    >
      <View
        style={[styles.dayCircle, isToday && styles.today, selected && !isToday && styles.selected]}
      >
        <AppText
          tone={isFuture ? 'muted' : 'primary'}
          style={isToday ? styles.todayText : undefined}
        >
          {day.getDate()}
        </AppText>
      </View>
      <View style={[styles.dot, !trained && styles.hidden]} />
    </Pressable>
  );
}

function SessionRow({ session }: { session: FinishedSessionStats }) {
  const duration = session.endedAt.getTime() - session.startedAt.getTime();
  const weights = useWeightFormat();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/history/[id]', params: { id: session.id } })}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.flex}>
        <AppText numberOfLines={1}>{session.name}</AppText>
        <AppText variant="caption" tone="secondary">
          {formatShortDate(session.startedAt)} · {formatDuration(duration)}
        </AppText>
      </View>
      <AppText variant="caption" tone="secondary">
        {weights.volume(session.volumeKg)}
      </AppText>
      <ChevronRight color={colors.text.muted} size={18} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { paddingBottom: spacing.xxl },
  header: { gap: spacing.lg, paddingBottom: spacing.xs },
  monthRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  dimmed: { opacity: 0.3 },
  week: { flexDirection: 'row' },
  cell: { flex: 1, alignItems: 'center', textAlign: 'center', paddingVertical: 4, gap: 3 },
  dayCircle: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  today: { backgroundColor: colors.text.primary },
  todayText: { color: colors.bg.app },
  selected: { borderWidth: 1.5, borderColor: colors.text.primary },
  dot: { width: 5, height: 5, borderRadius: radius.full, backgroundColor: colors.accent.default },
  hidden: { opacity: 0 },
  countRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border.default,
  },
  pressed: { opacity: 0.6 },
  empty: { paddingVertical: spacing.xl, textAlign: 'center' },
});
