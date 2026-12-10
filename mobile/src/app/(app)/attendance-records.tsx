import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AttendanceCard } from '@/components/cards';
import {
  AppHeader,
  EmptyState,
  ErrorView,
  LoadingView,
  Screen,
  SearchBar,
  Segmented,
  StatCard,
} from '@/components/ui';
import { type Palette, spacing, useThemedStyles } from '@/lib/theme';
import type { AttendanceRecord } from '@/lib/types';
import { useApiQuery } from '@/lib/useApi';

type Filter = 'all' | 'present' | 'late' | 'absent' | 'excused';

export default function AttendanceRecordsScreen() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const styles = useThemedStyles(makeStyles);
  const attendance = useApiQuery<AttendanceRecord[]>('attendance', '/get_attendance_records.php');

  const records = attendance.data ?? [];
  const summary = useMemo(() => {
    const count = (status: string) => records.filter((item) => item.attendance_status === status).length;
    return { present: count('present'), late: count('late'), absent: count('absent'), excused: count('excused') };
  }, [records]);

  const visible = records.filter((record) => {
    if (filter !== 'all' && record.attendance_status !== filter) return false;
    const needle = search.trim().toLowerCase();
    if (!needle) return true;
    return (
      `${record.user_fname} ${record.user_lname}`.toLowerCase().includes(needle) ||
      record.school_id.toLowerCase().includes(needle) ||
      record.event_title.toLowerCase().includes(needle)
    );
  });

  if (attendance.loading && !attendance.data) return <LoadingView label="Loading attendance…" />;
  if (attendance.error && !attendance.data) return <ErrorView message={attendance.error} onRetry={attendance.reload} />;

  return (
    <Screen refreshing={attendance.refreshing} onRefresh={attendance.refresh}>
      <AppHeader title="Attendance records" subtitle={`${records.length} record${records.length === 1 ? '' : 's'} across all events`} back onBack={() => router.back()} />

      <View style={styles.statsGrid}>
        <View style={styles.statsRow}>
          <StatCard label="Present" value={summary.present} icon="checkmark-circle" labelLines={1} />
          <StatCard label="Late" value={summary.late} icon="time" tone="accent" labelLines={1} />
        </View>
        <View style={styles.statsRow}>
          <StatCard label="Absent" value={summary.absent} icon="close-circle" tone="danger" labelLines={1} />
          <StatCard label="Excused" value={summary.excused} icon="shield-checkmark" tone="purple" labelLines={1} />
        </View>
      </View>

      <SearchBar value={search} onChangeText={setSearch} placeholder="Search member, school ID, or event" />
      <Segmented
        value={filter}
        onChange={setFilter}
        options={[
          { label: 'All', value: 'all' },
          { label: 'Present', value: 'present' },
          { label: 'Late', value: 'late' },
          { label: 'Absent', value: 'absent' },
          { label: 'Excused', value: 'excused' },
        ]}
      />

      {visible.map((record) => (
        <AttendanceCard
          key={record.attendance_id}
          record={record}
          showMember
          onPress={() => router.push({ pathname: '/attendance/[id]', params: { id: String(record.attendance_id) } })}
        />
      ))}

      {visible.length === 0 ? (
        <EmptyState icon="clipboard-outline" title="No records match" message="Attendance appears here after officers scan member QR codes." />
      ) : null}

      <Text style={styles.hint}>
        Advisers can correct a status or add notes. Every correction is retained in the attendance history.
      </Text>
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    statsGrid: { gap: spacing.sm, marginBottom: spacing.md },
    statsRow: { flexDirection: 'row', gap: spacing.sm },
    hint: { fontSize: 10.5, color: colors.muted, lineHeight: 16, marginTop: spacing.lg },
  });
