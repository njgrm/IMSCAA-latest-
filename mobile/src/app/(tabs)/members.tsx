import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MemberRow } from '@/components/cards';
import {
  AppHeader,
  Button,
  EmptyState,
  ErrorView,
  FAB,
  IconButton,
  LoadingView,
  Screen,
  SearchBar,
  Segmented,
} from '@/components/ui';
import { fullName } from '@/lib/format';
import { type Palette, spacing, useThemedStyles } from '@/lib/theme';
import type { Member } from '@/lib/types';
import { useApiQuery } from '@/lib/useApi';

type Filter = 'all' | 'members' | 'officers';

export default function MembersScreen() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const styles = useThemedStyles(makeStyles);
  const members = useApiQuery<Member[]>('members', '/get_user.php');

  const list = members.data ?? [];
  const counts = useMemo(() => ({
    members: list.filter((item) => item.role.toLowerCase() === 'member').length,
    officers: list.filter((item) => ['president', 'officer'].includes(item.role.toLowerCase())).length,
  }), [list]);

  const visible = list.filter((member) => {
    const role = member.role.toLowerCase();
    if (filter === 'members' && role !== 'member') return false;
    if (filter === 'officers' && !['president', 'officer'].includes(role)) return false;
    const needle = search.trim().toLowerCase();
    if (!needle) return true;
    return (
      fullName(member).toLowerCase().includes(needle) ||
      member.school_id.toLowerCase().includes(needle) ||
      (member.email || '').toLowerCase().includes(needle)
    );
  });

  if (members.loading && !members.data) return <LoadingView label="Loading members…" />;
  if (members.error && !members.data) return <ErrorView message={members.error} onRetry={members.reload} />;

  return (
    <View style={styles.flex}>
      <Screen refreshing={members.refreshing} onRefresh={members.refresh}>
        <AppHeader
          large
          title="Members"
          subtitle={`${list.length} account${list.length === 1 ? '' : 's'} · ${counts.officers} officer${counts.officers === 1 ? '' : 's'}`}
          right={<IconButton icon="person-add-outline" tone="primary" onPress={() => router.push('/invite')} accessibilityLabel="Invite member" />}
        />

        <SearchBar value={search} onChangeText={setSearch} placeholder="Search name, school ID, or email" />
        <Segmented
          value={filter}
          onChange={setFilter}
          options={[
            { label: `All ${list.length}`, value: 'all' },
            { label: `Members ${counts.members}`, value: 'members' },
            { label: `Officers ${counts.officers}`, value: 'officers' },
          ]}
        />

        {visible.map((member) => (
          <MemberRow
            key={member.user_id}
            member={member}
            onPress={() => router.push({ pathname: '/member/[id]', params: { id: String(member.user_id) } })}
          />
        ))}

        {visible.length === 0 ? (
          <EmptyState
            icon="people-outline"
            title="No members match"
            message="Try a different search or invite a new member."
            actionLabel="Invite member"
            onAction={() => router.push('/invite')}
          />
        ) : null}

        <Text style={styles.hint}>
          Advisers can edit privileged accounts. Presidents and officers can edit member profiles and submit delete requests for approval.
        </Text>
      </Screen>
      <FAB icon="add" label="Invite" onPress={() => router.push('/invite')} />
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    hint: { fontSize: 10.5, color: colors.muted, lineHeight: 16, marginTop: spacing.lg },
  });
