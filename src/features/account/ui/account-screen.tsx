import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { KeyboardDoneButton, useKeyboardVisible } from '@/components/keyboard';
import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { SegmentedControl } from '@/components/segmented-control';
import { TextField } from '@/components/text-field';
import { colors, spacing } from '@/theme';

import { formatLastSync } from '@/features/sync/domain/format';
import { cloudSync, useSyncStatus } from '@/features/sync/ui/cloud-sync';

import { validateCredentials, type CredentialErrors } from '../domain/credentials';
import { auth, useAccount } from './use-account';

type Mode = 'signIn' | 'signUp';

const MODE_OPTIONS: readonly { id: Mode; label: string }[] = [
  { id: 'signIn', label: 'Entrar' },
  { id: 'signUp', label: 'Criar conta' },
];

/** Login for the cloud backup. The app keeps working without an account. */
export function AccountScreen() {
  const keyboardVisible = useKeyboardVisible();
  const { session, loading } = useAccount();

  return (
    <Screen>
      <ScreenHeader
        title="Conta e backup"
        showBack
        right={keyboardVisible ? <KeyboardDoneButton /> : undefined}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        {!auth.isConfigured ? (
          <AppText tone="secondary">
            O backup na nuvem ainda não está disponível nesta versão do app. Seus treinos continuam
            salvos neste celular.
          </AppText>
        ) : loading ? (
          <ActivityIndicator color={colors.text.secondary} />
        ) : session ? (
          <SignedIn email={session.user.email ?? ''} />
        ) : (
          <SignInForm />
        )}
      </ScrollView>
    </Screen>
  );
}

function SignedIn({ email }: { email: string }) {
  const sync = useSyncStatus();
  const now = useClock();
  const confirmSignOut = () =>
    Alert.alert('Sair da conta?', 'Seus treinos continuam salvos neste celular.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: () => void auth.signOut() },
    ]);

  return (
    <View style={styles.section}>
      <View style={styles.titles}>
        <AppText variant="caption" tone="secondary">
          Conectado como
        </AppText>
        <AppText variant="heading">{email}</AppText>
      </View>
      <View style={styles.titles}>
        <AppText variant="caption" tone="secondary">
          Backup
        </AppText>
        <AppText>
          {sync.syncing ? 'Sincronizando…' : formatLastSync(sync.lastSyncedAt, now)}
        </AppText>
        {sync.error ? <AppText tone="accent">{sync.error}</AppText> : null}
      </View>
      <Button
        label="Sincronizar agora"
        onPress={() => void cloudSync.sync()}
        loading={sync.syncing}
        disabled={sync.syncing}
      />
      <Button variant="secondary" label="Sair da conta" onPress={confirmSignOut} />
    </View>
  );
}

/** The current time, refreshed every 30 seconds for relative times. */
function useClock(): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

function SignInForm() {
  const [mode, setMode] = useState<Mode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<CredentialErrors>({});
  const [message, setMessage] = useState<{ text: string; tone: 'accent' | 'secondary' }>();
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    const found = validateCredentials({ email, password });
    setErrors(found);
    setMessage(undefined);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    const result =
      mode === 'signIn'
        ? await auth.signIn({ email, password })
        : await auth.signUp({ email, password });
    setSubmitting(false);

    if (!result.ok) setMessage({ text: result.message, tone: 'accent' });
    else if (result.needsConfirmation) {
      setMessage({
        text: 'Conta criada. Abra o link que enviamos para o seu e-mail e depois toque em "Entrar".',
        tone: 'secondary',
      });
      setMode('signIn');
    }
  };

  return (
    <View style={styles.section}>
      <AppText tone="secondary">
        Com uma conta, seus treinos ficam guardados na nuvem e voltam se você trocar de celular.
      </AppText>
      <SegmentedControl options={MODE_OPTIONS} value={mode} onChange={setMode} />
      <TextField
        label="E-mail"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
      />
      <TextField
        label="Senha"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        secureTextEntry
        autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
        textContentType={mode === 'signIn' ? 'password' : 'newPassword'}
        onSubmitEditing={submit}
      />
      {message ? <AppText tone={message.tone}>{message.text}</AppText> : null}
      <Button
        label={mode === 'signIn' ? 'Entrar' : 'Criar conta'}
        onPress={submit}
        loading={submitting}
        disabled={submitting}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.xl, paddingBottom: spacing.xxl },
  section: { gap: spacing.lg },
  titles: { gap: spacing.xs },
});
