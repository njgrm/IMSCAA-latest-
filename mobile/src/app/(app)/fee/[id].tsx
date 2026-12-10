import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Badge,
  Button,
  Card,
  Divider,
  EmptyState,
  ErrorView,
  Input,
  KeyValue,
  LoadingView,
  ProgressBar,
  Screen,
  SectionTitle,
} from '@/components/ui';
import { apiPost, resolveAsset } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDate, formatDateTime, money, num, relativeFromNow } from '@/lib/format';
import { type Palette, radius, spacing, useTheme, useThemedStyles } from '@/lib/theme';
import { useToast } from '@/lib/toast';
import type { PaymentProof, Requirement, Transaction, TransactionPayment } from '@/lib/types';
import { useApiQuery } from '@/lib/useApi';

interface PickedImage {
  uri: string;
  base64: string;
  mime: string;
}

export default function FeeDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = Number(params.id);
  const { isAdmin, user } = useAuth();
  const toast = useToast();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);

  const requirements = useApiQuery<Requirement[]>('requirements', '/get_requirement.php', { type: 'fee' });
  const transactions = useApiQuery<Transaction[]>('transactions', '/get_transaction.php', { type: 'fee' });

  const requirement = useMemo(
    () => (requirements.data ?? []).find((item) => item.requirement_id === id),
    [requirements.data, id]
  );
  const transaction = useMemo(
    () => (transactions.data ?? []).find((item) => item.requirement_id === id && item.user_id === user?.user_id) ??
      (isAdmin ? (transactions.data ?? []).find((item) => item.requirement_id === id) : undefined),
    [transactions.data, id, isAdmin, user?.user_id]
  );

  const payments = useApiQuery<TransactionPayment[]>(
    `payments-${transaction?.transaction_id ?? 'none'}`,
    '/get_transaction_payments.php',
    { transaction_id: transaction?.transaction_id ?? 0 },
    { enabled: !!transaction }
  );
  const proofs = useApiQuery<PaymentProof[]>(
    `proofs-${transaction?.transaction_id ?? 'none'}`,
    '/get_payment_proofs.php',
    { transaction_id: transaction?.transaction_id ?? 0 },
    { enabled: !!transaction }
  );

  const [image, setImage] = useState<PickedImage | null>(null);
  const [note, setNote] = useState('');
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  const due = num(transaction?.amount_due ?? requirement?.amount_due);
  const paid = num(transaction?.amount_paid);
  const balance = Math.max(0, num(transaction?.balance ?? due - paid));
  const status = transaction?.payment_status ?? 'unpaid';
  const ratio = due > 0 ? paid / due : 0;

  const pick = async (source: 'camera' | 'library') => {
    try {
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          toast.error('Camera permission is needed to photograph a receipt.');
          return;
        }
      }
      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.35, base64: true })
          : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.35, base64: true, allowsMultipleSelection: false });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      if (!asset.base64) {
        toast.error('The selected image could not be read. Try another photo.');
        return;
      }
      setImage({ uri: asset.uri, base64: asset.base64, mime: asset.mimeType || 'image/jpeg' });
    } catch {
      toast.error('Could not open the image picker.');
    }
  };

  const submitProof = async () => {
    if (!transaction) return;
    if (!image) {
      toast.error('Attach a photo of your receipt first.');
      return;
    }
    setUploading(true);
    try {
      await apiPost('/upload_payment_proof.php', {
        transaction_id: transaction.transaction_id,
        note: note.trim(),
        image_base64: `data:${image.mime};base64,${image.base64}`,
      });
      toast.success('Receipt uploaded. An officer will review it.');
      setImage(null);
      setNote('');
      proofs.reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  if (requirements.loading && !requirements.data) return <LoadingView label="Loading fee…" />;
  if (requirements.error && !requirements.data) return <ErrorView message={requirements.error} onRetry={requirements.reload} />;
  if (!requirement) {
    return (
      <Screen>
        <AppHeader title="Fee" back onBack={() => router.back()} />
        <EmptyState icon="wallet-outline" title="Fee not found" message="It may have been removed or belongs to another club." />
      </Screen>
    );
  }

  return (
    <Screen refreshing={requirements.refreshing || transactions.refreshing || proofs.refreshing} onRefresh={() => { requirements.refresh(); transactions.refresh(); proofs.refresh(); payments.refresh(); }}>
      <AppHeader title="Fee details" subtitle={requirement.title} back onBack={() => router.back()} right={<Badge label={status} />} />

      <Card style={styles.hero}>
        <Text style={styles.heroLabel}>BALANCE</Text>
        <Text style={styles.heroValue}>{money(balance)}</Text>
        <Text style={styles.heroSub}>of {money(due)} · paid {money(paid)}</Text>
        <View style={styles.progress}><ProgressBar value={ratio} color={balance > 0 ? colors.accent : colors.primary} /></View>
        <View style={styles.heroFooter}>
          <Text style={styles.heroFootText}>Due {formatDate(requirement.end_datetime)}</Text>
          <Text style={styles.heroFootRel}>{relativeFromNow(requirement.end_datetime)}</Text>
        </View>
      </Card>

      <Card style={styles.section}>
        <Text style={styles.description}>{requirement.description}</Text>
        <Divider />
        <KeyValue label="Fee" value={requirement.title} icon="receipt-outline" />
        <KeyValue label="Amount" value={money(due)} icon="cash-outline" />
        <KeyValue label="Due date" value={formatDate(requirement.end_datetime)} icon="calendar-outline" />
        {transaction ? <KeyValue label="Billed" value={formatDate(transaction.date)} icon="time-outline" /> : null}
        {transaction?.payment_method ? <KeyValue label="Last method" value={transaction.payment_method} icon="card-outline" /> : null}
      </Card>

      {!transaction ? (
        <Card style={styles.notice}>
          <Ionicons name="information-circle-outline" size={18} color={colors.warning} />
          <Text style={styles.noticeText}>You have not been billed for this fee yet. Ask the treasurer to create your obligation.</Text>
        </Card>
      ) : null}

      {!isAdmin && transaction ? (
        <>
          <SectionTitle title="Pay / upload proof" />
          <Card style={styles.section}>
            <Text style={styles.helpText}>
              Pay at the treasurer office or via GCash, then attach a clear photo of the receipt. Uploading proof does not
              mark the fee as paid — an officer verifies it and records the payment.
            </Text>

            {image ? (
              <View style={styles.previewWrap}>
                <Image source={{ uri: image.uri }} style={styles.preview} resizeMode="cover" />
                <Pressable onPress={() => setImage(null)} style={styles.remove}>
                  <Ionicons name="close" size={16} color="#FFFFFF" />
                </Pressable>
              </View>
            ) : null}

            <View style={styles.pickRow}>
              <Button title="Take photo" icon="camera-outline" variant="secondary" compact onPress={() => pick('camera')} style={styles.flex} />
              <Button title="Choose image" icon="image-outline" variant="ghost" compact onPress={() => pick('library')} style={styles.flex} />
            </View>

            <Input
              label="NOTE (OPTIONAL)"
              value={note}
              onChangeText={setNote}
              placeholder="e.g. GCash reference 123456789"
              maxLength={500}
              containerStyle={{ marginTop: spacing.md, marginBottom: spacing.sm }}
            />
            <Button title={uploading ? 'Uploading…' : 'Upload receipt'} icon="cloud-upload-outline" onPress={submitProof} loading={uploading} disabled={!image} />
          </Card>
        </>
      ) : null}

      <SectionTitle title={`Receipts (${(proofs.data ?? []).length})`} />
      {(proofs.data ?? []).map((proof) => {
        const uri = resolveAsset(proof.file_path);
        return (
          <Card key={proof.proof_id} style={styles.proof} onPress={() => uri && setPreview(uri)}>
            {uri ? <Image source={{ uri }} style={styles.thumb} resizeMode="cover" /> : <View style={styles.thumb} />}
            <View style={styles.flex}>
              <Text style={styles.proofTitle} numberOfLines={2}>{proof.user_fname} {proof.user_lname}</Text>
              <Text style={styles.proofMeta} numberOfLines={2}>{formatDateTime(proof.created_at)}</Text>
              {proof.note ? <Text style={styles.proofNote} numberOfLines={2}>{proof.note}</Text> : null}
              {proof.review_note ? <Text style={styles.proofNote} numberOfLines={2}>Review: {proof.review_note}</Text> : null}
            </View>
            <Badge label={proof.status} size="sm" />
          </Card>
        );
      })}
      {(proofs.data ?? []).length === 0 ? <Text style={styles.muted}>No receipt uploaded yet.</Text> : null}

      <SectionTitle title="Payment history" />
      {(payments.data ?? []).map((payment) => (
        <Card key={payment.payment_id} style={styles.payment}>
          <View style={styles.flex}>
            <Text style={styles.paymentAmount}>{money(payment.amount)}</Text>
            <Text style={styles.paymentMeta}>
              {payment.payment_method} · {formatDateTime(payment.payment_date)}
              {payment.reference_number ? ` · ${payment.reference_number}` : ''}
            </Text>
            {payment.recorded_by_name ? <Text style={styles.paymentMeta}>Recorded by {payment.recorded_by_name}</Text> : null}
          </View>
          {payment.is_voided ? <Badge label="voided" size="sm" /> : null}
        </Card>
      ))}
      {(payments.data ?? []).length === 0 ? <Text style={styles.muted}>No payments recorded yet.</Text> : null}

      <Text style={styles.footer}>Receipts are stored on the IMSCCA server and visible to club officers.</Text>

      <Modal visible={!!preview} transparent animationType="fade" onRequestClose={() => setPreview(null)}>
        <Pressable style={styles.modal} onPress={() => setPreview(null)}>
          {preview ? <Image source={{ uri: preview }} style={styles.modalImage} resizeMode="contain" /> : null}
          <View style={styles.modalClose}><Ionicons name="close" size={22} color="#FFFFFF" /></View>
        </Pressable>
      </Modal>
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    hero: { padding: spacing.lg, gap: 2 },
    heroLabel: { fontSize: 10, fontWeight: '800', color: colors.muted, letterSpacing: 1 },
    heroValue: { fontSize: 34, fontWeight: '900', color: colors.text, letterSpacing: -1.2 },
    heroSub: { fontSize: 12, color: colors.muted, fontWeight: '600' },
    progress: { marginTop: spacing.md },
    heroFooter: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm },
    heroFootText: { fontSize: 10.5, color: colors.muted },
    heroFootRel: { fontSize: 10.5, color: colors.primaryMid, fontWeight: '800' },
    section: { marginTop: spacing.md, padding: spacing.lg },
    description: { fontSize: 13, color: colors.textSoft, lineHeight: 20 },
    notice: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', padding: spacing.md, marginTop: spacing.md },
    noticeText: { flex: 1, fontSize: 11, color: colors.warning, lineHeight: 16, fontWeight: '600' },
    helpText: { fontSize: 11.5, color: colors.muted, lineHeight: 17, marginBottom: spacing.md },
    pickRow: { flexDirection: 'row', gap: spacing.sm },
    previewWrap: { marginBottom: spacing.md },
    preview: { width: '100%', height: 170, borderRadius: radius.md, backgroundColor: colors.input },
    remove: {
      position: 'absolute',
      top: 8,
      right: 8,
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: 'rgba(0,0,0,0.65)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    proof: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, marginBottom: spacing.sm },
    thumb: { width: 54, height: 54, borderRadius: radius.sm, backgroundColor: colors.input },
    proofTitle: { fontSize: 12.5, fontWeight: '700', color: colors.text },
    proofMeta: { fontSize: 10, color: colors.muted, marginTop: 2 },
    proofNote: { fontSize: 10, color: colors.textSoft, marginTop: 1, fontStyle: 'italic' },
    muted: { fontSize: 12, color: colors.muted },
    payment: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, marginBottom: spacing.sm },
    paymentAmount: { fontSize: 15, fontWeight: '800', color: colors.primaryMid },
    paymentMeta: { fontSize: 10.5, color: colors.muted, marginTop: 1 },
    footer: { fontSize: 10, color: colors.muted, textAlign: 'center', marginTop: spacing.lg },
    modal: { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', alignItems: 'center', justifyContent: 'center' },
    modalImage: { width: '100%', height: '80%' },
    modalClose: { position: 'absolute', top: 48, right: 20, width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  });
