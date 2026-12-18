import { StyleSheet, View } from 'react-native';

import { AppText } from './app-text';
import { Screen } from './screen';

/** Placeholder for tabs that are not built yet. */
export function ComingSoon({ title, description }: { title: string; description: string }) {
  return (
    <Screen>
      <AppText variant="title">{title}</AppText>
      <View style={styles.body}>
        <AppText tone="secondary">{description}</AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ body: { paddingTop: 12 } });
