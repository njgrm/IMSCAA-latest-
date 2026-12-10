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
import { formatDateTime } from '@/lib/format';
import {
  historyActorLine,
  historyCategory,
  historyDetail,
  historyTitle,
  type HistoryCategory,
} from '@/lib/historyDisplay';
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
type IconName = keyof typeof Ionicons.glyphMap;

function iconFor(category: HistoryCategory, action: string): IconName {
  if (category === 'Session') {
    return action.toLowerCase().includes('logout') ? 'log-out-outline' : 'log-in-outline';
  }
  switch (category) {
    case 'Payment':
      return 'cash-outline';
    case 'Attendance':
      return 'checkmark-done-outline';
    case 'Member':
      return 'person-outline';
    case 'Requirement':
      return 'document-text-outline';
    case 'Club':
      return 'people-outline';
    case 'Request':
      return 'swap-horizontal-outline';
    default:
      return 'pulse-outline';
  }
}

function categoryTone(category: HistoryCategory, colors: Palette): { bg: string; fg: string } {
  switch (category) {
    case 'Session':
      return { bg: colors.infoSoft, fg: colors.info };
    case 'Payment':
      return { bg: colors.primarySoft, fg: colors.primaryMid };
    case 'Attendance':
      return { bg: colors.purpleSoft, fg: colors.purple };
    case 'Member':
      return { bg: colors.accentSoft, fg: colors.accent };
    case 'Requirement':
      return { bg: colors.cardAlt, fg: colors.textSoft };
    case 'Club':
      return { bg: colors.primarySoft, fg: colors.primary };
    case 'Request':
      return { bg: colors.warningSoft, fg: colors.warning };
    default:
      return { bg: colors.cardAlt, fg: colors.muted };
  }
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
      const category = historyCategory(item);
      if (filter === 'attendance' && category !== 'Attendance') return false;
      if (filter === 'money' && category !== 'Payment') return false;
      if (filter === 'members' && category !== 'Member') return false;
      const needle = search.trim().toLowerCase();
      if (!needle) return true;
      const haystack = [
        historyTitle(item),
        historyActorLine(item),
        historyDetail(item) || '',
        category,
        item.action,
        item.entity_type,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(needle);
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

      {visible.map((item) => {
        const category = historyCategory(item);
        const tone = categoryTone(category, colors);
        const detail = historyDetail(item);
        return (
          <Card key={item.audit_id} style={styles.row}>
            <View style={[styles.icon, { backgroundColor: tone.bg }]}>
              <Ionicons name={iconFor(category, item.action)} size={17} color={tone.fg} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.action} numberOfLines={2}>
                {historyTitle(item)}
              </Text>
              <Text style={styles.meta} numberOfLines={2}>
                {historyActorLine(item)}
              </Text>
              <View style={styles.dateRow}>
                <Text style={styles.time}>{formatDateTime(item.created_at)}</Text>
                <View style={styles.badgeEnd}>
                  <Badge label={category} size="sm" tone={tone} />
                </View>
              </View>
              {detail ? <Text style={styles.metadata}>{detail}</Text> : null}
            </View>
          </Card>
        );
      })}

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
    icon: { width: 36, height: 36, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
    action: { fontSize: 13, lineHeight: 18, fontWeight: '800', color: colors.text },
    meta: { fontSize: 10.5, lineHeight: 15, color: colors.textSoft, marginTop: 2 },
    dateRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 3 },
    badgeEnd: { marginLeft: 'auto' },
    time: { fontSize: 9.5, lineHeight: 13, color: colors.muted },
    metadata: { fontSize: 10, lineHeight: 15, color: colors.muted, marginTop: 3 },
    footer: { fontSize: 10, color: colors.muted, textAlign: 'center', marginTop: spacing.md, lineHeight: 15 },
  });
