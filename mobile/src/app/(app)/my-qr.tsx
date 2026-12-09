import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, Share, StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { AppHeader, Button, Card, ErrorView, LoadingView, Screen } from '@/components/ui';
import { apiPost } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDateTime, fullName } from '@/lib/format';
import { type Palette, radius, spacing, useTheme, useThemedStyles } from '@/lib/theme';
import { useToast } from '@/lib/toast';
import type { QrInfo } from '@/lib/types';
import { useApiQuery } from '@/lib/useApi';

export default function MyQrScreen() {
  const params = useLocalSearchParams<{ user_id?: string }>();
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const targetId = Number(params.user_id) || user?.user_id;
  const viewingOther = !!targetId && targetId !== user?.user_id;

  const qr = useApiQuery<QrInfo>(
    `qr-${targetId}`,
    '/generate_qr_code.php',
    targetId ? { user_id: targetId } : undefined,
    { enabled: !!targetId }
  );
  const [busy, setBusy] = useState(false);

  const displayName = useMemo(() => {
    if (!viewingOther) return fullName(user);
    const info = qr.data?.user;
    return info ? `${info.user_fname} ${info.user_lname}` : 'Member';
  }, [qr.data?.user, user, viewingOther]);

  const regenerate = () => {
    Alert.alert(
      'Regenerate QR code?',
      'The current QR code will stop working immediately. Only do this if the old code was shared or lost.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Regenerate',
          style: 'destructive',
          onPress: async () => {
            setBusy(true);
            try {
              await apiPost('/generate_qr_code.php', { user_id: targetId, regenerate: true });
              qr.reload();
              toast.success('A new QR code is ready.');
            } catch (error) {
              toast.error(error instanceof Error ? error.message : 'Could not regenerate the QR code.');
            } finally {
              setBusy(false);
            }
          },
        },
      ]
    );
  };

  const share = async () => {
    if (!qr.data) return;
    try {
      await Share.share({
        message: `IMSCCA check-in code for ${displayName} (${viewingOther ? 'member' : user?.school_id}): ${qr.data.qr_code_data}`,
      });
    } catch {
      // Sharing is optional.
    }
  };

  if (qr.loading && !qr.data) return <LoadingView label="Preparing your QR code…" />;
  if (qr.error && !qr.data) return <ErrorView message={qr.error} onRetry={qr.reload} />;

  return (
    <Screen>
      <AppHeader
        title="My QR code"
        subtitle={viewingOther ? `Viewing ${displayName}` : 'Show this to an officer at check-in'}
        back
        onBack={() => router.back()}
      />

      <Card style={styles.qrCard}>
        <View style={styles.qrInner}>
          {qr.data ? (
            <QRCode
              value={qr.data.qr_code_data}
              size={216}
              color="#072112"
              backgroundColor="#FFFFFF"
              ecl="M"
            />
          ) : null}
        </View>
        <Text style={styles.name}>{displayName}</Text>
        <Text style={styles.school}>{viewingOther ? 'IMSCCA member' : user?.school_id}</Text>
        <View style={styles.live}>
          <View style={styles.dot} />
          <Text style={styles.liveText}>Active check-in code</Text>
        </View>
        <Text style={styles.generated}>Generated {formatDateTime(qr.data?.generated_at)}</Text>
      </Card>

      <Card style={styles.instructions}>
        <Text style={styles.instrTitle}>How check-in works</Text>
        <Instruction n={1} text="Open this screen at the event entrance." />
        <Instruction n={2} text="An officer scans the QR code with the IMSCCA scanner." />
        <Instruction n={3} text="The officer selects the event and time slot, then saves your attendance." />
      </Card>

      <View style={styles.actions}>
        <Button title="Share code" icon="share-outline" variant="secondary" onPress={share} style={styles.flex} />
        <Button title={busy ? 'Working…' : 'Regenerate'} icon="refresh-outline" variant="ghost" onPress={regenerate} loading={busy} style={styles.flex} />
      </View>

      <Card style={styles.raw}>
        <Text style={styles.rawLabel}>RAW CODE (manual entry)</Text>
        <Text selectable style={styles.rawValue}>{qr.data?.qr_code_data}</Text>
      </Card>

      <View style={styles.warning}>
        <Ionicons name="shield-checkmark-outline" size={16} color={colors.warning} />
        <Text style={styles.warningText}>
          Treat this code like your student ID. Anyone who has it can be checked in as you.
        </Text>
      </View>

      {isAdmin && !viewingOther ? (
        <Text style={styles.adminHint}>Officers use More → QR Scanner to scan member codes.</Text>
      ) : null}
    </Screen>
  );
}

function Instruction({ n, text }: { n: number; text: string }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.instruction}>
      <View style={styles.step}><Text style={styles.stepText}>{n}</Text></View>
      <Text style={styles.instrText}>{text}</Text>
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    qrCard: { alignItems: 'center', paddingVertical: spacing.xl, paddingHorizontal: spacing.lg },
    qrInner: { padding: spacing.md, backgroundColor: '#FFFFFF', borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
    name: { fontSize: 19, fontWeight: '900', color: colors.text, marginTop: spacing.md },
    school: { fontSize: 12, color: colors.muted, marginTop: 2 },
    live: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: spacing.sm },
    dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.primaryMid },
    liveText: { fontSize: 10.5, color: colors.primaryMid, fontWeight: '800' },
    generated: { fontSize: 10, color: colors.muted, marginTop: spacing.sm },
    instructions: { marginTop: spacing.md, padding: spacing.lg },
    instrTitle: { fontSize: 14, fontWeight: '800', color: colors.text, marginBottom: spacing.sm },
    instruction: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', marginTop: spacing.sm },
    step: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
    stepText: { fontSize: 11, fontWeight: '800', color: colors.primaryMid },
    instrText: { flex: 1, fontSize: 11.5, color: colors.textSoft, lineHeight: 18 },
    actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
    raw: { marginTop: spacing.md, padding: spacing.md },
    rawLabel: { fontSize: 9.5, fontWeight: '800', color: colors.muted, letterSpacing: 0.8 },
    rawValue: { fontSize: 11, color: colors.textSoft, marginTop: 4, fontFamily: 'monospace' },
    warning: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', marginTop: spacing.lg },
    warningText: { flex: 1, fontSize: 10.5, color: colors.warning, lineHeight: 16 },
    adminHint: { fontSize: 10, color: colors.muted, textAlign: 'center', marginTop: spacing.md },
  });
