import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, Image } from 'react-native';
import {
  AppHeader,
  Badge,
  Button,
  Card,
  Divider,
  EmptyState,
  ErrorView,
  Input,
  LoadingView,
  ProgressBar,
  Screen,
  SearchBar,
  SectionTitle,
} from '@/components/ui';
import { apiPost, resolveAsset } from '@/lib/api';
import { formatDate, formatDateTime, fullName, money, num } from '@/lib/format';
import { type Palette, radius, spacing, useTheme, useThemedStyles } from '@/lib/theme';
import { useToast } from '@/lib/toast';
import type { Member, PaymentProof, Requirement, Transaction, TransactionPayment } from '@/lib/types';
import { useApiQuery } from '@/lib/useApi';

const METHODS = ['cash', 'gcash', 'bank transfer', 'others'];

interface CreateResponse {
  success: boolean;
  created_ids: number[];
  existing_ids: number[];
}

export default function TransactionScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const isNew = params.id === 'new';
  const id = isNew ? 0 : Number(params.id);
  const toast = useToast();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);

  const transactions = useApiQuery<Transaction[]>('transactions', '/get_transaction.php');
  const members = useApiQuery<Member[]>('members', '/get_user.php');
  const requirements = useApiQuery<Requirement[]>('requirements', '/get_requirement.php');

  const transaction = useMemo(
    () => (transactions.data ?? []).find((item) => item.transaction_id === id),
    [transactions.data, id]
  );
  const feeRequirements = useMemo(
    () => (requirements.data ?? []).filter((item) => item.requirement_type === 'fee'),
    [requirements.data]
  );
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

  const payments = useApiQuery<TransactionPayment[]>(
    `payments-${transaction?.transaction_id ?? 'none'}`,
    '/get_transaction_payments.php',
    { transaction_id: transaction?.transaction_id ?? 0 },
    { enabled: !isNew && !!transaction }
  );
  const proofs = useApiQuery<PaymentProof[]>(
    `proofs-${transaction?.transaction_id ?? 'none'}`,
    '/get_payment_proofs.php',
    { transaction_id: transaction?.transaction_id ?? 0 },
    { enabled: !isNew && !!transaction }
  );

  // New-transaction state
  const [selectedFee, setSelectedFee] = useState<number | null>(null);
  const [selectedMembers, setSelectedMembers] = useState<Set<number>>(new Set());
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);

  // Payment state
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('cash');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [paying, setPaying] = useState(false);
  const [voidReason, setVoidReason] = useState('');
  const [requestingVoid, setRequestingVoid] = useState(false);

  useEffect(() => {
    if (transaction) setAmount(String(Math.max(0, num(transaction.balance))));
  }, [transaction?.transaction_id]);

  const toggleMember = (memberId: number) => {
    setSelectedMembers((previous) => {
      const next = new Set(previous);
      if (next.has(memberId)) next.delete(memberId);
      else next.add(memberId);
      return next;
    });
  };

  const create = async () => {
    const fee = feeRequirements.find((item) => item.requirement_id === selectedFee);
    if (!fee) {
      toast.error('Choose a fee requirement.');
      return;
    }
    if (selectedMembers.size === 0) {
      toast.error('Select at least one member.');
      return;
    }
    setCreating(true);
    try {
      const response = await apiPost<CreateResponse>('/add_transaction.php', {
        user_ids: Array.from(selectedMembers),
        requirement_ids: [fee.requirement_id],
        fee_description: fee.title,
      });
      const first = response.created_ids?.[0] || response.existing_ids?.[0];
      toast.success(`${response.created_ids?.length ?? 0} obligation(s) created.`);
      transactions.reload();
      if (first) router.replace({ pathname: '/transaction/[id]', params: { id: String(first) } });
      else router.back();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not create the obligations.');
    } finally {
      setCreating(false);
    }
  };

  const recordPayment = async () => {
    if (!transaction) return;
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      toast.error('Enter a positive payment amount.');
      return;
    }
    if (value > num(transaction.balance) + 0.001) {
      toast.error('The payment exceeds the remaining balance.');
      return;
    }
    setPaying(true);
    try {
      const idempotency = `mob_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
      await apiPost('/record_payment.php', {
        transaction_id: transaction.transaction_id,
        amount: value,
        payment_method: method,
        reference: reference.trim(),
        note: note.trim(),
        idempotency_key: idempotency,
      });
      toast.success('Payment recorded.');
      setReference('');
      setNote('');
      transactions.reload();
      payments.reload();
      proofs.reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not record the payment.');
    } finally {
      setPaying(false);
    }
  };

  const review = async (proof: PaymentProof, status: 'verified' | 'rejected') => {
    try {
      await apiPost('/review_payment_proof.php', { proof_id: proof.proof_id, status });
      toast.success(`Receipt ${status}.`);
      proofs.reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not review the receipt.');
    }
  };

  const requestVoid = async () => {
    if (!transaction) return;
    if (!voidReason.trim()) {
      toast.error('Explain why this obligation should be voided.');
      return;
    }
    setRequestingVoid(true);
    try {
      await apiPost('/add_deletion_request.php', { type: 'transaction', target_id: transaction.transaction_id, reason: voidReason.trim() });
      toast.success('Void request submitted for adviser approval.');
      setVoidReason('');
      transactions.reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not submit the request.');
    } finally {
      setRequestingVoid(false);
    }
  };

  if (isNew) {
    if (requirements.loading && !requirements.data) return <LoadingView label="Loading fees…" />;
    if (members.loading && !members.data) return <LoadingView label="Loading members…" />;
    if (requirements.error && !requirements.data) return <ErrorView message={requirements.error} onRetry={requirements.reload} />;

    const fee = feeRequirements.find((item) => item.requirement_id === selectedFee);
    const visibleMembers = (members.data ?? []).filter((member) => {
      const needle = search.trim().toLowerCase();
      return !needle || fullName(member).toLowerCase().includes(needle) || member.school_id.toLowerCase().includes(needle);
    });
    const total = fee ? num(fee.amount_due) * selectedMembers.size : 0;

    return (
      <Screen>
        <AppHeader title="New transaction" subtitle="Create fee obligations" back onBack={() => router.back()} />

        <SectionTitle title="1. Choose a fee" />
        {feeRequirements.length === 0 ? (
          <EmptyState
            icon="cash-outline"
            title="No fee requirements"
            message="Create a fee requirement first, then bill members here."
            actionLabel="Create fee"
            onAction={() => router.push({ pathname: '/requirement/[id]', params: { id: 'new' } })}
          />
        ) : null}
        {feeRequirements.map((item) => {
          const active = selectedFee === item.requirement_id;
          return (
            <Pressable key={item.requirement_id} onPress={() => setSelectedFee(item.requirement_id)} style={({ pressed }) => [pressed && { opacity: 0.8 }]}>
              <Card style={[styles.feeOption, active && styles.feeOptionActive]}>
                <View style={[styles.radio, active && styles.radioActive]}>
                  {active ? <Ionicons name="checkmark" size={13} color="#FFFFFF" /> : null}
                </View>
                <View style={styles.flex}>
                  <Text style={styles.feeTitle}>{item.title}</Text>
                  <Text style={styles.feeMeta}>Due {formatDate(item.end_datetime)} · {money(item.amount_due)} each</Text>
                </View>
                <Badge label={item.status} size="sm" />
              </Card>
            </Pressable>
          );
        })}

        {feeRequirements.length > 0 ? (
          <>
            <SectionTitle
              title={`2. Choose members (${selectedMembers.size})`}
              action={selectedMembers.size === (members.data ?? []).length ? 'Clear all' : 'Select all'}
              onAction={() => {
                if (selectedMembers.size === (members.data ?? []).length) setSelectedMembers(new Set());
                else setSelectedMembers(new Set((members.data ?? []).map((member) => member.user_id)));
              }}
            />
            <SearchBar value={search} onChangeText={setSearch} placeholder="Search members" />
            {visibleMembers.map((member) => {
              const checked = selectedMembers.has(member.user_id);
              return (
                <Pressable key={member.user_id} onPress={() => toggleMember(member.user_id)}>
                  <Card style={[styles.memberRow, checked && styles.memberRowActive]}>
                    <View style={[styles.checkbox, checked && styles.checkboxActive]}>
                      {checked ? <Ionicons name="checkmark" size={13} color="#FFFFFF" /> : null}
                    </View>
                    <View style={styles.flex}>
                      <Text style={styles.memberName}>{fullName(member)}</Text>
                      <Text style={styles.memberMeta}>{member.school_id} · {member.course || '—'}</Text>
                    </View>
                    <Badge label={member.role} size="sm" />
                  </Card>
                </Pressable>
              );
            })}

            <Card style={styles.summary}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Fee</Text>
                <Text style={styles.summaryValue} numberOfLines={2}>{fee?.title || 'Select a fee'}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Members</Text>
                <Text style={styles.summaryValue}>{selectedMembers.size}</Text>
              </View>
              <Divider />
              <View style={styles.summaryRow}>
                <Text style={styles.summaryTotalLabel}>Total to bill</Text>
                <Text style={styles.summaryTotal}>{money(total)}</Text>
              </View>
            </Card>

            <Button title={creating ? 'Creating…' : `Create ${selectedMembers.size || ''} obligation${selectedMembers.size === 1 ? '' : 's'}`} icon="add-circle-outline" onPress={create} loading={creating} disabled={!fee || selectedMembers.size === 0} />
          </>
        ) : null}
      </Screen>
    );
  }

  if (transactions.loading && !transactions.data) return <LoadingView label="Loading transaction…" />;
  if (transactions.error && !transactions.data) return <ErrorView message={transactions.error} onRetry={transactions.reload} />;
  if (!transaction) {
    return (
      <Screen>
        <AppHeader title="Transaction" back onBack={() => router.back()} />
        <EmptyState icon="receipt-outline" title="Transaction not found" message="It may have been voided or belongs to another club." />
      </Screen>
    );
  }

  const due = num(transaction.amount_due);
  const paid = num(transaction.amount_paid);
  const balance = Math.max(0, num(transaction.balance));
  const ratio = due > 0 ? paid / due : 0;
  const memberName = memberNames.get(transaction.user_id) || `User #${transaction.user_id}`;
  const feeTitle = feeTitles.get(transaction.requirement_id) || transaction.description || 'Fee';

  return (
    <Screen refreshing={transactions.refreshing || payments.refreshing || proofs.refreshing} onRefresh={() => { transactions.refresh(); payments.refresh(); proofs.refresh(); }}>
      <AppHeader title={`Transaction #${transaction.transaction_id}`} subtitle={feeTitle} back onBack={() => router.back()} right={<Badge label={transaction.payment_status} />} />

      <Card style={styles.hero}>
        <Text style={styles.heroLabel}>BALANCE</Text>
        <Text style={styles.heroValue}>{money(balance)}</Text>
        <Text style={styles.heroSub}>of {money(due)} · paid {money(paid)}</Text>
        <View style={{ marginTop: spacing.md }}><ProgressBar value={ratio} color={balance > 0 ? colors.accent : colors.primary} /></View>
        <View style={styles.heroFooter}>
          <Text style={styles.heroFootText}>{memberName}</Text>
          <Text style={styles.heroFootText}>Due {formatDate(transaction.due_date)}</Text>
        </View>
      </Card>

      <Button title="Open member profile" icon="person-outline" variant="ghost" compact onPress={() => router.push({ pathname: '/member/[id]', params: { id: String(transaction.user_id) } })} style={{ marginBottom: spacing.sm }} />

      {transaction.is_voided ? (
        <Card style={styles.notice}><Text style={styles.noticeText}>This obligation is voided and cannot receive payments.</Text></Card>
      ) : null}

      {transaction.pending_request_id ? (
        <Card style={styles.notice}>
          <Ionicons name="time-outline" size={16} color={colors.warning} />
          <Text style={styles.noticeText}>A void request is waiting for adviser approval.</Text>
        </Card>
      ) : null}

      {!transaction.is_voided && balance > 0 ? (
        <>
          <SectionTitle title="Record a payment" />
          <Card style={styles.form}>
            <Input label="AMOUNT (₱)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder={String(balance)} />
            <Text style={styles.fieldLabel}>METHOD</Text>
            <View style={styles.chips}>
              {METHODS.map((option) => (
                <Pressable key={option} onPress={() => setMethod(option)} style={[styles.chip, method === option && styles.chipActive]}>
                  <Text style={[styles.chipText, method === option && styles.chipTextActive]}>{option}</Text>
                </Pressable>
              ))}
            </View>
            <Input label="REFERENCE NUMBER" value={reference} onChangeText={setReference} placeholder="Optional" />
            <Input label="NOTE" value={note} onChangeText={setNote} placeholder="Optional" />
            <Button title={paying ? 'Recording…' : `Record ${money(Number(amount) || 0)} payment`} icon="cash-outline" onPress={recordPayment} loading={paying} />
          </Card>
        </>
      ) : null}

      <SectionTitle title={`Receipts (${(proofs.data ?? []).length})`} />
      {(proofs.data ?? []).map((proof) => {
        const uri = resolveAsset(proof.file_path);
        return (
          <Card key={proof.proof_id} style={styles.proof}>
            {uri ? <Image source={{ uri }} style={styles.thumb} /> : <View style={styles.thumb} />}
            <View style={styles.flex}>
              <Text style={styles.proofName}>{proof.user_fname} {proof.user_lname}</Text>
              <Text style={styles.proofMeta}>{formatDateTime(proof.created_at)}</Text>
              {proof.note ? <Text style={styles.proofMeta} numberOfLines={2}>{proof.note}</Text> : null}
              <View style={styles.proofActions}>
                <Badge label={proof.status} size="sm" />
                {proof.status === 'pending' ? (
                  <>
                    <Pressable onPress={() => review(proof, 'verified')} style={styles.miniBtn}><Text style={styles.miniText}>Verify</Text></Pressable>
                    <Pressable onPress={() => review(proof, 'rejected')} style={[styles.miniBtn, styles.miniDanger]}><Text style={[styles.miniText, { color: colors.danger }]}>Reject</Text></Pressable>
                  </>
                ) : null}
              </View>
            </View>
          </Card>
        );
      })}
      {(proofs.data ?? []).length === 0 ? <Text style={styles.muted}>No receipt uploaded.</Text> : null}

      <SectionTitle title="Payment history" />
      {(payments.data ?? []).map((payment) => (
        <Card key={payment.payment_id} style={styles.payment}>
          <View style={styles.flex}>
            <Text style={styles.paymentAmount}>{money(payment.amount)}</Text>
            <Text style={styles.paymentMeta}>{payment.payment_method} · {formatDateTime(payment.payment_date)}</Text>
            {payment.reference_number ? <Text style={styles.paymentMeta}>Ref {payment.reference_number}</Text> : null}
            {payment.recorded_by_name ? <Text style={styles.paymentMeta}>By {payment.recorded_by_name}</Text> : null}
          </View>
          {payment.is_voided ? <Badge label="voided" size="sm" /> : null}
        </Card>
      ))}
      {(payments.data ?? []).length === 0 ? <Text style={styles.muted}>No payments yet.</Text> : null}

      {!transaction.is_voided && !transaction.pending_request_id ? (
        <>
          <SectionTitle title="Void this obligation" />
          <Card style={styles.danger}>
            <Text style={styles.dangerText}>Voiding is reviewed by the adviser. The transaction stays in the audit log.</Text>
            <Input label="REASON" value={voidReason} onChangeText={setVoidReason} multiline containerStyle={{ marginTop: spacing.sm }} />
            <Button title={requestingVoid ? 'Submitting…' : 'Request void'} icon="close-circle-outline" variant="danger" onPress={requestVoid} loading={requestingVoid} />
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    feeOption: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, marginBottom: spacing.sm },
    feeOptionActive: { borderColor: colors.primaryMid, backgroundColor: colors.primarySoft },
    radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
    radioActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    feeTitle: { fontSize: 13, fontWeight: '800', color: colors.text },
    feeMeta: { fontSize: 10.5, color: colors.muted, marginTop: 2 },
    memberRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, marginBottom: spacing.sm },
    memberRowActive: { borderColor: colors.primaryMid, backgroundColor: colors.primarySoft },
    checkbox: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
    checkboxActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    memberName: { fontSize: 12.5, fontWeight: '700', color: colors.text },
    memberMeta: { fontSize: 10, color: colors.muted, marginTop: 1 },
    summary: { padding: spacing.lg, marginTop: spacing.sm, marginBottom: spacing.md, gap: spacing.sm },
    summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md },
    summaryLabel: { fontSize: 11.5, color: colors.muted, fontWeight: '600' },
    summaryValue: { fontSize: 12.5, color: colors.text, fontWeight: '700', flex: 1, textAlign: 'right' },
    summaryTotalLabel: { fontSize: 13, color: colors.text, fontWeight: '800' },
    summaryTotal: { fontSize: 20, color: colors.primaryMid, fontWeight: '900' },
    hero: { padding: spacing.lg, gap: 2 },
    heroLabel: { fontSize: 10, fontWeight: '800', color: colors.muted, letterSpacing: 1 },
    heroValue: { fontSize: 32, fontWeight: '900', color: colors.text, letterSpacing: -1 },
    heroSub: { fontSize: 12, color: colors.muted, fontWeight: '600' },
    heroFooter: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm },
    heroFootText: { fontSize: 10.5, color: colors.muted },
    notice: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center', padding: spacing.md, marginTop: spacing.sm, backgroundColor: colors.warningSoft, borderColor: colors.warning },
    noticeText: { flex: 1, fontSize: 11, color: colors.warning, fontWeight: '600', lineHeight: 16 },
    form: { padding: spacing.lg },
    fieldLabel: { fontSize: 12, fontWeight: '700', color: colors.textSoft, marginBottom: 6 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
    chip: { paddingHorizontal: spacing.md, height: 36, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.input, justifyContent: 'center' },
    chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    chipText: { fontSize: 11.5, fontWeight: '700', color: colors.textSoft },
    chipTextActive: { color: '#FFFFFF' },
    proof: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, padding: spacing.md, marginBottom: spacing.sm },
    thumb: { width: 58, height: 58, borderRadius: radius.sm, backgroundColor: colors.input },
    proofName: { fontSize: 12.5, fontWeight: '700', color: colors.text },
    proofMeta: { fontSize: 10, color: colors.muted, marginTop: 1 },
    proofActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm, flexWrap: 'wrap' },
    miniBtn: { paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.sm, backgroundColor: colors.primarySoft },
    miniDanger: { backgroundColor: colors.dangerSoft },
    miniText: { fontSize: 10.5, fontWeight: '800', color: colors.primaryMid },
    muted: { fontSize: 11.5, color: colors.muted },
    payment: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, marginBottom: spacing.sm },
    paymentAmount: { fontSize: 15, fontWeight: '800', color: colors.primaryMid },
    paymentMeta: { fontSize: 10.5, color: colors.muted, marginTop: 1 },
    danger: { padding: spacing.lg, borderColor: colors.danger },
    dangerText: { fontSize: 11, color: colors.muted, lineHeight: 16 },
  });
