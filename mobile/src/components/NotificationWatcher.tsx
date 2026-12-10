import { useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { apiGet } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { registerPushToken } from '@/lib/notifications';

export interface ServerAlert {
  notification_id: number;
  kind: string;
  title: string;
  body: string;
  link?: string | null;
  is_read: boolean;
  created_at: string;
}

interface AlertFeed {
  notifications: ServerAlert[];
  unread: number;
}

/**
 * Keeps the signed-in device in sync with the club notification feed.
 *
 * - Registers an Expo push token when the app is configured with a project id.
 * - Polls the feed while the app is open and raises a local notification for
 *   each new alert, so members see registrations, payments, and attendance
 *   updates without waiting for a manual refresh.
 * - Opens the linked screen when a notification is tapped.
 */
export default function NotificationWatcher() {
  const { user, token } = useAuth();
  const router = useRouter();
  const lastSeen = useRef<number | null>(null);
  const inFlight = useRef(false);

  useEffect(() => {
    if (!user || !token) {
      lastSeen.current = null;
      return;
    }
    let active = true;

    const poll = async () => {
      if (inFlight.current) return;
      inFlight.current = true;
      try {
        const feed = await apiGet<AlertFeed>('/get_notifications.php', { limit: 15 });
        if (!active) return;
        const items = Array.isArray(feed?.notifications) ? feed.notifications : [];
        const newest = items.reduce((max, item) => Math.max(max, item.notification_id), 0);

        if (lastSeen.current === null) {
          // First run after launch: do not replay the backlog.
          lastSeen.current = newest;
          return;
        }
        if (newest > lastSeen.current) {
          const since = lastSeen.current;
          lastSeen.current = newest;
          const fresh = items
            .filter((item) => item.notification_id > since)
            .sort((a, b) => a.notification_id - b.notification_id)
            .slice(-3);
          for (const item of fresh) {
            await Notifications.scheduleNotificationAsync({
              content: {
                title: item.title,
                body: item.body,
                data: { link: item.link ?? null },
                sound: true,
              },
              trigger: null,
            }).catch(() => undefined);
          }
        }
      } catch {
        // Offline or expired session; the next poll retries.
      } finally {
        inFlight.current = false;
      }
    };

    void registerPushToken().catch(() => undefined);
    void poll();

    const timer = setInterval(() => {
      if (AppState.currentState === 'active') void poll();
    }, 25_000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void poll();
    });

    return () => {
      active = false;
      clearInterval(timer);
      subscription.remove();
    };
  }, [user, token]);

  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const link = (response.notification.request.content.data as { link?: string | null } | null)?.link;
      if (typeof link === 'string' && link.startsWith('/')) {
        router.push(link as never);
      }
    });
    return () => subscription.remove();
  }, [router]);

  return null;
}
