import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingView,
  Screen,
  SectionTitle,
} from '@/components/ui';
import { formatDate, formatDateTime, money, num, relativeFromNow } from '@/lib/format';
import {
  cancelAllReminders,
  ensureNotificationPermissions,
  scheduleUpcomingReminders,
  scheduledReminderCount,
  sendTestNotification,
} from '@/lib/notifications';
import { type Palette, radius, spacing, useTheme, useThemedStyles } from '@/lib/theme';
import { useToast } from '@/lib/toast';
import type { Requirement, Transaction } from '@/lib/types';
import { useApiQuery } from '@/lib/useApi';

export default function NotificationsScreen() {
  const toast = useToast();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const requirements = useApiQuery<Requirement[]>('requirements', '/get_requirement.php');
  const transactions = useApiQuery<Transaction[]>('transactions', '/get_transaction.php');
  const [permission, setPermission] = useState('checking');
  const [scheduled, setScheduled] = useState(0);
  const [busy, setBusy] = useState(false);

  const refreshPermission = async () => {
    const status = await Notifications.getPermissionsAsync();
    setPermission(status.granted ? 'granted' : status.status);
    setScheduled(await scheduledReminderCount());
  };

  useEffect(() => {
    void refreshPermission();
  }, []);

  const upcoming = useMemo(() => {
    const now = Date.now();
    return (requirements.data ?? [])
      .filter((item) => (item.requirement_type === 'event' || item.requirement_type === 'activity') && new Date(item.start_datetime.replace(' ', 'T')).getTime() > now)
      .sort((a, b) => new Date(a.start_datetime.replace(' ', 'T')).getTime() - new Date(b.start_datetime.replace(' ', 'T')).getTime())
      .slice(0, 8);
  }, [requirements.data]);

  const unpaid = useMemo(
    () => (transactions.data ?? [])
      .filter((item) => num(item.balance ?? num(item.amount_due) - num(item.amount_paid)) > 0)
      .sort((a, b) => new Date(a.due_date ?? 0).getTime() - new Date(b.due_date ?? 0).getTime())
      .slice(0, 8),
    [transactions.data]
  );

  const enable = async () => {
    setBusy(true);
    const allowed = await ensureNotificationPermissions();
    if (!allowed) {
      toast.error('Notifications are blocked. Enable them in Android settings.');
      setBusy(false);
      await refreshPermission();
      return;
    }
    const result = await scheduleUpcomingReminders(requirements.data ?? [], transactions.data ?? []);
    setBusy(false);
    await refreshPermission();
    toast.success(`${result.scheduled} reminder${result.scheduled === 1 ? '' : 's'} scheduled.`);
  };

  const test = async () => {
    const ok = await sendTestNotification();
    toast[ok ? 'success' : 'error'](ok ? 'Test notification sent.' : 'Allow notifications first.');
    await refreshPermission();
  };

  const cancel = async () => {
    await cancelAllReminders();
    await refreshPermission();
    toast.info('All scheduled reminders cleared.');
  };

  if (requirements.loading && !requirements.data) return <LoadingView label="Loading reminders…" />;

  return (
    <Screen refreshing={requirements.refreshing || transactions.refreshing} onRefresh={() => { requirements.refresh(); transactions.refresh(); void refreshPermission(); }}>
      <AppHeader title="Reminders" subtitle="Notifications for events and fees" back onBack={() => router.back()} right={<Badge label={`${scheduled} scheduled`} />} />

      <Card style={styles.status}>
        <View style={[styles.statusIcon, { backgroundColor: permission === 'granted' ? colors.primarySoft : colors.warningSoft }]}>
          <Ionicons name={permission === 'granted' ? 'notifications' : 'notifications-off'} size={22} color={permission === 'granted' ? colors.primary : colors.warning} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.statusTitle}>{permission === 'granted' ? 'Notifications are enabled' : 'Notifications are off'}</Text>
          <Text style={styles.statusText}>
            {permission === 'granted'
              ? `${scheduled} reminder${scheduled === 1 ? '' : 's'} scheduled on this device.`
              : 'Enable notifications to schedule event and fee reminders.'}
          </Text>
        </View>
      </Card>

      <View style={styles.actions}>
        <Button title={busy ? 'Scheduling…' : 'Schedule reminders'} icon="alarm-outline" onPress={enable} loading={busy} style={styles.flex} />
        <Button title="Test" icon="notifications-outline" variant="ghost" onPress={test} style={{ width: 96 }} />
      </View>
      <Button title="Clear all scheduled reminders" icon="trash-outline" variant="ghost" compact onPress={cancel} style={{ marginTop: spacing.sm }} />

      <SectionTitle title="Upcoming events" />
      {upcoming.map((item) => (
        <Card key={item.requirement_id} style={styles.row} onPress={() => router.push({ pathname: '/event/[id]', params: { id: String(item.requirement_id) } })}>
          <View style={styles.icon}><Ionicons name="calendar-outline" size={18} color={colors.primary} /></View>
          <View style={styles.flex}>
            <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
            <Text style={styles.meta} numberOfLines={2}>{formatDateTime(item.start_datetime)} · {relativeFromNow(item.start_datetime)}</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={colors.border} />
        </Card>
      ))}
      {upcoming.length === 0 ? <EmptyState icon="calendar-outline" title="No upcoming events" message="Event reminders will appear here." /> : null}

      <SectionTitle title="Unpaid fees" />
      {unpaid.map((item) => (
        <Card key={item.transaction_id} style={styles.row} onPress={() => router.push({ pathname: '/fee/[id]', params: { id: String(item.requirement_id) } })}>
          <View style={[styles.icon, { backgroundColor: colors.accentSoft }]}><Ionicons name="cash-outline" size={18} color={colors.accent} /></View>
          <View style={styles.flex}>
            <Text style={styles.title} numberOfLines={2}>{item.description || 'Fee'}</Text>
            <Text style={styles.meta} numberOfLines={2}>Balance {money(item.balance)} · due {formatDate(item.due_date)}</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={colors.border} />
        </Card>
      ))}
      {unpaid.length === 0 ? <EmptyState icon="checkmark-circle-outline" title="No unpaid fees" message="Nothing to remind you about." /> : null}

      <Card style={styles.explainer}>
        <Text style={styles.explainerTitle}>How reminders work</Text>
        <Text style={styles.explainerText}>
          The app schedules local notifications on this device: one day and one hour before an event, and three days and one
          day before an unpaid fee is due. They fire even without opening the app. Remote push from the server can be added
          later with an Expo push token.
        </Text>
      </Card>
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    status: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
    statusIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    statusTitle: { fontSize: 14, fontWeight: '800', color: colors.text },
    statusText: { fontSize: 11, color: colors.muted, marginTop: 2, lineHeight: 16 },
    actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, marginBottom: spacing.sm },
    icon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
    title: { fontSize: 12.5, fontWeight: '700', color: colors.text },
    meta: { fontSize: 10, color: colors.muted, marginTop: 2 },
    explainer: { padding: spacing.lg, marginTop: spacing.lg, backgroundColor: colors.card },
    explainerTitle: { fontSize: 12.5, fontWeight: '800', color: colors.text, marginBottom: 4 },
    explainerText: { fontSize: 10.5, color: colors.muted, lineHeight: 16 },
  });
