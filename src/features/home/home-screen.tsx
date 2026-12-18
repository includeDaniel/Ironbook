import { Link } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Screen } from '@/components/screen';
import { colors, spacing } from '@/theme';

export function HomeScreen() {
  return (
    <Screen style={styles.screen}>
      <View style={styles.header}>
        <AppText variant="title">Ironbook</AppText>
        <AppText tone="secondary">Seu caderno de treino.</AppText>
      </View>
      {/* Temporary entry point until the tab bar lands with the Fichas screens. */}
      <Link href="/exercises" asChild>
        <Pressable accessibilityRole="link" style={styles.link}>
          <AppText>Biblioteca de exercícios</AppText>
          <ChevronRight color={colors.text.muted} size={18} strokeWidth={1.75} />
        </Pressable>
      </Link>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { gap: spacing.xl },
  header: { gap: spacing.xs },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border.default,
  },
});
