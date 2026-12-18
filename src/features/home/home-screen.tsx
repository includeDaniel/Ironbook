import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/colors';

export function HomeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Ironbook</Text>
      <Text style={styles.subtitle}>Seu caderno de treino.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    gap: 8,
  },
  title: {
    color: colors.text,
    fontSize: 32,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 16,
  },
});
