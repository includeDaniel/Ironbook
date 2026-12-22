import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { SegmentedControl } from '@/components/segmented-control';
import { spacing } from '@/theme';

import { WEIGHT_UNIT_OPTIONS } from '../domain/weight-unit';
import { settingsRepository, useSettings } from './use-settings';

/** App preferences. For now, the weight unit. */
export function SettingsScreen() {
  const { weightUnit } = useSettings();

  return (
    <Screen>
      <ScreenHeader title="Ajustes" showBack />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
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
});
