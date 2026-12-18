import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/theme';

import { AppText } from './app-text';

export interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  /** Shows a back button that pops the current route. */
  showBack?: boolean;
}

export function ScreenHeader({ title, subtitle, showBack = false }: ScreenHeaderProps) {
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  back: { paddingTop: 6, marginLeft: -4 },
  titles: { flex: 1, gap: 2 },
});
