import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Badge,
  Card,
  EmptyState,
  ErrorView,
  LoadingView,
  Screen,
  SearchBar,
  Segmented,
} from '@/components/ui';
import { actionLabel, formatDateTime, titleCase } from '@/lib/format';
import { type Palette, radius, spacing, useTheme, useThemedStyles } from '@/lib/theme';
import type { HistoryItem } from '@/lib/types';
import { useApiQuery } from '@/lib/useApi';

interface HistoryResponse {
  success: boolean;
  items: HistoryItem[];
  page: number;
  limit: number;
  total: number;
}

type Filter = 'all' | 'attendance' | 'money' | 'members';

function iconFor(action: string, entity: string): keyof typeof Ionicons.glyphMap {
  const value = `${action} ${entity}`.toLowerCase();
  if (value.includes('payment') || value.includes('transaction')) return 'cash-outline';
  if (value.includes('attendance')) return 'checkmark-done-outline';
  if (value.includes('member') || value.includes('user') || value.includes('invite')) return 'person-outline';
  if (value.includes('requirement') || value.includes('event')) return 'document-text-outline';
  if (value.includes('login') || value.includes('session')) return 'log-in-outline';
  if (value.includes('delete') || value.includes('denied') || value.includes('void')) return 'trash-outline';
  return 'pulse-outline';
}

export default function HistoryScreen() {
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const history = useApiQuery<HistoryResponse>('history', '/get_history.php', { page: 1, limit: 60 });

  const items = history.data?.items ?? [];

  const visible = useMemo(() => {
    return items.filter((item) => {
      const haystack = `${item.action} ${item.entity_type} ${item.actor_name || ''} ${item.subject_name || ''}`.toLowerCase();
      if (filter === 'attendance' && !haystack.includes('attendance')) return false;
      if (filter === 'money' && !(haystack.includes('payment') || haystack.includes('transaction') || haystack.includes('fee'))) return false;
      if (filter === 'members' && !(haystack.includes('member') || haystack.includes('user') || haystack.includes('invite'))) return false;
      const needle = search.trim().toLowerCase();
      return !needle || haystack.includes(needle);
    });
  }, [items, filter, search]);

  if (history.loading && !history.data) return <LoadingView label="Loading history…" />;
  if (history.error && !history.data) return <ErrorView message={history.error} onRetry={history.reload} />;

  return (
    <Screen refreshing={history.refreshing} onRefresh={history.refresh}>
      <AppHeader title="Activity history" subtitle={`${history.data?.total ?? items.length} audit events`} back onBack={() => router.back()} />

      <SearchBar value={search} onChangeText={setSearch} placeholder="Search action, actor, or member" />
      <Segmented
        value={filter}
        onChange={setFilter}
        options={[
          { label: 'All', value: 'all' },
          { label: 'Attendance', value: 'attendance' },
          { label: 'Money', value: 'money' },
          { label: 'Members', value: 'members' },
        ]}
      />

      {visible.map((item) => (
        <Card key={item.audit_id} style={styles.row}>
          <View style={styles.icon}>
            <Ionicons name={iconFor(item.action, item.entity_type)} size={17} color={colors.primaryDark} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.action} numberOfLines={1}>{actionLabel(item.action)}</Text>
            <Text style={styles.meta} numberOfLines={1}>
              {item.actor_name || 'System'}
              {item.subject_name ? ` → ${item.subject_name}` : ''}
            </Text>
            <Text style={styles.time}>{formatDateTime(item.created_at)}</Text>
            {item.metadata ? (
              <Text style={styles.metadata} numberOfLines={2}>
                {Object.entries(item.metadata)
                  .filter(([, value]) => value !== null && value !== undefined && value !== '')
                  .map(([key, value]) => `${titleCase(key)}: ${typeof value === 'object' ? JSON.stringify(value) : String(value)}`)
                  .join(' · ')}
              </Text>
            ) : null}
          </View>
          <Badge label={item.entity_type} size="sm" />
        </Card>
      ))}

      {visible.length === 0 ? (
        <EmptyState icon="time-outline" title="No activity found" message="Actions such as sign-ins, payments, approvals, and attendance changes are recorded here." />
      ) : null}

      <Text style={styles.footer}>
        Showing the latest {items.length} of {history.data?.total ?? items.length} audit entries. Members only see their own activity.
      </Text>
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, padding: spacing.md, marginBottom: spacing.sm },
    icon: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
    action: { fontSize: 12.5, fontWeight: '800', color: colors.text },
    meta: { fontSize: 10.5, color: colors.textSoft, marginTop: 1 },
    time: { fontSize: 9.5, color: colors.muted, marginTop: 2 },
    metadata: { fontSize: 9.5, color: colors.muted, marginTop: 3, lineHeight: 13 },
    footer: { fontSize: 10, color: colors.muted, textAlign: 'center', marginTop: spacing.md, lineHeight: 15 },
  });
