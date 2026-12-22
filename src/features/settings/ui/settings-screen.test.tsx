import { fireEvent, render, screen } from '@testing-library/react-native';

import { SettingsScreen } from './settings-screen';
import { settingsRepository } from './use-settings';

jest.mock('./use-settings', () => ({
  useSettings: () => ({ weightUnit: 'kg' }),
  settingsRepository: { update: jest.fn() },
}));
jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));

describe('SettingsScreen', () => {
  it('shows the current unit and saves a new one', async () => {
    await render(<SettingsScreen />);

    expect(screen.getByRole('tab', { name: 'Quilos (kg)' })).toBeSelected();
    await fireEvent.press(screen.getByRole('tab', { name: 'Libras (lb)' }));

    expect(settingsRepository.update).toHaveBeenCalledWith({ weightUnit: 'lb' });
  });
});
