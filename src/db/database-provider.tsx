import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { useState, type PropsWithChildren } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { colors, spacing } from '@/theme';

import migrations from '../../drizzle/migrations';
import { db } from './client';
import type { Database } from './types';

export interface DatabaseProviderProps extends PropsWithChildren {
  /** Runs once after migrations, e.g. to load bundled data. Must be idempotent. */
  onReady?: (db: Database) => void;
}

/** Runs pending migrations (and `onReady`) before rendering the app. */
export function DatabaseProvider({ children, onReady }: DatabaseProviderProps) {
  const { success, error } = useMigrations(db, migrations);

  if (error) return <DatabaseError error={error} />;

  if (!success) {
    return (
      <View style={styles.container}>
        <ActivityIndicator color={colors.accent.default} />
      </View>
    );
  }

  return <ReadyGate onReady={onReady}>{children}</ReadyGate>;
}

/** Mounted only after migrations, so `onReady` runs exactly once per app start. */
function ReadyGate({ children, onReady }: DatabaseProviderProps) {
  const [setupError] = useState<Error | null>(() => {
    try {
      onReady?.(db);
      return null;
    } catch (e) {
      return e instanceof Error ? e : new Error(String(e));
    }
  });

  if (setupError) return <DatabaseError error={setupError} />;
  return children;
}

function DatabaseError({ error }: { error: Error }) {
  return (
    <View style={styles.container}>
      <AppText style={styles.centered}>Não foi possível abrir o banco de dados.</AppText>
      <AppText variant="caption" tone="secondary" style={styles.centered}>
        {error.message}
      </AppText>
    </View>
  );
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
