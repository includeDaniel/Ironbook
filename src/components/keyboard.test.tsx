import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Keyboard, Text } from 'react-native';

import { KeyboardDoneButton, useKeyboardVisible } from './keyboard';

function Probe() {
  const visible = useKeyboardVisible();
  return visible ? <KeyboardDoneButton /> : <Text>fechado</Text>;
}

describe('keyboard', () => {
  it('shows "Concluir" while the keyboard is open and closes it on press', async () => {
    const handlers: Record<string, () => void> = {};
    jest.spyOn(Keyboard, 'addListener').mockImplementation((event, handler) => {
      handlers[event] = handler as () => void;
      return { remove: jest.fn() } as unknown as ReturnType<typeof Keyboard.addListener>;
    });
    const dismiss = jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => {});

    await render(<Probe />);
    expect(screen.getByText('fechado')).toBeTruthy();

    const showEvent = Object.keys(handlers).find((name) => name.includes('Show'))!;
    await act(() => handlers[showEvent]());
    await fireEvent.press(screen.getByText('Concluir'));
    expect(dismiss).toHaveBeenCalled();

    const hideEvent = Object.keys(handlers).find((name) => name.includes('Hide'))!;
    await act(() => handlers[hideEvent]());
    expect(screen.getByText('fechado')).toBeTruthy();
  });
});
