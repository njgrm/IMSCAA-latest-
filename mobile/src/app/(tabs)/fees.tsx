import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Badge,
  CachedNotice,
  Card,
  EmptyState,
  ErrorView,
  LoadingView,
  ProgressBar,
  Screen,
  Segmented,
} from '@/components/ui';
import { formatDate, money, num, relativeFromNow } from '@/lib/format';
import { type Palette, radius, spacing, useTheme, useThemedStyles } from '@/lib/theme';
import type { Requirement, Transaction } from '@/lib/types';
import { useApiQuery } from '@/lib/useApi';

type Filter = 'all' | 'unpaid' | 'paid';

export default function FeesScreen() {
  const [filter, setFilter] = useState<Filter>('all');
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const requirements = useApiQuery<Requirement[]>('requirements', '/get_requirement.php', { type: 'fee' });
  const transactions = useApiQuery<Transaction[]>('transactions', '/get_transaction.php', { type: 'fee' });

  const fees = useMemo(() => (requirements.data ?? []).filter((item) => item.requirement_type === 'fee'), [requirements.data]);
  const txByRequirement = useMemo(() => {
    const map = new Map<number, Transaction>();
    (transactions.data ?? []).forEach((tx) => map.set(tx.requirement_id, tx));
    return map;
  }, [transactions.data]);

  const totals = useMemo(() => {
    let due = 0;
    let paid = 0;
    (transactions.data ?? []).forEach((tx) => {
      due += num(tx.amount_due);
      paid += num(tx.amount_paid);
    });
    return { due, paid, balance: Math.max(0, due - paid) };
  }, [transactions.data]);

  const visible = fees.filter((fee) => {
    const tx = txByRequirement.get(fee.requirement_id);
    if (filter === 'unpaid') return tx ? num(tx.balance ?? num(tx.amount_due) - num(tx.amount_paid)) > 0 : true;
    if (filter === 'paid') return !!tx && tx.payment_status === 'paid';
    return true;
  });

  if (requirements.loading && !requirements.data) return <LoadingView label="Loading fees…" />;
  if (requirements.error && !requirements.data) return <ErrorView message={requirements.error} onRetry={requirements.reload} />;

  return (
    <Screen refreshing={requirements.refreshing || transactions.refreshing} onRefresh={() => { requirements.refresh(); transactions.refresh(); }}>
      <AppHeader large title="Fees" subtitle="Bills, payments, and receipts" />
      <CachedNotice cached={requirements.cached || transactions.cached} cachedAt={requirements.cachedAt || transactions.cachedAt} onRetry={requirements.refresh} />

      <LinearGradient colors={[colors.primaryDeep, colors.primary]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <Text style={styles.heroLabel}>TOTAL OUTSTANDING</Text>
        <Text style={styles.heroValue}>{money(totals.balance)}</Text>
        <View style={styles.heroRow}>
          <Text style={styles.heroMeta}>Billed {money(totals.due)}</Text>
          <View style={styles.heroDot} />
          <Text style={styles.heroMeta}>Paid {money(totals.paid)}</Text>
        </View>
        <View style={styles.heroProgress}>
          <ProgressBar value={totals.due > 0 ? totals.paid / totals.due : 0} color={colors.primaryMid} />
        </View>
      </LinearGradient>

      <Segmented
        value={filter}
        onChange={setFilter}
        options={[
          { label: 'All', value: 'all' },
          { label: 'Unpaid', value: 'unpaid' },
          { label: 'Paid', value: 'paid' },
        ]}
      />

      {visible.map((fee) => {
        const tx = txByRequirement.get(fee.requirement_id);
        const due = num(tx?.amount_due ?? fee.amount_due);
        const paid = num(tx?.amount_paid);
        const balance = Math.max(0, num(tx?.balance ?? due - paid));
        const status = tx?.payment_status ?? (due > 0 ? 'unpaid' : 'paid');
        const ratio = due > 0 ? paid / due : 0;
        return (
          <Pressable
            key={fee.requirement_id}
            onPress={() => router.push({ pathname: '/fee/[id]', params: { id: String(fee.requirement_id) } })}
            style={({ pressed }) => [pressed && { opacity: 0.8 }]}
          >
            <Card style={styles.feeCard}>
              <View style={styles.feeTop}>
                <View style={styles.feeIcon}>
                  <Ionicons name={tx ? 'receipt-outline' : 'cash-outline'} size={20} color={tx ? colors.primary : colors.accent} />
                </View>
                <View style={styles.flex}>
                  <Text style={styles.feeTitle} numberOfLines={2}>{fee.title}</Text>
                  <Text style={styles.feeDue} numberOfLines={1}>
                    Due {formatDate(fee.end_datetime)} · {relativeFromNow(fee.end_datetime)}
                  </Text>
                </View>
                <Badge label={status} size="sm" />
              </View>

              <View style={styles.feeAmounts}>
                <Text style={styles.feeBalance}>{money(balance)}</Text>
                <Text style={styles.feeOf}> left of {money(due)}</Text>
              </View>
              <ProgressBar value={ratio} color={status === 'paid' ? colors.primary : colors.accent} />

              <View style={styles.feeFooter}>
                <Text style={styles.feePaid}>Paid {money(paid)}</Text>
                <View style={styles.feeCta}>
                  <Text style={styles.feeCtaText}>{balance > 0 ? 'View / upload proof' : 'View receipt'}</Text>
                  <Ionicons name="chevron-forward" size={14} color={colors.primary} />
                </View>
              </View>
            </Card>
          </Pressable>
        );
      })}

      {visible.length === 0 ? (
        <EmptyState
          icon="wallet-outline"
          title={filter === 'paid' ? 'No paid fees yet' : 'Nothing due here'}
          message={filter === 'unpaid' ? 'All your fees are settled. Keep your receipts for reference.' : undefined}
        />
      ) : null}
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    hero: { borderRadius: radius.xl, padding: spacing.lg, marginBottom: spacing.md },
    heroLabel: { fontSize: 10, fontWeight: '800', color: '#9FD5B5', letterSpacing: 1 },
    heroValue: { fontSize: 30, fontWeight: '900', color: '#FFFFFF', letterSpacing: -1, marginTop: 3 },
    heroRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 5 },
    heroMeta: { fontSize: 11, color: '#C9EAD7', fontWeight: '600' },
    heroDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: '#7FBF9A' },
    heroProgress: { marginTop: spacing.md },
    feeCard: { marginBottom: spacing.md, padding: spacing.md, gap: spacing.sm },
    feeTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    feeIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center' },
    feeTitle: { fontSize: 14, fontWeight: '800', color: colors.text },
    feeDue: { fontSize: 10.5, color: colors.muted, marginTop: 2 },
    feeAmounts: { flexDirection: 'row', alignItems: 'baseline' },
    feeBalance: { fontSize: 20, fontWeight: '900', color: colors.text, letterSpacing: -0.5 },
    feeOf: { fontSize: 11.5, color: colors.muted, fontWeight: '600' },
    feeFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    feePaid: { fontSize: 10.5, color: colors.muted },
    feeCta: { flexDirection: 'row', alignItems: 'center', gap: 2 },
    feeCtaText: { fontSize: 11.5, fontWeight: '800', color: colors.primaryMid },
  });
