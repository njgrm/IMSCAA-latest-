import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

interface Alert {
  notification_id: number;
  kind: string;
  title: string;
  body: string;
  link?: string | null;
  is_read: boolean;
  created_at: string;
}

/**
 * Bell in the web navbar backed by the same alert feed the mobile app uses
 * (/get_notifications.php). Alerts link to the matching web screen, so an
 * officer can go from "New event registration" straight to the registrant list.
 */
const NotificationBell: React.FC = () => {
  const navigate = useNavigate();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const unread = alerts.filter(item => !item.is_read).length;

  const load = useCallback(async () => {
    try {
      const response = await fetch('/my-app-server/get_notifications.php?limit=12', { credentials: 'include' });
      if (!response.ok) return;
      const data = await response.json();
      setAlerts(Array.isArray(data?.notifications) ? data.notifications : []);
    } catch {
      // Alerts are supplementary; a failure must not disturb the page.
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 30_000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Server links use mobile routes (/event/8, /fee/3, …). Map them onto web pages.
  const webPath = (link?: string | null): string | null => {
    if (!link) return null;
    const event = link.match(/^\/event\/(\d+)/);
    if (event) return `/registrations?event=${event[1]}`;
    if (/^\/fee\/\d+/.test(link) || /^\/transaction\/\d+/.test(link)) return '/transactions';
    if (/^\/member\/\d+/.test(link)) return '/members';
    if (/^\/attendance\//.test(link)) return '/attendance/list';
    return null;
  };

  const openAlert = async (alert: Alert) => {
    setOpen(false);
    if (!alert.is_read) {
      try {
        await fetch('/my-app-server/mark_notifications_read.php', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ notification_id: alert.notification_id }),
        });
        setAlerts(previous => previous.map(item => item.notification_id === alert.notification_id ? { ...item, is_read: true } : item));
      } catch {
        // Reading is best-effort.
      }
    }
    const target = webPath(alert.link);
    if (target) navigate(target);
  };

  const markAllRead = async () => {
    try {
      await fetch('/my-app-server/mark_notifications_read.php', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      setAlerts(previous => previous.map(item => ({ ...item, is_read: true })));
    } catch {
      // Best-effort.
    }
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => {
          setOpen(value => !value);
          if (!open) void load();
        }}
        aria-label={unread > 0 ? `Alerts, ${unread} unread` : 'Alerts'}
        aria-expanded={open}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg text-gray-600 transition-colors hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
      >
        <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl dark:border-gray-700 dark:bg-gray-800 sm:w-96">
          <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-700">
            <p className="text-sm font-bold text-gray-900 dark:text-white">Alerts</p>
            {unread > 0 && (
              <button type="button" onClick={() => void markAllRead()} className="text-xs font-medium text-primary-600 hover:underline dark:text-primary-400">
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {alerts.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                No alerts yet. New registrations, payments, and attendance updates appear here.
              </p>
            ) : (
              <ul className="divide-y divide-gray-100 dark:divide-gray-700">
                {alerts.map(alert => (
                  <li key={alert.notification_id}>
                    <button
                      type="button"
                      onClick={() => void openAlert(alert)}
                      className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/60"
                    >
                      <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${alert.is_read ? 'bg-gray-300 dark:bg-gray-600' : 'bg-primary-500'}`} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-gray-900 dark:text-white">{alert.title}</span>
                        <span className="mt-0.5 block text-xs leading-5 text-gray-600 dark:text-gray-300">{alert.body}</span>
                        <span className="mt-1 block text-[11px] text-gray-400 dark:text-gray-500">
                          {new Date(alert.created_at.replace(' ', 'T')).toLocaleString()}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
