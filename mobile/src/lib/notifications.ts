import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { apiPost } from './api';
import { money, parseDate } from './format';
import { readReminders, writeReminders } from './storage';
import type { Requirement, Transaction } from './types';

export const REMINDER_CHANNEL = 'imscca-reminders';
export const DEFAULT_CHANNEL = 'default';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function configureChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(DEFAULT_CHANNEL, {
      name: 'IMSCCA updates',
      importance: Notifications.AndroidImportance.DEFAULT,
      lightColor: '#238354',
    });
    await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL, {
      name: 'Event and fee reminders',
      description: 'Reminders for upcoming IMSCCA events and unpaid fees.',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#238354',
    });
  } catch {
    // Expo Go and a few emulators do not implement channel management. Local
    // notifications still fall back to the default channel when available.
  }
}

export async function ensureNotificationPermissions(): Promise<boolean> {
  await configureChannels();
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch {
    return false;
  }
}

/**
 * Registers this device with the backend so club alerts can be pushed even when
 * the app is closed. Needs an Expo project id in app.json
 * (`expo.extra.eas.projectId`); without one the app still receives the in-app
 * feed and local notifications while it is running.
 */
export async function registerPushToken(): Promise<boolean> {
  try {
    const allowed = await ensureNotificationPermissions();
    if (!allowed) return false;

    const extra = (Constants.expoConfig?.extra ?? {}) as { eas?: { projectId?: string }; pushProjectId?: string };
    const projectId = extra.pushProjectId ?? extra.eas?.projectId ?? (Constants as unknown as { easConfig?: { projectId?: string } }).easConfig?.projectId;
    if (!projectId) return false;

    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    if (!token) return false;
    await apiPost('/register_push_token.php', { expo_token: token, platform: Platform.OS });
    return true;
  } catch {
    return false;
  }
}

function scheduleDate(base: Date, offsetMs: number): Date {
  return new Date(base.getTime() - offsetMs);
}

async function scheduleOne(
  key: string,
  title: string,
  body: string,
  date: Date,
  url?: string
): Promise<boolean> {
  if (date.getTime() <= Date.now() + 60_000) return false;
  try {
    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: url ? { url } : undefined,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date,
        channelId: REMINDER_CHANNEL,
      },
    });
    const reminders = await readReminders();
    reminders[key] = identifier;
    await writeReminders(reminders);
    return true;
  } catch {
    // Exact-alarm permission can be denied on Android 12+; a missing reminder
    // must never block the rest of the schedule.
    return false;
  }
}

export async function scheduleUpcomingReminders(
  requirements: Requirement[],
  transactions: Transaction[] = []
): Promise<{ scheduled: number; skipped: number }> {
  const allowed = await ensureNotificationPermissions();
  if (!allowed) return { scheduled: 0, skipped: requirements.length };

  const reminders = await readReminders();
  const keysFor = (prefix: string) => Object.keys(reminders).filter((key) => key.startsWith(prefix));
  for (const key of Object.keys(reminders)) {
    try {
      await Notifications.cancelScheduledNotificationAsync(reminders[key]);
    } catch {
      // Already fired or removed.
    }
    delete reminders[key];
  }
  await writeReminders(reminders);

  let scheduled = 0;
  let skipped = 0;
  const now = Date.now();

  for (const requirement of requirements) {
    const start = parseDate(requirement.start_datetime);
    if (!start || start.getTime() < now) continue;
    const isEvent = requirement.requirement_type === 'event' || requirement.requirement_type === 'activity';

    if (isEvent) {
      const dayBefore = scheduleDate(start, 24 * 60 * 60 * 1000);
      const hourBefore = scheduleDate(start, 60 * 60 * 1000);
      const body = `${requirement.title} starts ${dayBefore.getTime() > now ? 'tomorrow' : 'soon'}${requirement.location ? ` at ${requirement.location}` : ''}.`;
      if (await scheduleOne(`event:${requirement.requirement_id}:24h`, 'Upcoming IMSCCA event', body, dayBefore, `/event/${requirement.requirement_id}`)) scheduled += 1;
      else skipped += 1;
      if (await scheduleOne(`event:${requirement.requirement_id}:1h`, 'Starting in an hour', `${requirement.title} begins in one hour.`, hourBefore, `/event/${requirement.requirement_id}`)) scheduled += 1;
      else skipped += 1;
    }
  }

  for (const transaction of transactions) {
    const balance = Number(transaction.balance ?? 0);
    if (balance <= 0) continue;
    const due = parseDate(transaction.due_date);
    if (!due || due.getTime() < now) continue;
    const fee = requirements.find((item) => item.requirement_id === transaction.requirement_id);
    const title = fee?.title || transaction.description || 'IMSCCA fee';
    const threeDays = new Date(scheduleDate(due, 3 * 24 * 60 * 60 * 1000).setHours(9, 0, 0, 0));
    const oneDay = new Date(scheduleDate(due, 24 * 60 * 60 * 1000).setHours(9, 0, 0, 0));
    const body = `Your balance for ${title} is ${money(balance)}. Due ${due.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })}.`;
    if (await scheduleOne(`fee:${transaction.transaction_id}:3d`, 'Fee reminder', body, threeDays, `/fee/${transaction.requirement_id}`)) scheduled += 1;
    else skipped += 1;
    if (await scheduleOne(`fee:${transaction.transaction_id}:1d`, 'Fee due tomorrow', body, oneDay, `/fee/${transaction.requirement_id}`)) scheduled += 1;
    else skipped += 1;
  }

  return { scheduled, skipped };
}

export async function sendTestNotification(): Promise<boolean> {
  try {
    const allowed = await ensureNotificationPermissions();
    if (!allowed) return false;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'IMSCCA notifications are on',
        body: 'You will receive reminders for upcoming events and unpaid fees.',
        sound: true,
      },
      trigger: null,
    });
    return true;
  } catch {
    return false;
  }
}

export async function cancelAllReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await writeReminders({});
}

export async function scheduledReminderCount(): Promise<number> {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    return scheduled.length;
  } catch {
    return 0;
  }
}
