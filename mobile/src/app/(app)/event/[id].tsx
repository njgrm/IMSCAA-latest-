import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { AttendanceCard } from '@/components/cards';
import {
  AppHeader,
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorView,
  KeyValue,
  LoadingView,
  Screen,
  SectionTitle,
} from '@/components/ui';
import { apiPost } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDate, formatDateTime, fullName, relativeFromNow } from '@/lib/format';
import { type Palette, radius, spacing, useTheme, useThemedStyles } from '@/lib/theme';
import { useToast } from '@/lib/toast';
import type { EventRegistration, Requirement } from '@/lib/types';
import { useApiQuery } from '@/lib/useApi';

export default function EventDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = Number(params.id);
  const { isAdmin } = useAuth();
  const toast = useToast();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [busy, setBusy] = useState(false);

  const requirements = useApiQuery<Requirement[]>('requirements', '/get_requirement.php');
  const registrations = useApiQuery<EventRegistration[]>(`event-registrations-${id}`, '/get_event_registrations.php', { requirement_id: id });

  const requirement = useMemo(
    () => (requirements.data ?? []).find((item) => item.requirement_id === id),
    [requirements.data, id]
  );

  const isRegistered = (registrations.data ?? []).length > 0;
  const hasEnded = requirement ? new Date(requirement.end_datetime.replace(' ', 'T')).getTime() < Date.now() : false;

  const toggleRegistration = () => {
    if (!requirement) return;
    const action = isRegistered ? 'Cancel registration' : 'Register for this event';
    Alert.alert(action, isRegistered ? 'Remove your registration from this event?' : `Register for ${requirement.title}?`, [
      { text: 'Keep', style: 'cancel' },
      {
        text: isRegistered ? 'Unregister' : 'Register',
        style: isRegistered ? 'destructive' : 'default',
        onPress: async () => {
          setBusy(true);
          try {
            await apiPost('/register_for_event.php', { event_id: requirement.requirement_id });
            registrations.reload();
            toast.success(isRegistered ? 'Registration cancelled.' : 'You are registered.');
          } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Could not update registration.');
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  if (requirements.loading && !requirements.data) return <LoadingView label="Loading event…" />;
  if (requirements.error && !requirements.data) return <ErrorView message={requirements.error} onRetry={requirements.reload} />;
  if (!requirement) {
    return (
      <Screen>
        <AppHeader title="Event" back onBack={() => router.back()} />
        <EmptyState icon="calendar-clear-outline" title="Event not found" message="It may have been removed or belongs to another club." />
      </Screen>
    );
  }

  return (
    <Screen refreshing={requirements.refreshing || registrations.refreshing} onRefresh={() => { requirements.refresh(); registrations.refresh(); }}>
      <AppHeader
        title="Event details"
        subtitle={requirement.requirement_type === 'activity' ? 'Activity' : 'Event'}
        back
        onBack={() => router.back()}
      />

      <Card style={styles.hero}>
        <View style={styles.dateBlock}>
          <Text style={styles.dateDay}>{formatDate(requirement.start_datetime).split(' ')[1]?.replace(',', '')}</Text>
          <Text style={styles.dateMonth}>{formatDate(requirement.start_datetime).split(' ')[0]}</Text>
        </View>
        <View style={styles.flex}>
          <Text style={styles.title}>{requirement.title}</Text>
          <View style={styles.statusRow}>
            <Text style={styles.countdown}>{hasEnded ? 'This event has ended' : relativeFromNow(requirement.start_datetime)}</Text>
            <Badge label={requirement.status} size="sm" />
          </View>
          {isRegistered && !hasEnded ? <Badge label="You are registered" /> : null}
        </View>
      </Card>

      <Card style={styles.section}>
        <Text style={styles.description}>{requirement.description}</Text>
        <View style={styles.kvBox}>
          <KeyValue label="Starts" value={`${formatDateTime(requirement.start_datetime)}`} icon="time-outline" />
          <KeyValue label="Ends" value={`${formatDateTime(requirement.end_datetime)}`} icon="time-outline" />
          <KeyValue label="Venue" value={requirement.location || 'To be announced'} icon="location-outline" />
          <KeyValue label="Type" value={requirement.requirement_type} icon="pricetag-outline" />
        </View>
      </Card>

      {!isAdmin ? (
        <Button
          title={hasEnded ? 'Event ended' : isRegistered ? 'Cancel registration' : 'Register for this event'}
          icon={isRegistered ? 'close-circle-outline' : 'checkmark-circle-outline'}
          variant={isRegistered ? 'ghost' : 'primary'}
          onPress={toggleRegistration}
          loading={busy}
          disabled={hasEnded}
        />
      ) : (
        <Button title="Edit requirement" icon="create-outline" variant="secondary" onPress={() => router.push({ pathname: '/requirement/[id]', params: { id: String(requirement.requirement_id) } })} />
      )}

      {isAdmin ? (
        <>
          <SectionTitle title={`Registered (${(registrations.data ?? []).length})`} />
          {(registrations.data ?? []).map((row) => (
            <Card key={row.registration_id} style={styles.attendee}>
              <Avatar name={`${row.user_fname} ${row.user_lname}`} size={38} />
              <View style={styles.flex}>
                <Text style={styles.attendeeName}>{row.user_fname} {row.user_lname}</Text>
                <Text style={styles.attendeeMeta}>{row.school_id} · {row.course || '—'} {row.year ? `· ${row.year}` : ''}</Text>
              </View>
              <Badge label={row.attendance_status || 'not scanned'} size="sm" />
            </Card>
          ))}
          {(registrations.data ?? []).length === 0 ? <Text style={styles.muted}>No members registered yet.</Text> : null}

          <SectionTitle title="Check-in tip" />
          <Card style={styles.tip}>
            <Ionicons name="qr-code-outline" size={20} color={colors.primary} />
            <Text style={styles.tipText}>Use the QR Scanner in More → QR Scanner to check members in for this event.</Text>
          </Card>
        </>
      ) : null}

      <Text style={styles.footer}>Attendance can only be recorded by an officer during the event window.</Text>
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    hero: { flexDirection: 'row', gap: spacing.md, alignItems: 'center', padding: spacing.lg },
    dateBlock: { width: 60, height: 66, borderRadius: radius.md, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
    dateDay: { fontSize: 24, fontWeight: '900', color: colors.primaryMid, letterSpacing: -0.6 },
    dateMonth: { fontSize: 10, fontWeight: '800', color: colors.primaryMid, letterSpacing: 0.7 },
    title: { fontSize: 18, fontWeight: '900', color: colors.text, letterSpacing: -0.3, lineHeight: 24 },
    statusRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm, marginTop: 4 },
    countdown: { fontSize: 11.5, color: colors.primaryMid, fontWeight: '700' },
    section: { marginTop: spacing.md, padding: spacing.lg },
    description: { fontSize: 13, color: colors.textSoft, lineHeight: 20 },
    kvBox: { marginTop: spacing.md },
    attendee: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, marginBottom: spacing.sm },
    attendeeName: { fontSize: 13, fontWeight: '700', color: colors.text },
    attendeeMeta: { fontSize: 10.5, color: colors.muted, marginTop: 2 },
    muted: { fontSize: 12, color: colors.muted },
    tip: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md },
    tipText: { flex: 1, fontSize: 11.5, color: colors.textSoft, lineHeight: 17 },
    footer: { fontSize: 10, color: colors.muted, textAlign: 'center', marginTop: spacing.lg },
  });
