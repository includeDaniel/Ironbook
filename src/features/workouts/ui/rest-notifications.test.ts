import * as Notifications from 'expo-notifications';

import { flushRestNotifications, startRestNotifications } from './rest-notifications';
import { restTimer } from './rest-timer';

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(() => Promise.resolve()),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(() => Promise.resolve()),
  SchedulableTriggerInputTypes: { TIME_INTERVAL: 'timeInterval' },
  AndroidImportance: { HIGH: 4 },
}));

const mocked = jest.mocked(Notifications);

describe('rest notifications', () => {
  let stop: () => void;

  beforeEach(() => {
    jest.clearAllMocks();
    let n = 0;
    mocked.scheduleNotificationAsync.mockImplementation(async () => `n${++n}`);
    stop = startRestNotifications();
  });

  afterEach(async () => {
    restTimer.stop();
    stop();
    await flushRestNotifications();
  });

  it('schedules the end of the rest and reschedules when it is adjusted', async () => {
    mocked.getPermissionsAsync.mockResolvedValue({ granted: true } as never);

    restTimer.start(90);
    await flushRestNotifications();
    expect(mocked.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        content: expect.objectContaining({ title: 'Descanso encerrado' }),
        trigger: expect.objectContaining({ seconds: 90, channelId: 'rest' }),
      }),
    );

    restTimer.adjust(15);
    await flushRestNotifications();
    expect(mocked.cancelScheduledNotificationAsync).toHaveBeenCalledWith('n1');
    expect(mocked.scheduleNotificationAsync).toHaveBeenLastCalledWith(
      expect.objectContaining({ trigger: expect.objectContaining({ seconds: 105 }) }),
    );

    restTimer.stop();
    await flushRestNotifications();
    expect(mocked.cancelScheduledNotificationAsync).toHaveBeenLastCalledWith('n2');
  });

  it('asks for permission and schedules nothing without it', async () => {
    mocked.getPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: true } as never);
    mocked.requestPermissionsAsync.mockResolvedValue({ granted: false } as never);

    restTimer.start(60);
    await flushRestNotifications();

    expect(mocked.requestPermissionsAsync).toHaveBeenCalled();
    expect(mocked.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('keeps notifications hidden while the app is open', async () => {
    const handler = mocked.setNotificationHandler.mock.calls[0][0]!;
    await expect(handler.handleNotification({} as never)).resolves.toMatchObject({
      shouldShowBanner: false,
      shouldPlaySound: false,
    });
  });
});
