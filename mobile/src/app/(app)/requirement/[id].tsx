import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Badge,
  Button,
  Card,
  ErrorView,
  Input,
  LoadingView,
  Screen,
  SectionTitle,
} from '@/components/ui';
import { apiDelete, apiPost } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDate, money, titleCase } from '@/lib/format';
import { type Palette, radius, spacing, useTheme, useThemedStyles } from '@/lib/theme';
import { useToast } from '@/lib/toast';
import type { EventRegistration, Requirement, RequirementType } from '@/lib/types';
import { useApiQuery } from '@/lib/useApi';

const TYPES: RequirementType[] = ['event', 'activity', 'fee'];
const STATUSES = ['scheduled', 'ongoing', 'completed', 'canceled'];

function toInput(value?: string | null): string {
  if (!value) return '';
  return value.slice(0, 16).replace('T', ' ');
}

function fromInput(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  return trimmed.length === 16 ? `${trimmed}:00` : trimmed;
}

export default function RequirementEditScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const isNew = params.id === 'new';
  const id = isNew ? 0 : Number(params.id);
  const { role } = useAuth();
  const toast = useToast();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);

  const requirements = useApiQuery<Requirement[]>('requirements', '/get_requirement.php');
  const existing = useMemo(() => (requirements.data ?? []).find((item) => item.requirement_id === id), [requirements.data, id]);
  const registrations = useApiQuery<EventRegistration[]>(
    `requirement-registrations-${id}`,
    '/get_event_registrations.php',
    { requirement_id: id },
    { enabled: !isNew && !!existing && (existing.requirement_type === 'event' || existing.requirement_type === 'activity') }
  );

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [location, setLocation] = useState('');
  const [type, setType] = useState<RequirementType>('event');
  const [status, setStatus] = useState('scheduled');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!existing) return;
    setTitle(existing.title);
    setDescription(existing.description);
    setStart(toInput(existing.start_datetime));
    setEnd(toInput(existing.end_datetime));
    setLocation(existing.location);
    setType(existing.requirement_type);
    setStatus(existing.status);
    setAmount(existing.amount_due ? String(existing.amount_due) : '');
  }, [existing]);

  const save = async () => {
    if (!title.trim() || !description.trim() || !start.trim() || !end.trim()) {
      toast.error('Title, description, start, and end are required.');
      return;
    }
    const startIso = fromInput(start);
    const endIso = fromInput(end);
    if (Number.isNaN(new Date(startIso.replace(' ', 'T')).getTime()) || Number.isNaN(new Date(endIso.replace(' ', 'T')).getTime())) {
      toast.error('Use the format YYYY-MM-DD HH:mm for dates.');
      return;
    }
    if (new Date(endIso.replace(' ', 'T')) < new Date(startIso.replace(' ', 'T'))) {
      toast.error('The end date cannot be before the start date.');
      return;
    }
    if (type === 'fee' && Number(amount) <= 0) {
      toast.error('Enter a positive amount due for a fee.');
      return;
    }

    setBusy(true);
    const payload = {
      title: title.trim(),
      description: description.trim(),
      start_datetime: startIso,
      end_datetime: endIso,
      location: location.trim(),
      requirement_type: type,
      status,
      amount_due: type === 'fee' ? Number(amount) : 0,
      req_picture: '',
    };
    try {
      if (isNew) {
        await apiPost('/add_requirement.php', payload);
        toast.success('Requirement created.');
      } else {
        await apiPost('/update_requirement.php', { ...payload, requirement_id: id });
        toast.success('Requirement updated.');
      }
      requirements.reload();
      router.back();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save the requirement.');
    } finally {
      setBusy(false);
    }
  };

  const deleteDirectly = () => {
    Alert.alert('Delete requirement', 'Deleting also removes its transactions and registrations. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await apiDelete('/delete_requirement.php', { requirement_id: id });
            toast.success('Requirement deleted.');
            router.back();
          } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Could not delete the requirement.');
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  const requestDeletion = async () => {
    if (!reason.trim()) {
      toast.error('A reason is required.');
      return;
    }
    setBusy(true);
    try {
      await apiPost('/add_deletion_request.php', { type: 'requirement', target_id: id, reason: reason.trim() });
      toast.success('Deletion request submitted.');
      setReason('');
      requirements.reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not submit the request.');
    } finally {
      setBusy(false);
    }
  };

  if (!isNew && requirements.loading && !requirements.data) return <LoadingView label="Loading requirement…" />;
  if (!isNew && requirements.error && !requirements.data) return <ErrorView message={requirements.error} onRetry={requirements.reload} />;
  if (!isNew && !existing) {
    return (
      <Screen>
        <AppHeader title="Requirement" back onBack={() => router.back()} />
        <Text style={styles.muted}>Requirement not found.</Text>
      </Screen>
    );
  }

  return (
    <Screen>
      <AppHeader
        title={isNew ? 'New requirement' : 'Edit requirement'}
        subtitle={isNew ? 'Event, activity, or fee' : `#${id}`}
        back
        onBack={() => router.back()}
        right={!isNew ? <Badge label={status} /> : undefined}
      />

      <Input label="TITLE *" value={title} onChangeText={setTitle} placeholder="e.g. General Assembly 2026" />
      <Input label="DESCRIPTION *" value={description} onChangeText={setDescription} multiline placeholder="What is this requirement about?" />

      <Text style={styles.fieldLabel}>TYPE</Text>
      <View style={styles.chipRow}>
        {TYPES.map((option) => (
          <Pressable key={option} onPress={() => setType(option)} style={[styles.chip, type === option && styles.chipActive]}>
            <Ionicons
              name={option === 'event' ? 'calendar-outline' : option === 'fee' ? 'cash-outline' : 'walk-outline'}
              size={14}
              color={type === option ? '#FFFFFF' : colors.textSoft}
            />
            <Text style={[styles.chipText, type === option && styles.chipTextActive]}>{titleCase(option)}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.fieldLabel}>STATUS</Text>
      <View style={styles.chipRow}>
        {STATUSES.map((option) => (
          <Pressable key={option} onPress={() => setStatus(option)} style={[styles.chip, status === option && styles.chipActive]}>
            <Text style={[styles.chipText, status === option && styles.chipTextActive]}>{titleCase(option)}</Text>
          </Pressable>
        ))}
      </View>

      <Input
        label="START (YYYY-MM-DD HH:mm) *"
        value={start}
        onChangeText={setStart}
        placeholder="2026-12-08 08:00"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Input
        label="END (YYYY-MM-DD HH:mm) *"
        value={end}
        onChangeText={setEnd}
        placeholder="2026-12-08 17:00"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Input label="LOCATION" value={location} onChangeText={setLocation} placeholder="e.g. University Auditorium" />
      {type === 'fee' ? (
        <Input label="AMOUNT DUE (₱) *" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="250.00" />
      ) : null}

      {!isNew && (type === 'event' || type === 'activity') ? (
        <>
          <SectionTitle title={`Registrations (${(registrations.data ?? []).length})`} />
          {(registrations.data ?? []).slice(0, 6).map((row) => (
            <Card key={row.registration_id} style={styles.regRow}>
              <Text style={styles.regName}>{row.user_fname} {row.user_lname}</Text>
              <Text style={styles.regMeta}>{row.school_id}</Text>
              <Badge label={row.attendance_status || 'not scanned'} size="sm" />
            </Card>
          ))}
          {(registrations.data ?? []).length === 0 ? <Text style={styles.muted}>No members registered yet.</Text> : null}
        </>
      ) : null}

      <Button title={busy ? 'Saving…' : isNew ? 'Create requirement' : 'Save changes'} icon="checkmark-outline" onPress={save} loading={busy} style={{ marginTop: spacing.sm }} />

      {!isNew ? (
        <>
          <SectionTitle title="Danger zone" />
          {role === 'adviser' ? (
            <Card style={styles.danger}>
              <Text style={styles.dangerTitle}>Delete directly</Text>
              <Text style={styles.dangerText}>Advisers can delete a requirement and all of its transactions immediately.</Text>
              <Button title="Delete requirement" icon="trash-outline" variant="danger" onPress={deleteDirectly} style={{ marginTop: spacing.sm }} />
            </Card>
          ) : (
            <Card style={styles.danger}>
              <Text style={styles.dangerTitle}>Request deletion</Text>
              <Input label="REASON" value={reason} onChangeText={setReason} multiline containerStyle={{ marginTop: spacing.sm }} />
              <Button title={busy ? 'Submitting…' : 'Submit request'} icon="paper-plane-outline" variant="danger" onPress={requestDeletion} loading={busy} />
            </Card>
          )}
        </>
      ) : null}

      {!isNew ? (
        <Text style={styles.footer}>
          Created {formatDate(existing?.date_added)} · {existing?.requirement_type === 'fee' ? money(existing?.amount_due) : titleCase(existing?.requirement_type)}
        </Text>
      ) : null}
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    fieldLabel: { fontSize: 12, fontWeight: '700', color: colors.textSoft, marginBottom: 6 },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: spacing.md,
      height: 38,
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.input,
    },
    chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    chipText: { fontSize: 11.5, fontWeight: '700', color: colors.textSoft },
    chipTextActive: { color: '#FFFFFF' },
    regRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, marginBottom: spacing.xs },
    regName: { fontSize: 11.5, fontWeight: '700', color: colors.text, flex: 1 },
    regMeta: { fontSize: 10, color: colors.muted },
    muted: { fontSize: 11.5, color: colors.muted },
    danger: { padding: spacing.lg, borderColor: colors.danger },
    dangerTitle: { fontSize: 13, fontWeight: '800', color: colors.danger },
    dangerText: { fontSize: 11, color: colors.muted, lineHeight: 16, marginTop: 3 },
    footer: { fontSize: 10, color: colors.muted, textAlign: 'center', marginTop: spacing.lg },
  });
