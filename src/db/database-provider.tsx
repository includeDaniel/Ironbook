import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import type { PropsWithChildren } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { colors, spacing } from '@/theme';

import migrations from '../../drizzle/migrations';
import { db } from './client';

/** Runs pending migrations before rendering the app. */
export function DatabaseProvider({ children }: PropsWithChildren) {
  const { success, error } = useMigrations(db, migrations);

  if (error) {
    return (
      <View style={styles.container}>
        <AppText style={styles.centered}>Não foi possível abrir o banco de dados.</AppText>
        <AppText variant="caption" tone="secondary" style={styles.centered}>
          {error.message}
        </AppText>
      </View>
    );
  }

  if (!success) {
    return (
      <View style={styles.container}>
        <ActivityIndicator color={colors.accent.default} />
      </View>
    );
  }

  return children;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.xl,
    backgroundColor: colors.bg.app,
  },
  centered: { textAlign: 'center' },
});
