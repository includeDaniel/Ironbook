import type { SupabaseClient } from '@supabase/supabase-js';

import { createAuth } from './auth';

function fakeClient(auth: Record<string, jest.Mock>) {
  return { auth } as unknown as SupabaseClient;
}

describe('createAuth', () => {
  it('explains that the cloud is unavailable without a client', async () => {
    const auth = createAuth(null);
    expect(auth.isConfigured).toBe(false);
    expect(await auth.signIn({ email: 'a@b.co', password: '123456' })).toEqual({
      ok: false,
      message: expect.stringMatching(/ainda não está disponível/),
    });
  });

  it('signs in with a trimmed email', async () => {
    const signInWithPassword = jest.fn().mockResolvedValue({ error: null });
    const auth = createAuth(fakeClient({ signInWithPassword }));

    expect(await auth.signIn({ email: ' a@b.co ', password: '123456' })).toEqual({ ok: true });
    expect(signInWithPassword).toHaveBeenCalledWith({ email: 'a@b.co', password: '123456' });
  });

  it('translates sign-in errors', async () => {
    const signInWithPassword = jest
      .fn()
      .mockResolvedValue({ error: { code: 'invalid_credentials' } });
    const auth = createAuth(fakeClient({ signInWithPassword }));

    expect(await auth.signIn({ email: 'a@b.co', password: 'errada' })).toEqual({
      ok: false,
      message: 'E-mail ou senha incorretos.',
    });
  });

  it('reports when a new account must confirm the email', async () => {
    const signUp = jest.fn().mockResolvedValue({ data: { session: null }, error: null });
    const auth = createAuth(fakeClient({ signUp }));

    expect(await auth.signUp({ email: 'a@b.co', password: '123456' })).toEqual({
      ok: true,
      needsConfirmation: true,
    });
  });

  it('treats a network failure as a connection error', async () => {
    const signInWithPassword = jest.fn().mockRejectedValue(new Error('Network request failed'));
    const auth = createAuth(fakeClient({ signInWithPassword }));

    expect(await auth.signIn({ email: 'a@b.co', password: '123456' })).toEqual({
      ok: false,
      message: expect.stringMatching(/Verifique a internet/),
    });
  });
});
