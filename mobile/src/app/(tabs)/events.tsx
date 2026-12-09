import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { RequirementCard } from '@/components/cards';
import { AppHeader, EmptyState, ErrorView, IconButton, LoadingView, Screen, Segmented } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { fullName } from '@/lib/format';
import { type Palette, spacing, useTheme, useThemedStyles } from '@/lib/theme';
import type { EventRegistration, Requirement } from '@/lib/types';
import { useApiQuery } from '@/lib/useApi';

type Filter = 'upcoming' | 'registered' | 'past';

export default function EventsScreen() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [filter, setFilter] = useState<Filter>('upcoming');
  const requirements = useApiQuery<Requirement[]>('requirements', '/get_requirement.php');
  const registrations = useApiQuery<EventRegistration[]>('registrations', '/get_event_registrations.php');

  const registeredIds = useMemo(
    () => new Set((registrations.data ?? []).map((item) => item.requirement_id)),
    [registrations.data]
  );

  const events = useMemo(() => {
    const now = Date.now();
    const all = (requirements.data ?? []).filter(
      (item) => item.requirement_type === 'event' || item.requirement_type === 'activity'
    );
    if (filter === 'past') {
      return all
        .filter((item) => new Date(item.end_datetime.replace(' ', 'T')).getTime() < now)
        .sort((a, b) => new Date(b.start_datetime.replace(' ', 'T')).getTime() - new Date(a.start_datetime.replace(' ', 'T')).getTime());
    }
    if (filter === 'registered') {
      return all
        .filter((item) => registeredIds.has(item.requirement_id))
        .sort((a, b) => new Date(a.start_datetime.replace(' ', 'T')).getTime() - new Date(b.start_datetime.replace(' ', 'T')).getTime());
    }
    return all
      .filter((item) => new Date(item.end_datetime.replace(' ', 'T')).getTime() >= now)
      .sort((a, b) => new Date(a.start_datetime.replace(' ', 'T')).getTime() - new Date(b.start_datetime.replace(' ', 'T')).getTime());
  }, [requirements.data, filter, registeredIds]);

  if (requirements.loading && !requirements.data) return <LoadingView label="Loading events…" />;
  if (requirements.error && !requirements.data) return <ErrorView message={requirements.error} onRetry={requirements.reload} />;

  return (
    <Screen refreshing={requirements.refreshing || registrations.refreshing} onRefresh={() => { requirements.refresh(); registrations.refresh(); }}>
      <AppHeader
        large
        title="Events"
        subtitle={`${registeredIds.size} registration${registeredIds.size === 1 ? '' : 's'} · ${fullName(user)}`}
        right={<IconButton icon="qr-code-outline" tone="primary" onPress={() => router.push('/my-qr')} accessibilityLabel="Show my QR code" />}
      />

      <Segmented
        value={filter}
        onChange={setFilter}
        options={[
          { label: 'Upcoming', value: 'upcoming' },
          { label: 'Registered', value: 'registered' },
          { label: 'Past', value: 'past' },
        ]}
      />

      {events.map((item) => (
        <RequirementCard
          key={item.requirement_id}
          requirement={item}
          registered={registeredIds.has(item.requirement_id)}
          onPress={() => router.push({ pathname: '/event/[id]', params: { id: String(item.requirement_id) } })}
        />
      ))}

      {events.length === 0 ? (
        <EmptyState
          icon="calendar-outline"
          title={filter === 'registered' ? 'No registrations yet' : filter === 'past' ? 'No past events' : 'No upcoming events'}
          message={filter === 'upcoming' ? 'New events created by the officers will appear here.' : undefined}
          actionLabel={filter === 'registered' ? 'Browse upcoming events' : undefined}
          onAction={filter === 'registered' ? () => setFilter('upcoming') : undefined}
        />
      ) : null}

      <View style={styles.hint}>
        <Ionicons name="information-circle-outline" size={15} color={colors.muted} />
        <Text style={styles.hintText}>Open an event to register. Your QR code is used by officers at check-in.</Text>
      </View>
    </Screen>
  );
}

// The club name is shown on the dashboard; the events header only needs the member's name.
const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    hint: { flexDirection: 'row', gap: 6, alignItems: 'flex-start', marginTop: spacing.lg },
    hintText: { flex: 1, fontSize: 11, color: colors.muted, lineHeight: 16 },
  });
