import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ChevronLeft } from './icons';

import { colors, spacing } from '@/theme';

import { AppText } from './app-text';

export interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  /** Shows a back button that pops the current route. */
  showBack?: boolean;
  /** Icon button on the right, e.g. "+" to create something. */
  action?: { label: string; icon: ReactNode; onPress: () => void };
  /** Any element on the right, e.g. the keyboard's "Concluir". Wins over `action`. */
  right?: ReactNode;
}

export function ScreenHeader({
  title,
  subtitle,
  showBack = false,
  action,
  right,
}: ScreenHeaderProps) {
  return (
    <View style={styles.container}>
      {showBack && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          hitSlop={12}
          onPress={() => router.back()}
          style={styles.back}
        >
          <ChevronLeft color={colors.text.primary} size={24} strokeWidth={1.75} />
        </Pressable>
      )}
      <View style={styles.titles}>
        <AppText variant="title" numberOfLines={2}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" tone="secondary">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {right ? (
        <View style={styles.action}>{right}</View>
      ) : (
        action && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={action.label}
            hitSlop={12}
            onPress={action.onPress}
            style={({ pressed }) => [styles.action, pressed && styles.pressed]}
          >
            {action.icon}
          </Pressable>
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  back: { paddingTop: 6, marginLeft: -4 },
  titles: { flex: 1, gap: 2 },
  action: { paddingTop: 6 },
  pressed: { opacity: 0.6 },
});
