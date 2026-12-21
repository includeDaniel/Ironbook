import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { restTimer, type RestTimerState } from './rest-timer';

const CHANNEL_ID = 'rest';

let scheduledId: string | null = null;
let permissionAsked = false;
let queue: Promise<void> = Promise.resolve();

async function cancelScheduled() {
  if (!scheduledId) return;
  const id = scheduledId;
  scheduledId = null;
  await Notifications.cancelScheduledNotificationAsync(id);
}

async function ensurePermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  // Ask once per app run, the first time a rest starts, not on every set.
  if (permissionAsked || !current.canAskAgain) return false;
  permissionAsked = true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

async function sync(state: RestTimerState | null) {
  await cancelScheduled();
  if (!state) return;
  const seconds = Math.round((state.endsAt - Date.now()) / 1000);
  if (seconds < 1 || !(await ensurePermission())) return;
  scheduledId = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Descanso encerrado',
      body: 'Hora da próxima série.',
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
      channelId: CHANNEL_ID,
    },
  });
}

/**
 * Schedules a local notification for the end of each rest, so the user hears
 * about it with the app in the background or the phone locked. With the app
 * open, the rest card vibrates instead and the notification stays hidden.
 * Call once at startup; returns a function that stops it.
 */
export function startRestNotifications(): () => void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: false,
      shouldShowList: false,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    void Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Descanso',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 400, 200, 400],
    });
  }
  const unsubscribe = restTimer.subscribe(() => {
    const state = restTimer.get();
    // Runs one change at a time, so a quick −15 s / +15 s never leaves two scheduled.
    queue = queue.then(() => sync(state)).catch(() => undefined);
  });
  return () => {
    unsubscribe();
    queue = queue.then(cancelScheduled).catch(() => undefined);
  };
}

/** Test-only: waits for pending scheduling work. */
export function flushRestNotifications(): Promise<void> {
  return queue;
}
