import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AttendanceCard, RequirementCard, TransactionCard } from '@/components/cards';
import {
  AppHeader,
  Avatar,
  Badge,
  Button,
  CachedNotice,
  Card,
  ErrorView,
  LoadingView,
  OfflineBanner,
  SectionTitle,
  StatCard,
} from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { dayParts, formatDateTime, fullName, money, num, relativeFromNow } from '@/lib/format';
import { colors, radius, spacing } from '@/lib/theme';
import type { AttendanceRecord, EventRegistration, Member, Metrics, Requirement, Transaction } from '@/lib/types';
import { useApiQuery } from '@/lib/useApi';

export default function HomeScreen() {
  const { user, isAdmin, role } = useAuth();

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
      <AppHeader
        large
        title={isAdmin ? 'Dashboard' : `${greeting}, ${user?.user_fname ?? 'member'}`}
        subtitle={`${user?.club_name || 'IMSCCA'} · ${role === 'member' ? 'Member' : role}`}
        right={
          <>
            <Pressable onPress={() => router.push('/notifications')} style={styles.bell}>
              <Ionicons name="notifications-outline" size={21} color={colors.textSoft} />
            </Pressable>
            <Pressable onPress={() => router.push(isAdmin ? '/more' : '/profile')}>
              <Avatar name={fullName(user)} size={40} />
            </Pressable>
          </>
        }
      />

      <ScrollView
        contentContainerStyle={styles.body}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />
        }
      >
        <CachedNotice cached={cached} cachedAt={cachedAt} onRetry={onRefresh} />

        {isAdmin ? (
          <>
            <LinearGradient colors={[colors.primaryDeep, colors.primary]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
              <View style={styles.heroTop}>
                <View>
                  <Text style={styles.heroLabel}>ATTENDANCE RATE</Text>
                  <Text style={styles.heroValue}>{metrics.data?.attendance_rate ?? attendanceRate}%</Text>
                </View>
                <View style={styles.heroBadge}>
                  <Ionicons name="pulse" size={16} color={colors.primaryMid} />
                  <Text style={styles.heroBadgeText}>{metrics.data?.total_members ?? members.data?.length ?? 0} members</Text>
                </View>
              </View>
              <Text style={styles.heroSub}>
                {metrics.data?.pending_payments ?? unpaidFees.length} unpaid obligations · {metrics.data?.total_transactions ?? myTransactions.length} transactions
              </Text>
              <View style={styles.heroActions}>
                <Button title="Scan QR" icon="qr-code-outline" variant="secondary" compact onPress={() => router.push('/qr')} style={styles.heroButton} />
                <Button title="Approvals" icon="checkmark-done-outline" variant="ghost" compact onPress={() => router.push('/approvals')} style={styles.heroButton} />
              </View>
            </LinearGradient>

            <View style={styles.statsRow}>
              <StatCard label="Members" value={metrics.data?.total_members ?? members.data?.length ?? 0} icon="people" />
              <StatCard label="Unpaid" value={metrics.data?.pending_payments ?? unpaidFees.length} icon="alert-circle" tone="accent" />
            </View>
            <View style={styles.statsRow}>
              <StatCard label="Transactions" value={metrics.data?.total_transactions ?? myTransactions.length} icon="receipt" tone="info" />
              <StatCard label="Attendance" value={`${metrics.data?.attendance_rate ?? attendanceRate}%`} icon="checkmark-done-circle" />
            </View>

            <SectionTitle title="Quick actions" />
            <View style={styles.actions}>
              <QuickAction icon="qr-code-outline" label="QR check-in" onPress={() => router.push('/qr')} />
              <QuickAction icon="document-text-outline" label="Add requirement" onPress={() => router.push({ pathname: '/requirement/[id]', params: { id: 'new' } })} />
              <QuickAction icon="people-outline" label="Members" onPress={() => router.push('/members')} />
              <QuickAction icon="stats-chart-outline" label="Reports" onPress={() => router.push('/reports')} />
            </View>

            <SectionTitle
              title="Recent transactions"
              action="See all"
              onAction={() => router.push('/transactions')}
            />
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
            <LinearGradient colors={[colors.primaryDeep, colors.primary]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
              <View style={styles.heroTop}>
                <View>
                  <Text style={styles.heroLabel}>OUTSTANDING BALANCE</Text>
                  <Text style={styles.heroValue}>{money(outstanding)}</Text>
                </View>
                <View style={styles.heroBadge}>
                  <Ionicons name="shield-checkmark" size={16} color={colors.primaryMid} />
                  <Text style={styles.heroBadgeText}>{attendanceRate}% attendance</Text>
                </View>
              </View>
              <Text style={styles.heroSub}>
                {unpaidFees.length > 0 ? `${unpaidFees.length} fee${unpaidFees.length === 1 ? '' : 's'} still open` : 'All fees are settled — nice work!'}
              </Text>
              <View style={styles.heroActions}>
                <Button title="View fees" icon="wallet-outline" variant="secondary" compact onPress={() => router.push('/fees')} style={styles.heroButton} />
                <Button title="My QR" icon="qr-code-outline" variant="ghost" compact onPress={() => router.push('/my-qr')} style={styles.heroButton} />
              </View>
            </LinearGradient>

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
                    <Text style={styles.nextMeta} numberOfLines={1}>
                      {formatDateTime(nextEvent.start_datetime)}
                    </Text>
                    <Text style={styles.nextMeta} numberOfLines={1}>
                      {nextEvent.location || 'Venue to be announced'}
                    </Text>
                    <Text style={styles.nextRel}>{relativeFromNow(nextEvent.start_datetime)}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.border} />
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
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.action, pressed && { opacity: 0.75 }]}>
      <View style={styles.actionIcon}>
        <Ionicons name={icon} size={21} color={colors.primaryDark} />
      </View>
      <Text style={styles.actionLabel} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: spacing.xl, paddingTop: spacing.xs, paddingBottom: spacing.xxxl },
  bell: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  hero: {
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  heroLabel: { fontSize: 10, fontWeight: '800', color: '#9FD5B5', letterSpacing: 1 },
  heroValue: { fontSize: 30, fontWeight: '900', color: colors.white, letterSpacing: -1, marginTop: 4 },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  heroBadgeText: { color: colors.white, fontSize: 10.5, fontWeight: '700' },
  heroSub: { color: '#C9EAD7', fontSize: 11.5, marginTop: 5, fontWeight: '500' },
  heroActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  heroButton: { flex: 1 },
  statsRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  action: {
    width: '48.5%',
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#EBF1ED',
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  actionIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: { flex: 1, fontSize: 12, fontWeight: '700', color: colors.text },
  nextEvent: { padding: spacing.md },
  nextRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  nextDate: {
    width: 54,
    height: 60,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextDay: { fontSize: 21, fontWeight: '900', color: colors.primaryDark, letterSpacing: -0.5 },
  nextMonth: { fontSize: 9, fontWeight: '800', color: colors.primary, letterSpacing: 0.6 },
  nextTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  nextTitle: { flex: 1, fontSize: 14.5, fontWeight: '800', color: colors.text },
  nextMeta: { fontSize: 11, color: colors.muted, marginTop: 2 },
  nextRel: { fontSize: 10.5, color: colors.primary, fontWeight: '800', marginTop: 4 },
  emptyText: { fontSize: 12.5, color: colors.muted, paddingVertical: spacing.sm },
  footer: { textAlign: 'center', fontSize: 10, color: colors.muted, marginTop: spacing.xl },
});
