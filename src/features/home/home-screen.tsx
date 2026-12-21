import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Screen } from '@/components/screen';
import { spacing } from '@/theme';

export function HomeScreen() {
  return (
    <Screen>
      <View style={styles.header}>
        <AppText variant="title">Ironbook</AppText>
        <AppText tone="secondary">Seu caderno de treino.</AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.xs },
});
