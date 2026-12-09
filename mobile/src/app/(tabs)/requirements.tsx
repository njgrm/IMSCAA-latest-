import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { RequirementCard } from '@/components/cards';
import {
  AppHeader,
  EmptyState,
  ErrorView,
  FAB,
  IconButton,
  LoadingView,
  Screen,
  SearchBar,
  Segmented,
} from '@/components/ui';
import { type Palette, spacing, useTheme, useThemedStyles } from '@/lib/theme';
import type { Requirement, RequirementType } from '@/lib/types';
import { useApiQuery } from '@/lib/useApi';

type Filter = 'all' | RequirementType;

export default function RequirementsScreen() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const styles = useThemedStyles(makeStyles);
  const requirements = useApiQuery<Requirement[]>('requirements', '/get_requirement.php');

  const list = requirements.data ?? [];
  const counts = useMemo(() => ({
    event: list.filter((item) => item.requirement_type === 'event').length,
    activity: list.filter((item) => item.requirement_type === 'activity').length,
    fee: list.filter((item) => item.requirement_type === 'fee').length,
  }), [list]);

  const visible = list.filter((item) => {
    if (filter !== 'all' && item.requirement_type !== filter) return false;
    const needle = search.trim().toLowerCase();
    return !needle || item.title.toLowerCase().includes(needle) || item.description.toLowerCase().includes(needle);
  });

  if (requirements.loading && !requirements.data) return <LoadingView label="Loading requirements…" />;
  if (requirements.error && !requirements.data) return <ErrorView message={requirements.error} onRetry={requirements.reload} />;

  return (
    <View style={styles.flex}>
      <Screen refreshing={requirements.refreshing} onRefresh={requirements.refresh}>
        <AppHeader
          large
          title="Requirements"
          subtitle={`${counts.event} events · ${counts.activity} activities · ${counts.fee} fees`}
          right={<IconButton icon="add" tone="primary" onPress={() => router.push({ pathname: '/requirement/[id]', params: { id: 'new' } })} accessibilityLabel="Add requirement" />}
        />

        <SearchBar value={search} onChangeText={setSearch} placeholder="Search requirements" />
        <Segmented
          value={filter}
          onChange={setFilter}
          options={[
            { label: 'All', value: 'all' },
            { label: 'Events', value: 'event' },
            { label: 'Activities', value: 'activity' },
            { label: 'Fees', value: 'fee' },
          ]}
        />

        {visible.map((item) => (
          <RequirementCard
            key={item.requirement_id}
            requirement={item}
            onPress={() => router.push({ pathname: '/requirement/[id]', params: { id: String(item.requirement_id) } })}
          />
        ))}

        {visible.length === 0 ? (
          <EmptyState
            icon="document-text-outline"
            title="No requirements found"
            message="Create an event, activity, or fee for the club."
            actionLabel="Add requirement"
            onAction={() => router.push({ pathname: '/requirement/[id]', params: { id: 'new' } })}
          />
        ) : null}

        <Text style={styles.hint}>
          Events carry attendance and QR check-in. Fees carry money and receipts. Deleting a requirement also removes its transactions.
        </Text>
      </Screen>
      <FAB icon="add" label="New" onPress={() => router.push({ pathname: '/requirement/[id]', params: { id: 'new' } })} />
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    hint: { fontSize: 10.5, color: colors.muted, lineHeight: 16, marginTop: spacing.lg },
  });
