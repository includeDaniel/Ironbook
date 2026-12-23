import { fireEvent, render, screen } from '@testing-library/react-native';

import { cloudSync, useSyncStatus } from '@/features/sync/ui/cloud-sync';

import { AccountScreen } from './account-screen';
import { auth, useAccount } from './use-account';

jest.mock('./use-account', () => ({
  useAccount: jest.fn(),
  auth: { isConfigured: true, signIn: jest.fn(), signUp: jest.fn(), signOut: jest.fn() },
}));
jest.mock('@/features/sync/ui/cloud-sync', () => ({
  cloudSync: { sync: jest.fn() },
  useSyncStatus: jest.fn(),
}));
jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));

const mockUseAccount = jest.mocked(useAccount);

describe('AccountScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAccount.mockReturnValue({ session: null, loading: false });
    jest.mocked(useSyncStatus).mockReturnValue({ syncing: false, lastSyncedAt: null, error: null });
  });

  it('validates the form before calling the server', async () => {
    await render(<AccountScreen />);

    await fireEvent.changeText(screen.getByLabelText('E-mail'), 'daniel@');
    await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));

    expect(screen.getByText('Digite um e-mail válido.')).toBeTruthy();
    expect(auth.signIn).not.toHaveBeenCalled();
  });

  it('signs in and shows the server error', async () => {
    jest
      .mocked(auth.signIn)
      .mockResolvedValue({ ok: false, message: 'E-mail ou senha incorretos.' });
    await render(<AccountScreen />);

    await fireEvent.changeText(screen.getByLabelText('E-mail'), 'daniel@exemplo.com');
    await fireEvent.changeText(screen.getByLabelText('Senha'), 'segredo1');
    await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));

    expect(auth.signIn).toHaveBeenCalledWith({ email: 'daniel@exemplo.com', password: 'segredo1' });
    expect(await screen.findByText('E-mail ou senha incorretos.')).toBeTruthy();
  });

  it('asks to confirm the email after creating an account', async () => {
    jest.mocked(auth.signUp).mockResolvedValue({ ok: true, needsConfirmation: true });
    await render(<AccountScreen />);

    await fireEvent.press(screen.getByRole('tab', { name: 'Criar conta' }));
    await fireEvent.changeText(screen.getByLabelText('E-mail'), 'daniel@exemplo.com');
    await fireEvent.changeText(screen.getByLabelText('Senha'), 'segredo1');
    await fireEvent.press(screen.getByRole('button', { name: 'Criar conta' }));

    expect(await screen.findByText(/Abra o link que enviamos/)).toBeTruthy();
  });

  it('shows who is logged in', async () => {
    mockUseAccount.mockReturnValue({
      session: { user: { email: 'daniel@exemplo.com' } } as never,
      loading: false,
    });
    await render(<AccountScreen />);

    expect(screen.getByText('daniel@exemplo.com')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sair da conta' })).toBeTruthy();
  });

  it('syncs on demand and shows the last failure', async () => {
    mockUseAccount.mockReturnValue({
      session: { user: { email: 'daniel@exemplo.com' } } as never,
      loading: false,
    });
    jest.mocked(useSyncStatus).mockReturnValue({
      syncing: false,
      lastSyncedAt: null,
      error: 'Não foi possível sincronizar. Confira sua conexão e tente de novo.',
    });
    await render(<AccountScreen />);

    expect(screen.getByText('Ainda não sincronizado')).toBeTruthy();
    expect(screen.getByText(/Não foi possível sincronizar/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Sincronizar agora' }));
    expect(cloudSync.sync).toHaveBeenCalled();
  });
});
