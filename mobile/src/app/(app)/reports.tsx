import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Badge,
  Card,
  Divider,
  ErrorView,
  LoadingView,
  ProgressBar,
  Screen,
  SectionTitle,
  StatCard,
} from '@/components/ui';
import { formatDate, fullName, money, num } from '@/lib/format';
import { type Palette, radius, spacing, useTheme, useThemedStyles } from '@/lib/theme';
import type { AttendanceRecord, Member, Metrics, Requirement, Transaction } from '@/lib/types';
import { useApiQuery } from '@/lib/useApi';

export default function ReportsScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const metrics = useApiQuery<Metrics>('admin-metrics', '/get_admin_metrics.php');
  const transactions = useApiQuery<Transaction[]>('transactions', '/get_transaction.php');
  const attendance = useApiQuery<AttendanceRecord[]>('attendance', '/get_attendance_records.php');
  const members = useApiQuery<Member[]>('members', '/get_user.php');
  const requirements = useApiQuery<Requirement[]>('requirements', '/get_requirement.php');

  const tx = transactions.data ?? [];
  const memberNames = useMemo(() => {
    const map = new Map<number, string>();
    (members.data ?? []).forEach((member) => map.set(member.user_id, fullName(member)));
    return map;
  }, [members.data]);
  const feeTitles = useMemo(() => {
    const map = new Map<number, string>();
    (requirements.data ?? []).forEach((item) => map.set(item.requirement_id, item.title));
    return map;
  }, [requirements.data]);

  const totals = useMemo(() => {
    let billed = 0;
    let collected = 0;
    let unpaid = 0;
    let partial = 0;
    let paid = 0;
    tx.forEach((item) => {
      billed += num(item.amount_due);
      collected += num(item.amount_paid);
      if (item.payment_status === 'unpaid') unpaid += 1;
      else if (item.payment_status === 'partial') partial += 1;
      else if (item.payment_status === 'paid') paid += 1;
    });
    return { billed, collected, outstanding: Math.max(0, billed - collected), unpaid, partial, paid };
  }, [tx]);

  const attendanceStats = useMemo(() => {
    const records = attendance.data ?? [];
    const count = (status: string) => records.filter((item) => item.attendance_status === status).length;
    const total = records.length;
    return {
      total,
      present: count('present'),
      late: count('late'),
      absent: count('absent'),
      excused: count('excused'),
      rate: total > 0 ? Math.round(((count('present') + count('late')) / total) * 100) : 0,
    };
  }, [attendance.data]);

  const topOutstanding = useMemo(
    () => tx
      .filter((item) => num(item.balance ?? num(item.amount_due) - num(item.amount_paid)) > 0)
      .sort((a, b) => num(b.balance) - num(a.balance))
      .slice(0, 5),
    [tx]
  );

  const loading = metrics.loading && transactions.loading && !metrics.data && !transactions.data;
  if (loading) return <LoadingView label="Building reports…" />;
  if (metrics.error && !metrics.data) return <ErrorView message={metrics.error} onRetry={metrics.reload} />;

  const collectionRate = totals.billed > 0 ? Math.round((totals.collected / totals.billed) * 100) : 0;

  return (
    <Screen
      refreshing={metrics.refreshing || transactions.refreshing || attendance.refreshing}
      onRefresh={() => { metrics.refresh(); transactions.refresh(); attendance.refresh(); members.refresh(); requirements.refresh(); }}
    >
      <AppHeader title="Reports" subtitle="Operational summary for the club" back onBack={() => router.back()} />

      <View style={styles.stats}>
        <StatCard
          label="Members"
          value={metrics.data?.total_members ?? members.data?.length ?? 0}
          icon="people"
          tone="blue"
          onPress={() => router.push('/members')}
        />
        <StatCard label="Transactions" value={tx.length} icon="receipt" tone="green" onPress={() => router.push('/transactions')} />
      </View>
      <View style={styles.stats}>
        <StatCard
          label="Unpaid"
          value={totals.unpaid + totals.partial}
          icon="alert-circle"
          tone="red"
          onPress={() => router.push('/transactions')}
        />
        <StatCard
          label="Attendance"
          value={`${attendanceStats.rate}%`}
          icon="checkmark-done-circle"
          tone="purple"
          onPress={() => router.push('/attendance-records')}
        />
      </View>

      <SectionTitle title="Collections" />
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.label}>Collected</Text>
          <Text style={styles.valueGreen}>{money(totals.collected)}</Text>
        </View>
        <View style={styles.rowBetween}>
          <Text style={styles.label}>Billed</Text>
          <Text style={styles.value}>{money(totals.billed)}</Text>
        </View>
        <View style={styles.rowBetween}>
          <Text style={styles.label}>Outstanding</Text>
          <Text style={styles.valueAccent}>{money(totals.outstanding)}</Text>
        </View>
        <Divider />
        <Text style={styles.smallLabel}>COLLECTION RATE</Text>
        <View style={styles.rateRow}>
          <ProgressBar value={collectionRate / 100} />
          <Text style={styles.rateText}>{collectionRate}%</Text>
        </View>
      </Card>

      <SectionTitle title="Payment status" />
      <Card style={styles.card}>
        <Breakdown label="Paid" count={totals.paid} total={tx.length} color={colors.primary} />
        <Breakdown label="Partial" count={totals.partial} total={tx.length} color={colors.warning} />
        <Breakdown label="Unpaid" count={totals.unpaid} total={tx.length} color={colors.danger} />
      </Card>

      <SectionTitle title="Attendance" />
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.label}>Recorded scans</Text>
          <Text style={styles.value}>{attendanceStats.total}</Text>
        </View>
        <Divider />
        <Breakdown label="Present" count={attendanceStats.present} total={attendanceStats.total} color={colors.primary} />
        <Breakdown label="Late" count={attendanceStats.late} total={attendanceStats.total} color={colors.warning} />
        <Breakdown label="Excused" count={attendanceStats.excused} total={attendanceStats.total} color={colors.info} />
        <Breakdown label="Absent" count={attendanceStats.absent} total={attendanceStats.total} color={colors.danger} />
      </Card>

      <SectionTitle title="Largest outstanding balances" action="All transactions" onAction={() => router.push('/transactions')} />
      {topOutstanding.map((item) => (
        <Card key={item.transaction_id} style={styles.txRow} onPress={() => router.push({ pathname: '/transaction/[id]', params: { id: String(item.transaction_id) } })}>
          <View style={styles.flex}>
            <Text style={styles.txName}>{memberNames.get(item.user_id) || `User #${item.user_id}`}</Text>
            <Text style={styles.txMeta}>{feeTitles.get(item.requirement_id) || item.description} · due {formatDate(item.due_date)}</Text>
          </View>
          <Text style={styles.txAmount}>{money(item.balance)}</Text>
          <Badge label={item.payment_status} size="sm" />
        </Card>
      ))}
      {topOutstanding.length === 0 ? <Text style={styles.muted}>No outstanding balances. Everything is settled.</Text> : null}

      <Card style={styles.footerCard}>
        <Ionicons name="download-outline" size={17} color={colors.muted} />
        <Text style={styles.footerText}>
          This report summarizes live backend data. Use the web system for printable exports and official statements.
        </Text>
      </Card>
    </Screen>
  );
}

