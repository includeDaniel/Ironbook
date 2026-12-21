import { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet } from 'react-native';

import { AppText } from './app-text';

/** True while the on-screen keyboard is open. */
export function useKeyboardVisible(): boolean {
  const [visible, setVisible] = useState(() => Keyboard.isVisible());
  useEffect(() => {
    // iOS has "will" events, so the button shows up together with the keyboard.
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, () => setVisible(true));
    const hide = Keyboard.addListener(hideEvent, () => setVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return visible;
}

/**
 * "Concluir" button that closes the keyboard. Numeric keyboards have no return
 * key on iOS, and tapping outside can hit another field, so screens with inputs
 * show this in their header while the keyboard is open.
 */
export function KeyboardDoneButton() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Fechar teclado"
      hitSlop={12}
      onPress={() => Keyboard.dismiss()}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <AppText tone="accent" style={styles.label}>
        Concluir
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { paddingVertical: 4 },
  pressed: { opacity: 0.6 },
  label: { fontWeight: '600' },
});
