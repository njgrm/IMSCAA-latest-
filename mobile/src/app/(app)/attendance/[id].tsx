import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Avatar,
  Badge,
  Button,
  Card,
  ErrorView,
  Input,
  KeyValue,
  LoadingView,
  Screen,
  SectionTitle,
} from '@/components/ui';
import { apiDelete, apiPost } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDateTime, titleCase } from '@/lib/format';
import { type Palette, radius, spacing, useTheme, useThemedStyles } from '@/lib/theme';
import { useToast } from '@/lib/toast';
import type { AttendanceRecord } from '@/lib/types';
import { useApiQuery } from '@/lib/useApi';

const STATUSES = ['present', 'late', 'excused', 'absent'];

export default function AttendanceDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = Number(params.id);
  const { role } = useAuth();
  const toast = useToast();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const attendance = useApiQuery<AttendanceRecord[]>('attendance', '/get_attendance_records.php');
  const record = useMemo(() => (attendance.data ?? []).find((item) => item.attendance_id === id), [attendance.data, id]);

  const [status, setStatus] = useState('present');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!record) return;
    setStatus(record.attendance_status);
    setNotes(record.notes || '');
  }, [record]);

  const canEdit = role === 'adviser';

  const save = async () => {
    if (!record) return;
    setBusy(true);
    try {
      await apiPost('/update_attendance_record.php', { attendance_id: record.attendance_id, attendance_status: status, notes: notes.trim() });
      toast.success('Attendance updated.');
      attendance.reload();
      router.back();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update attendance.');
    } finally {
      setBusy(false);
    }
  };

  const remove = () => {
    if (!record) return;
    Alert.alert('Delete attendance', 'Remove this attendance record? This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await apiDelete('/delete_attendance_record.php', { attendance_id: record.attendance_id });
            toast.success('Attendance record deleted.');
            router.back();
          } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Could not delete the record.');
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  if (attendance.loading && !attendance.data) return <LoadingView label="Loading record…" />;
  if (attendance.error && !attendance.data) return <ErrorView message={attendance.error} onRetry={attendance.reload} />;
  if (!record) {
    return (
      <Screen>
        <AppHeader title="Attendance" back onBack={() => router.back()} />
        <Text style={styles.muted}>Record not found.</Text>
      </Screen>
    );
  }

  return (
    <Screen>
      <AppHeader title="Attendance record" subtitle={record.event_title} back onBack={() => router.back()} right={<Badge label={record.attendance_status} />} />

      <Card style={styles.member}>
        <Avatar name={`${record.user_fname} ${record.user_lname}`} size={50} />
        <View style={styles.flex}>
          <Text style={styles.name}>{record.user_fname} {record.user_lname}</Text>
          <Text style={styles.meta}>{record.school_id} · {record.course || '—'} {record.year ? `· ${record.year}` : ''}</Text>
        </View>
        <Badge label={record.attendance_status} />
      </Card>

      <Card style={styles.section}>
        <KeyValue label="Event" value={record.event_title} icon="calendar-outline" />
        <KeyValue label="Scanned" value={formatDateTime(record.scan_datetime)} icon="time-outline" />
        <KeyValue label="Time slot" value={record.slot_name || 'No slot'} icon="layers-outline" />
        <KeyValue label="Verified by" value={[record.verifier_fname, record.verifier_lname].filter(Boolean).join(' ') || 'System'} icon="shield-checkmark-outline" />
        <KeyValue label="Notes" value={record.notes || '—'} icon="document-text-outline" />
      </Card>

      {canEdit ? (
        <>
          <SectionTitle title="Correct this record" />
          <Card style={styles.section}>
            <View style={styles.chips}>
              {STATUSES.map((option) => (
                <Pressable key={option} onPress={() => setStatus(option)} style={[styles.chip, status === option && styles.chipActive]}>
                  <Text style={[styles.chipText, status === option && styles.chipTextActive]}>{titleCase(option)}</Text>
                </Pressable>
              ))}
            </View>
            <Input label="NOTES" value={notes} onChangeText={setNotes} multiline placeholder="Reason for the correction" />
            <Button title={busy ? 'Saving…' : 'Save correction'} icon="checkmark-outline" onPress={save} loading={busy} />
            <Button title="Delete record" icon="trash-outline" variant="danger" onPress={remove} style={{ marginTop: spacing.sm }} />
          </Card>
        </>
      ) : (
        <Text style={styles.readOnly}>Only an adviser can correct or delete attendance records.</Text>
      )}
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    member: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
    name: { fontSize: 16, fontWeight: '900', color: colors.text },
    meta: { fontSize: 11, color: colors.muted, marginTop: 2 },
    section: { marginTop: spacing.md, padding: spacing.lg },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
    chip: { paddingHorizontal: spacing.md, height: 38, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.input, justifyContent: 'center' },
    chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    chipText: { fontSize: 11.5, fontWeight: '700', color: colors.textSoft },
    chipTextActive: { color: '#FFFFFF' },
    muted: { fontSize: 12, color: colors.muted },
    readOnly: { fontSize: 11, color: colors.muted, textAlign: 'center', marginTop: spacing.lg },
  });
