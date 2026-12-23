import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { ChevronRight } from '@/components/icons';
import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { SegmentedControl } from '@/components/segmented-control';
import { colors, spacing } from '@/theme';

import { WEIGHT_UNIT_OPTIONS } from '../domain/weight-unit';
import { settingsRepository, useSettings } from './use-settings';

/** App preferences: the account for the cloud backup and the weight unit. */
export function SettingsScreen() {
  const { weightUnit } = useSettings();

  return (
    <Screen>
      <ScreenHeader title="Ajustes" showBack />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/account')}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        >
          <View style={styles.rowText}>
            <AppText variant="heading">Conta e backup</AppText>
            <AppText variant="caption" tone="secondary">
              Guarde seus treinos na nuvem
            </AppText>
          </View>
          <ChevronRight color={colors.text.secondary} size={20} />
        </Pressable>

        <View style={styles.section}>
          <AppText variant="heading">Unidade de peso</AppText>
          <SegmentedControl
            options={WEIGHT_UNIT_OPTIONS}
            value={weightUnit}
            onChange={(unit) => settingsRepository.update({ weightUnit: unit })}
          />
          <AppText variant="caption" tone="secondary">
            Vale para o app todo: treino, histórico, recordes e progresso. Os treinos já salvos são
            convertidos automaticamente.
          </AppText>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: spacing.xxl, gap: spacing.xl },
  section: { gap: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingBottom: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border.default,
  },
  rowText: { flex: 1, gap: spacing.xs },
  pressed: { opacity: 0.6 },
});
