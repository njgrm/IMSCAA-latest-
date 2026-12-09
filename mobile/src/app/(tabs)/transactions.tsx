import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TransactionCard } from '@/components/cards';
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
import { fullName, num } from '@/lib/format';
import { type Palette, spacing, useThemedStyles } from '@/lib/theme';
import type { Member, Requirement, Transaction } from '@/lib/types';
import { useApiQuery } from '@/lib/useApi';

type Filter = 'all' | 'unpaid' | 'partial' | 'paid';

export default function TransactionsScreen() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const styles = useThemedStyles(makeStyles);
  const transactions = useApiQuery<Transaction[]>('transactions', '/get_transaction.php');
  const members = useApiQuery<Member[]>('members', '/get_user.php');
  const requirements = useApiQuery<Requirement[]>('requirements', '/get_requirement.php');

  const memberNames = useMemo(() => {
    const map = new Map<number, string>();
    (members.data ?? []).forEach((member) => map.set(member.user_id, fullName(member)));
    return map;
  }, [members.data]);

  const feeTitles = useMemo(() => {
    const map = new Map<number, string>();
    (requirements.data ?? []).forEach((item) => map.set(item.requirement_id, item.title));
    return map;
  }, [requirements.data]);

  const list = transactions.data ?? [];
  const totals = useMemo(() => {
    let due = 0;
    let paid = 0;
    list.forEach((tx) => { due += num(tx.amount_due); paid += num(tx.amount_paid); });
    return { due, paid, balance: Math.max(0, due - paid) };
  }, [list]);

  const visible = list.filter((tx) => {
    if (filter !== 'all' && tx.payment_status !== filter) return false;
    const needle = search.trim().toLowerCase();
    if (!needle) return true;
    const name = memberNames.get(tx.user_id)?.toLowerCase() ?? '';
    const fee = feeTitles.get(tx.requirement_id)?.toLowerCase() ?? '';
    return name.includes(needle) || fee.includes(needle);
  });

  if (transactions.loading && !transactions.data) return <LoadingView label="Loading transactions…" />;
  if (transactions.error && !transactions.data) return <ErrorView message={transactions.error} onRetry={transactions.reload} />;

  return (
    <View style={styles.flex}>
      <Screen refreshing={transactions.refreshing} onRefresh={() => { transactions.refresh(); members.refresh(); requirements.refresh(); }}>
        <AppHeader
          large
          title="Transactions"
          subtitle={`${list.length} obligations · ₱${totals.balance.toLocaleString('en-PH', { minimumFractionDigits: 2 })} outstanding`}
          right={<IconButton icon="add" tone="primary" onPress={() => router.push({ pathname: '/transaction/[id]', params: { id: 'new' } })} accessibilityLabel="Add transaction" />}
        />

        <SearchBar value={search} onChangeText={setSearch} placeholder="Search member or fee" />
        <Segmented
          value={filter}
          onChange={setFilter}
          options={[
            { label: 'All', value: 'all' },
            { label: 'Unpaid', value: 'unpaid' },
            { label: 'Partial', value: 'partial' },
            { label: 'Paid', value: 'paid' },
          ]}
        />

        {visible.map((tx) => (
          <TransactionCard
            key={tx.transaction_id}
            transaction={tx}
            memberName={memberNames.get(tx.user_id)}
            feeTitle={feeTitles.get(tx.requirement_id)}
            onPress={() => router.push({ pathname: '/transaction/[id]', params: { id: String(tx.transaction_id) } })}
          />
        ))}

        {visible.length === 0 ? (
          <EmptyState
            icon="cash-outline"
            title="No transactions match"
            message="Create an obligation from a fee requirement, then record payments here."
            actionLabel="Add transaction"
            onAction={() => router.push({ pathname: '/transaction/[id]', params: { id: 'new' } })}
          />
        ) : null}

        <Text style={styles.hint}>
          Payments are append-only. Recording a payment updates the obligation balance and is written to the history log.
        </Text>
      </Screen>
      <FAB icon="add" label="New" onPress={() => router.push({ pathname: '/transaction/[id]', params: { id: 'new' } })} />
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    hint: { fontSize: 10.5, color: colors.muted, lineHeight: 16, marginTop: spacing.lg },
  });
