import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Vibration, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { formatRest } from '@/features/routines/domain/targets';
import { colors, radius, spacing } from '@/theme';

import { restTimer, secondsLeft, useRestTimer } from './rest-timer';
import { useNow } from './use-sessions';

/** Rest countdown with −15 s / +15 s, shown while a rest is running. Vibrates at the end. */
export function RestCard() {
  const timer = useRestTimer();
  const now = useNow(250);
  const left = timer ? secondsLeft(timer, now.getTime()) : 0;
  const endsAt = timer?.endsAt;
  const notified = useRef<number | null>(null);

  useEffect(() => {
    if (endsAt != null && left === 0 && notified.current !== endsAt) {
      notified.current = endsAt;
      Vibration.vibrate(400);
      restTimer.stop();
    }
  }, [endsAt, left]);

  if (!timer || left === 0) return null;

  return (
    <View style={styles.card} accessibilityLiveRegion="polite">
      <View style={styles.text}>
        <AppText variant="caption" tone="secondary">
          Descanso
        </AppText>
        <AppText variant="metric" accessibilityLabel={`Descanso: ${formatRest(left)}`}>
          {formatRest(left)}
        </AppText>
      </View>
      <AdjustButton label="−15 s" onPress={() => restTimer.adjust(-15)} />
      <AdjustButton label="+15 s" onPress={() => restTimer.adjust(15)} />
    </View>
  );
}

function AdjustButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label === '+15 s' ? 'Mais 15 segundos' : 'Menos 15 segundos'}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <AppText variant="caption">{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.bg.surface,
  },
  text: { flex: 1, gap: 2 },
  button: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.bg.app,
  },
  pressed: { opacity: 0.6 },
});
