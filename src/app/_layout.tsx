import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { DatabaseProvider } from '@/db/database-provider';
import { seedExerciseLibrary } from '@/features/exercises/data/seed';
import { CloudSyncStarter } from '@/features/sync/ui/cloud-sync-starter';
import { startRestNotifications } from '@/features/workouts/ui/rest-notifications';
import { startSessionRefresh } from '@/lib/supabase';
import { colors, fontAssets } from '@/theme';

// Keep the native splash screen up until the fonts load. It is the loading state.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  // On a font error, continue with the system font instead of blocking the app.
  const ready = fontsLoaded || fontError !== null;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  // Notifies the end of each rest when the app is in the background.
  useEffect(() => startRestNotifications(), []);

  // Keeps the cloud login fresh while the app is open.
  useEffect(() => startSessionRefresh(), []);

  // Nothing to render yet: the splash screen is still covering the app, so a
  // loading indicator here would never be seen.
  if (!ready) return null;

  return (
    <DatabaseProvider onReady={seedExerciseLibrary}>
      <StatusBar style="light" />
      <CloudSyncStarter />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg.app },
        }}
      />
    </DatabaseProvider>
  );
}
