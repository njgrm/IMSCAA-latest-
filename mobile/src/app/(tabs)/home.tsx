import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AttendanceCard, RequirementCard, TransactionCard } from '@/components/cards';
import {
  Avatar,
  Badge,
  BrandMark,
  CachedNotice,
  Card,
  ErrorView,
  LoadingView,
  OfflineBanner,
  SectionTitle,
  StatCard,
  ThemeToggle,
  Wordmark,
} from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { dayParts, formatDateTime, fullName, money, num, relativeFromNow } from '@/lib/format';
import { type Palette, radius, spacing, useTheme, useThemedStyles } from '@/lib/theme';
import type { AttendanceRecord, EventRegistration, Member, Metrics, Requirement, Transaction } from '@/lib/types';
import { useApiQuery } from '@/lib/useApi';

export default function HomeScreen() {
  const { user, isAdmin, role } = useAuth();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);

  const requirements = useApiQuery<Requirement[]>('requirements', '/get_requirement.php', undefined, { enabled: !!user });
  const transactions = useApiQuery<Transaction[]>('transactions', '/get_transaction.php', undefined, { enabled: !!user });
  const attendance = useApiQuery<AttendanceRecord[]>('attendance', '/get_attendance_records.php', undefined, { enabled: !!user });
  const registrations = useApiQuery<EventRegistration[]>('registrations', '/get_event_registrations.php', undefined, { enabled: !!user });
  const metrics = useApiQuery<Metrics>('admin-metrics', '/get_admin_metrics.php', undefined, { enabled: isAdmin });
  const members = useApiQuery<Member[]>('members', '/get_user.php', undefined, { enabled: isAdmin });

  const refreshing = requirements.refreshing || transactions.refreshing || attendance.refreshing || metrics.refreshing;
  const onRefresh = () => {
    requirements.refresh();
    transactions.refresh();
    attendance.refresh();
    registrations.refresh();
    if (isAdmin) {
      metrics.refresh();
      members.refresh();
    }
  };

  const memberNames = useMemo(() => {
    const map = new Map<number, string>();
    (members.data ?? []).forEach((member) => map.set(member.user_id, fullName(member)));
    return map;
  }, [members.data]);

  const requirementTitles = useMemo(() => {
    const map = new Map<number, string>();
    (requirements.data ?? []).forEach((item) => map.set(item.requirement_id, item.title));
    return map;
  }, [requirements.data]);

  const now = Date.now();
  const upcomingEvents = useMemo(() => {
    return (requirements.data ?? [])
      .filter((item) => (item.requirement_type === 'event' || item.requirement_type === 'activity') && new Date(item.end_datetime.replace(' ', 'T')).getTime() >= now)
      .sort((a, b) => new Date(a.start_datetime.replace(' ', 'T')).getTime() - new Date(b.start_datetime.replace(' ', 'T')).getTime());
  }, [requirements.data, now]);

  const registeredIds = useMemo(
    () => new Set((registrations.data ?? []).map((item) => item.requirement_id)),
    [registrations.data]
  );

  const myTransactions = transactions.data ?? [];
  const outstanding = myTransactions.reduce((sum, item) => sum + Math.max(0, num(item.balance ?? num(item.amount_due) - num(item.amount_paid))), 0);
  const totalPaid = myTransactions.reduce((sum, item) => sum + num(item.amount_paid), 0);
  const completedPayments = myTransactions.filter((item) => item.payment_status === 'paid').length;
  const unpaidFees = myTransactions
    .filter((item) => num(item.balance ?? num(item.amount_due) - num(item.amount_paid)) > 0)
    .sort((a, b) => new Date(a.due_date ?? 0).getTime() - new Date(b.due_date ?? 0).getTime());

  const attendanceRate = useMemo(() => {
    const records = attendance.data ?? [];
    if (records.length === 0) return 0;
    const attended = records.filter((item) => item.attendance_status === 'present' || item.attendance_status === 'late').length;
    return Math.round((attended / records.length) * 100);
  }, [attendance.data]);

  const loading = requirements.loading && transactions.loading && attendance.loading;
  const hardError = requirements.error && !requirements.data ? requirements.error : null;

  if (loading) return <LoadingView label="Loading your dashboard…" />;
  if (hardError) return <ErrorView message={hardError} onRetry={requirements.reload} />;

  const cached = requirements.cached || transactions.cached || attendance.cached;
  const cachedAt = requirements.cachedAt || transactions.cachedAt || attendance.cachedAt;
  const nextEvent = upcomingEvents[0];
  const greeting = new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening';
  const nextDate = nextEvent ? dayParts(nextEvent.start_datetime) : null;

  return (
    <SafeAreaView edges={['top']} style={styles.flex}>
      <OfflineBanner />

      <View style={styles.topBar}>
        <View style={styles.brand}>
          <BrandMark size={32} />
          <Wordmark size={18} />
        </View>
        <View style={styles.topActions}>
          <Pressable onPress={() => router.push('/notifications')} style={styles.bell}>
            <Ionicons name="notifications-outline" size={20} color={colors.textSoft} />
          </Pressable>
          <ThemeToggle />
          <Pressable onPress={() => router.push(isAdmin ? '/more' : '/profile')}>
            <Avatar name={fullName(user)} size={38} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.body}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primaryMid} colors={[colors.primaryMid]} progressBackgroundColor={colors.card} />
        }
      >
        <CachedNotice cached={cached} cachedAt={cachedAt} onRetry={onRefresh} />

        <Text style={styles.pageTitle}>{isAdmin ? 'Dashboard' : `${greeting}, ${user?.user_fname ?? 'member'}`}</Text>
        <Text style={styles.pageSubtitle}>
          {user?.club_name || 'IMSCCA'} · {role === 'member' ? 'Member' : role}
        </Text>

        {isAdmin ? (
          <>
            <View style={styles.statsGrid}>
              <View style={styles.statsRow}>
                <StatCard
                  label="Total Members"
                  value={metrics.data?.total_members ?? members.data?.length ?? 0}
                  icon="people"
                  tone="blue"
                  onPress={() => router.push('/members')}
                />
                <StatCard
                  label="Total Transactions"
                  value={metrics.data?.total_transactions ?? myTransactions.length}
                  icon="receipt"
                  tone="green"
                  onPress={() => router.push('/transactions')}
                />
              </View>
              <View style={styles.statsRow}>
                <StatCard
                  label="Pending Transactions"
                  value={metrics.data?.pending_payments ?? unpaidFees.length}
                  icon="alert-circle"
                  tone="red"
                  onPress={() => router.push('/transactions')}
                />
                <StatCard
                  label="Attendance Rate"
                  value={`${metrics.data?.attendance_rate ?? attendanceRate}%`}
                  icon="checkmark-done-circle"
                  tone="purple"
                  onPress={() => router.push('/attendance-records')}
                />
              </View>
            </View>

            <View style={styles.actions}>
              <QuickAction icon="qr-code-outline" label="QR check-in" onPress={() => router.push('/qr')} />
              <QuickAction icon="document-text-outline" label="Add requirement" onPress={() => router.push({ pathname: '/requirement/[id]', params: { id: 'new' } })} />
              <QuickAction icon="people-outline" label="Members" onPress={() => router.push('/members')} />
              <QuickAction icon="stats-chart-outline" label="Reports" onPress={() => router.push('/reports')} />
            </View>

            <SectionTitle title="Recent transactions" action="See all" onAction={() => router.push('/transactions')} />
            {(transactions.data ?? []).slice(0, 4).map((tx) => (
              <TransactionCard
                key={tx.transaction_id}
                transaction={tx}
                memberName={memberNames.get(tx.user_id)}
                feeTitle={requirementTitles.get(tx.requirement_id)}
                onPress={() => router.push({ pathname: '/transaction/[id]', params: { id: String(tx.transaction_id) } })}
              />
            ))}
            {(transactions.data ?? []).length === 0 ? <Text style={styles.emptyText}>No transactions yet.</Text> : null}

            <SectionTitle title="Upcoming events" action="Manage" onAction={() => router.push('/requirements')} />
            {upcomingEvents.slice(0, 3).map((item) => (
              <RequirementCard
                key={item.requirement_id}
                requirement={item}
                onPress={() => router.push({ pathname: '/requirement/[id]', params: { id: String(item.requirement_id) } })}
              />
            ))}
            {upcomingEvents.length === 0 ? <Text style={styles.emptyText}>No upcoming events.</Text> : null}
          </>
        ) : (
          <>
            <View style={styles.statsGrid}>
              <View style={styles.statsRow}>
                <StatCard label="Total Paid" value={money(totalPaid)} icon="wallet" tone="green" onPress={() => router.push('/fees')} />
                <StatCard label="Pending" value={money(outstanding)} icon="alert-circle" tone="amber" onPress={() => router.push('/fees')} />
              </View>
              <View style={styles.statsRow}>
                <StatCard label="Completed" value={completedPayments} icon="checkmark-circle" tone="teal" onPress={() => router.push('/fees')} />
                <StatCard
                  label="Upcoming Events"
                  value={upcomingEvents.length}
                  icon="calendar"
                  tone="orange"
                  onPress={() => router.push('/events')}
                />
              </View>
            </View>

            <View style={styles.actions}>
              <QuickAction icon="qr-code-outline" label="My QR" onPress={() => router.push('/my-qr')} />
              <QuickAction icon="calendar-outline" label="Events" onPress={() => router.push('/events')} />
              <QuickAction icon="wallet-outline" label="Fees" onPress={() => router.push('/fees')} />
              <QuickAction icon="checkmark-done-outline" label="Attendance" onPress={() => router.push('/attendance')} />
            </View>

            <SectionTitle title="Next event" action="See all" onAction={() => router.push('/events')} />
            {nextEvent ? (
              <Card onPress={() => router.push({ pathname: '/event/[id]', params: { id: String(nextEvent.requirement_id) } })} style={styles.nextEvent}>
                <View style={styles.nextRow}>
                  <View style={styles.nextDate}>
                    <Text style={styles.nextDay}>{nextDate?.day}</Text>
                    <Text style={styles.nextMonth}>{nextDate?.month}</Text>
                  </View>
                  <View style={styles.flex}>
                    <View style={styles.nextTitleRow}>
                      <Text style={styles.nextTitle} numberOfLines={2}>{nextEvent.title}</Text>
                      {registeredIds.has(nextEvent.requirement_id) ? <Badge label="registered" size="sm" /> : null}
                    </View>
                    <Text style={styles.nextMeta} numberOfLines={2}>
                      {formatDateTime(nextEvent.start_datetime)}
                    </Text>
                    <Text style={styles.nextMeta} numberOfLines={2}>
                      {nextEvent.location || 'Venue to be announced'}
                    </Text>
                    <Text style={styles.nextRel}>{relativeFromNow(nextEvent.start_datetime)}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.muted} />
                </View>
              </Card>
            ) : (
              <Card><Text style={styles.emptyText}>No upcoming events. Check back soon.</Text></Card>
            )}

            <SectionTitle title="Fees to settle" action="See all" onAction={() => router.push('/fees')} />
            {unpaidFees.slice(0, 3).map((tx) => (
              <TransactionCard
                key={tx.transaction_id}
                transaction={tx}
                feeTitle={requirementTitles.get(tx.requirement_id)}
                onPress={() => router.push({ pathname: '/fee/[id]', params: { id: String(tx.requirement_id) } })}
              />
            ))}
            {unpaidFees.length === 0 ? <Text style={styles.emptyText}>Nothing due right now.</Text> : null}

            <SectionTitle title="Recent attendance" action="History" onAction={() => router.push('/attendance')} />
            {(attendance.data ?? []).slice(0, 3).map((record) => (
              <AttendanceCard key={record.attendance_id} record={record} />
            ))}
            {(attendance.data ?? []).length === 0 ? <Text style={styles.emptyText}>No attendance records yet.</Text> : null}
          </>
        )}

        <Text style={styles.footer}>Last synced {formatDateTime(new Date().toISOString())}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function QuickAction({ icon, label, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void }) {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.action, pressed && { opacity: 0.75 }]}>
      <View style={styles.actionIcon}>
        <Ionicons name={icon} size={20} color={colors.primaryMid} />
      </View>
      <Text style={styles.actionLabel} numberOfLines={2}>{label}</Text>
    </Pressable>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    flex: { flex: 1, backgroundColor: colors.bg },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.sm,
      paddingBottom: spacing.xs,
    },
    brand: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    topActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    bell: {
      width: 40,
      height: 40,
      borderRadius: radius.md,
      backgroundColor: colors.card,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: colors.border,
    },
    body: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xxxl },
    pageTitle: { fontSize: 26, fontWeight: '800', color: colors.text, letterSpacing: -0.6 },
    pageSubtitle: { fontSize: 12.5, color: colors.muted, marginTop: 2, marginBottom: spacing.lg },
    statsGrid: { gap: spacing.sm },
    statsRow: { flexDirection: 'row', gap: spacing.sm },
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.lg },
    action: {
      width: '48.5%',
      minHeight: 64,
      backgroundColor: colors.card,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    actionIcon: {
      width: 36,
      height: 36,
      borderRadius: 12,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    actionLabel: { flex: 1, fontSize: 11.5, lineHeight: 15, fontWeight: '700', color: colors.text },
    nextEvent: { padding: spacing.md },
    nextRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    nextDate: {
      width: 54,
      height: 64,
      borderRadius: radius.md,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    nextDay: { fontSize: 21, fontWeight: '900', color: colors.primaryMid, letterSpacing: -0.5 },
    nextMonth: { fontSize: 9, fontWeight: '800', color: colors.primaryMid, letterSpacing: 0.6 },
    nextTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    nextTitle: { flex: 1, fontSize: 14.5, fontWeight: '800', color: colors.text, lineHeight: 19 },
    nextMeta: { fontSize: 11, lineHeight: 15.5, color: colors.muted, marginTop: 3 },
    nextRel: { fontSize: 10.5, color: colors.primaryMid, fontWeight: '800', marginTop: 5 },
    emptyText: { fontSize: 12.5, color: colors.muted, paddingVertical: spacing.sm },
    footer: { textAlign: 'center', fontSize: 10, color: colors.muted, marginTop: spacing.xl },
  });
