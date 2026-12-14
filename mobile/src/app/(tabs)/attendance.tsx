import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AttendanceCard } from '@/components/cards';
import {
  AppHeader,
  Button,
  CachedNotice,
  Card,
  EmptyState,
  ErrorView,
  LoadingView,
  Screen,
  Segmented,
  StatCard,
} from '@/components/ui';
import { formatDate } from '@/lib/format';
import { type Palette, spacing, useTheme, useThemedStyles } from '@/lib/theme';
import type { AttendanceRecord } from '@/lib/types';
import { useApiQuery } from '@/lib/useApi';

type Filter = 'all' | 'present' | 'absent' | 'excused';

export default function AttendanceScreen() {
  const [filter, setFilter] = useState<Filter>('all');
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const attendance = useApiQuery<AttendanceRecord[]>('attendance', '/get_attendance_records.php');

  const records = attendance.data ?? [];
  const summary = useMemo(() => {
    const count = (statuses: string[]) => records.filter((item) => statuses.includes(item.attendance_status)).length;
    const present = count(['present']);
    const late = count(['late']);
    const absent = count(['absent']);
    const excused = count(['excused']);
    const rate = records.length > 0 ? Math.round(((present + late) / records.length) * 100) : 0;
    return { present, late, absent, excused, rate };
  }, [records]);

  const visible = records.filter((record) => {
    if (filter === 'present') return record.attendance_status === 'present' || record.attendance_status === 'late';
    if (filter === 'absent') return record.attendance_status === 'absent';
    if (filter === 'excused') return record.attendance_status === 'excused';
    return true;
  });

  if (attendance.loading && !attendance.data) return <LoadingView label="Loading attendance…" />;
  if (attendance.error && !attendance.data) return <ErrorView message={attendance.error} onRetry={attendance.reload} />;

  return (
    <Screen refreshing={attendance.refreshing} onRefresh={attendance.refresh}>
      <AppHeader large title="Attendance" subtitle="Your check-in record" />
      <CachedNotice cached={attendance.cached} cachedAt={attendance.cachedAt} onRetry={attendance.refresh} />

      <Card style={styles.summary}>
        <View style={styles.summaryTop}>
          <View>
            <Text style={styles.rate}>{summary.rate}%</Text>
            <Text style={styles.rateLabel}>Attendance rate</Text>
          </View>
          <View style={styles.qrBox}>
            <Ionicons name="qr-code" size={24} color={colors.primary} />
          </View>
        </View>
        <View style={styles.statsGrid}>
          <View style={styles.statsRow}>
            <StatCard label="Present" value={summary.present} icon="checkmark-circle" labelLines={1} onPress={() => setFilter('present')} />
            <StatCard label="Late" value={summary.late} icon="time" tone="accent" labelLines={1} onPress={() => setFilter('present')} />
          </View>
          <View style={styles.statsRow}>
            <StatCard label="Absent" value={summary.absent} icon="close-circle" tone="danger" labelLines={1} onPress={() => setFilter('absent')} />
            <StatCard label="Excused" value={summary.excused} icon="shield-checkmark" tone="purple" labelLines={1} onPress={() => setFilter('excused')} />
          </View>
        </View>
        <Button title="Show my QR code" icon="qr-code-outline" variant="secondary" onPress={() => router.push('/my-qr')} style={{ marginTop: spacing.md }} />
      </Card>

      <Segmented
        value={filter}
        onChange={setFilter}
        options={[
          { label: 'All', value: 'all' },
          { label: 'Attended', value: 'present' },
          { label: 'Absent', value: 'absent' },
          { label: 'Excused', value: 'excused' },
        ]}
      />

      {visible.map((record) => (
        <AttendanceCard key={record.attendance_id} record={record} />
      ))}

      {visible.length === 0 ? (
        <EmptyState icon="checkmark-done-outline" title="No records in this view" message="Attendance is recorded when an officer scans your QR code at an event." />
      ) : null}

      <View style={styles.note}>
        <Ionicons name="information-circle-outline" size={15} color={colors.muted} />
        <Text style={styles.noteText}>
          Excused records need adviser approval. If something looks wrong, contact an officer.
        </Text>
      </View>
      {attendance.data?.[0] ? <Text style={styles.updated}>Latest record {formatDate(attendance.data[0].scan_datetime)}</Text> : null}
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    summary: { padding: spacing.lg, marginBottom: spacing.md },
    summaryTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    rate: { fontSize: 34, fontWeight: '900', color: colors.primaryMid, letterSpacing: -1.2 },
    rateLabel: { fontSize: 11, fontWeight: '700', color: colors.muted, marginTop: -2 },
    qrBox: { width: 52, height: 52, borderRadius: 16, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
    statsGrid: { gap: spacing.sm, marginTop: spacing.md },
    statsRow: { flexDirection: 'row', gap: spacing.sm },
    note: { flexDirection: 'row', gap: 6, alignItems: 'flex-start', marginTop: spacing.lg },
    noteText: { flex: 1, fontSize: 11, color: colors.muted, lineHeight: 16 },
    updated: { fontSize: 10, color: colors.muted, textAlign: 'center', marginTop: spacing.md },
  });
