import type { Session, SupabaseClient } from '@supabase/supabase-js';

import { authErrorMessage, type Credentials } from '../domain/credentials';

export type AuthResult = { ok: true; needsConfirmation?: boolean } | { ok: false; message: string };

/** Email and password login on Supabase Auth. Every call is a no-op without a client. */
export function createAuth(client: SupabaseClient | null) {
  const unavailable: AuthResult = {
    ok: false,
    message: 'O backup na nuvem ainda não está disponível nesta versão do app.',
  };
  const failure = (error: { code?: string } | null): AuthResult => ({
    ok: false,
    message: authErrorMessage(error?.code),
  });

  return {
    isConfigured: client !== null,

    async signIn({ email, password }: Credentials): Promise<AuthResult> {
      if (!client) return unavailable;
      try {
        const { error } = await client.auth.signInWithPassword({ email: email.trim(), password });
        return error ? failure(error) : { ok: true };
      } catch {
        return failure(null);
      }
    },

    /** Creates the account. Without a session, the project asks to confirm the email first. */
    async signUp({ email, password }: Credentials): Promise<AuthResult> {
      if (!client) return unavailable;
      try {
        const { data, error } = await client.auth.signUp({ email: email.trim(), password });
        if (error) return failure(error);
        return { ok: true, needsConfirmation: data.session === null };
      } catch {
        return failure(null);
      }
    },

    async signOut(): Promise<void> {
      await client?.auth.signOut();
    },

    async getSession(): Promise<Session | null> {
      if (!client) return null;
      const { data } = await client.auth.getSession();
      return data.session;
    },

    /** Calls `listener` on every login, logout and token refresh. Returns the unsubscribe. */
    onChange(listener: (session: Session | null) => void): () => void {
      if (!client) return () => undefined;
      const { data } = client.auth.onAuthStateChange((_event, session) => listener(session));
      return () => data.subscription.unsubscribe();
    },
  };
}

export type Auth = ReturnType<typeof createAuth>;