function Breakdown({ label, count, total, color }: { label: string; count: number; total: number; color: string }) {
  const styles = useThemedStyles(makeStyles);
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <View style={styles.breakdown}>
      <View style={styles.rowBetween}>
        <Text style={styles.breakLabel}>{label}</Text>
        <Text style={styles.breakValue}>{count} · {pct}%</Text>
      </View>
      <ProgressBar value={pct / 100} color={color} />
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    stats: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
    card: { padding: spacing.lg, gap: spacing.sm },
    rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md },
    label: { fontSize: 12, color: colors.muted, fontWeight: '600' },
    value: { fontSize: 13, color: colors.text, fontWeight: '800' },
    valueGreen: { fontSize: 16, color: colors.primaryMid, fontWeight: '900' },
    valueAccent: { fontSize: 16, color: colors.accent, fontWeight: '900' },
    smallLabel: { fontSize: 9.5, color: colors.muted, fontWeight: '800', letterSpacing: 0.8 },
    rateRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    rateText: { fontSize: 12, fontWeight: '800', color: colors.primaryMid },
    breakdown: { marginTop: 2 },
    breakLabel: { fontSize: 11, color: colors.textSoft, fontWeight: '700' },
    breakValue: { fontSize: 10.5, color: colors.muted, fontWeight: '600' },
    txRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, marginBottom: spacing.sm },
    txName: { fontSize: 12, fontWeight: '700', color: colors.text },
    txMeta: { fontSize: 10, color: colors.muted, marginTop: 1 },
    txAmount: { fontSize: 12.5, fontWeight: '800', color: colors.accent },
    muted: { fontSize: 11.5, color: colors.muted },
    footerCard: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', padding: spacing.md, marginTop: spacing.lg },
    footerText: { flex: 1, fontSize: 10, color: colors.muted, lineHeight: 15 },
  });
