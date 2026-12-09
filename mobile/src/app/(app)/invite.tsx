import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';
import { AppHeader, Button, Card, Input, Screen, SectionTitle } from '@/components/ui';
import { apiPost } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { type Palette, radius, spacing, useTheme, useThemedStyles } from '@/lib/theme';
import { useToast } from '@/lib/toast';

interface InviteResponse {
  success: boolean;
  invite_id: number;
  link: string;
  expiry: string;
}

export default function InviteScreen() {
  const toast = useToast();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [schoolId, setSchoolId] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [invite, setInvite] = useState<InviteResponse | null>(null);

  const create = async () => {
    if (!schoolId.trim() || !email.trim()) {
      toast.error('Enter the member’s School ID and email.');
      return;
    }
    setBusy(true);
    try {
      const result = await apiPost<InviteResponse>('/create_member_invite.php', {
        school_id: schoolId.trim(),
        email: email.trim(),
      });
      setInvite(result);
      toast.success('Invite created.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not create the invite.');
    } finally {
      setBusy(false);
    }
  };

  const token = invite?.link?.split('invite=')[1] ?? '';

  const share = async () => {
    if (!invite) return;
    await Share.share({
      message:
        `IMSCCA member invitation\n\n` +
        `School ID: ${schoolId.trim()}\n` +
        `Email: ${email.trim()}\n` +
        `Invite token: ${token}\n\n` +
        `Open the IMSCCA mobile app, choose "I have an invite code", and paste the token. ` +
        `It expires on ${formatDate(invite.expiry)}.`,
    });
  };

  return (
    <Screen>
      <AppHeader title="Invite a member" subtitle="One-time, identity-bound registration link" back onBack={() => router.back()} />

      <Card style={styles.info}>
        <View style={styles.icon}><Ionicons name="person-add-outline" size={22} color={colors.primary} /></View>
        <Text style={styles.infoText}>
          The invite only works for the School ID and email entered here. The member creates their own password; no shared
          passwords are issued.
        </Text>
      </Card>

      <Input label="SCHOOL ID *" value={schoolId} onChangeText={setSchoolId} autoCapitalize="characters" placeholder="e.g. 2026-0007" />
      <Input label="EMAIL *" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="member@school.edu" />

      <Button title={busy ? 'Creating…' : 'Create invite'} icon="paper-plane-outline" onPress={create} loading={busy} />

      {invite ? (
        <>
          <SectionTitle title="Invitation ready" />
          <Card style={styles.result}>
            <View style={styles.successRow}>
              <View style={styles.successIcon}><Ionicons name="checkmark" size={18} color={colors.white} /></View>
              <Text style={styles.successText}>Send this token to the member.</Text>
            </View>
            <Text style={styles.tokenLabel}>INVITE TOKEN</Text>
            <Text selectable style={styles.token}>{token}</Text>
            <Text style={styles.expiry}>Expires {formatDate(invite.expiry)}</Text>
            <Button title="Share invitation" icon="share-outline" variant="secondary" onPress={share} style={{ marginTop: spacing.md }} />
          </Card>

          <Card style={styles.steps}>
            <Text style={styles.stepsTitle}>What the member does</Text>
            <Step n={1} text="Installs the IMSCCA APK." />
            <Step n={2} text="Taps “I have an invite code” on the sign-in screen." />
            <Step n={3} text="Pastes the token and completes the identity details." />
            <Step n={4} text="Signs in with their School ID and new password." />
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

function Step({ n, text }: { n: number; text: string }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.step}>
      <View style={styles.stepNum}><Text style={styles.stepNumText}>{n}</Text></View>
      <Text style={styles.stepText}>{text}</Text>
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    info: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start', padding: spacing.lg, marginBottom: spacing.lg },
    icon: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
    infoText: { flex: 1, fontSize: 11.5, color: colors.textSoft, lineHeight: 17 },
    result: { padding: spacing.lg },
    successRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
    successIcon: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
    successText: { fontSize: 13, fontWeight: '800', color: colors.text },
    tokenLabel: { fontSize: 9.5, fontWeight: '800', color: colors.muted, letterSpacing: 0.8 },
    token: { fontSize: 13, color: colors.primaryMid, fontFamily: 'monospace', backgroundColor: colors.cardAlt, padding: spacing.sm, borderRadius: radius.sm, marginTop: 4 },
    expiry: { fontSize: 10.5, color: colors.muted, marginTop: spacing.sm },
    steps: { padding: spacing.lg, marginTop: spacing.md },
    stepsTitle: { fontSize: 13, fontWeight: '800', color: colors.text, marginBottom: spacing.sm },
    step: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', marginTop: spacing.sm },
    stepNum: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
    stepNumText: { fontSize: 11, fontWeight: '800', color: colors.primaryMid },
    stepText: { flex: 1, fontSize: 11.5, color: colors.textSoft, lineHeight: 17 },
  });
