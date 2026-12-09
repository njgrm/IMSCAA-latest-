import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Avatar,
  Badge,
  Button,
  Card,
  ErrorView,
  Input,
  LoadingView,
  Screen,
  SectionTitle,
} from '@/components/ui';
import { apiDelete, apiPost } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { fullName, titleCase } from '@/lib/format';
import { type Palette, radius, spacing, useTheme, useThemedStyles } from '@/lib/theme';
import { useToast } from '@/lib/toast';
import type { Member } from '@/lib/types';
import { useApiQuery } from '@/lib/useApi';

const ROLES = ['member', 'officer', 'president'] as const;

export default function MemberDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = Number(params.id);
  const { role: actorRole } = useAuth();
  const toast = useToast();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const members = useApiQuery<Member[]>('members', '/get_user.php');
  const member = useMemo(() => (members.data ?? []).find((item) => item.user_id === id), [members.data, id]);

  const [fname, setFname] = useState('');
  const [mname, setMname] = useState('');
  const [lname, setLname] = useState('');
  const [schoolId, setSchoolId] = useState('');
  const [email, setEmail] = useState('');
  const [course, setCourse] = useState('');
  const [year, setYear] = useState('');
  const [section, setSection] = useState('');
  const [role, setRole] = useState('member');
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState('');
  const [requesting, setRequesting] = useState(false);

  useEffect(() => {
    if (!member) return;
    setFname(member.user_fname);
    setMname(member.user_mname || '');
    setLname(member.user_lname);
    setSchoolId(member.school_id);
    setEmail(member.email || '');
    setCourse(member.course || '');
    setYear(String(member.year || ''));
    setSection(member.section || '');
    setRole(member.role.toLowerCase());
  }, [member]);

  const isTargetMember = (member?.role || '').toLowerCase() === 'member';
  const canEdit = actorRole === 'adviser' || isTargetMember;

  const save = async () => {
    if (!member) return;
    if (!fname.trim() || !lname.trim() || !schoolId.trim() || !email.trim()) {
      toast.error('Name, School ID, and email are required.');
      return;
    }
    setBusy(true);
    try {
      await apiPost('/update_user.php', {
        user_id: member.user_id,
        fname: fname.trim(),
        mname: mname.trim(),
        lname: lname.trim(),
        school_id: schoolId.trim(),
        email: email.trim(),
        role: canEdit && actorRole === 'adviser' ? role : member.role.toLowerCase(),
        course: course.trim(),
        year: year.trim(),
        section: section.trim(),
        avatar: member.avatar || '',
      });
      toast.success('Member profile updated.');
      members.reload();
      router.back();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save the member.');
    } finally {
      setBusy(false);
    }
  };

  const requestDeletion = async () => {
    if (!member) return;
    if (!reason.trim()) {
      toast.error('A reason is required for the approval request.');
      return;
    }
    setRequesting(true);
    try {
      await apiPost('/add_deletion_request.php', { type: 'user', target_id: member.user_id, reason: reason.trim() });
      toast.success('Deletion request submitted for adviser approval.');
      setReason('');
      members.reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not submit the request.');
    } finally {
      setRequesting(false);
    }
  };

  const deleteDirectly = () => {
    if (!member) return;
    Alert.alert('Delete member', `Permanently delete ${fullName(member)} and their transactions? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await apiDelete('/delete_user.php', { user_id: member.user_id });
            toast.success('Member deleted.');
            router.back();
          } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Could not delete the member.');
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  if (members.loading && !members.data) return <LoadingView label="Loading member…" />;
  if (members.error && !members.data) return <ErrorView message={members.error} onRetry={members.reload} />;
  if (!member) {
    return (
      <Screen>
        <AppHeader title="Member" back onBack={() => router.back()} />
        <Text style={styles.muted}>Member not found in this club.</Text>
      </Screen>
    );
  }

  return (
    <Screen>
      <AppHeader title="Member profile" subtitle={member.school_id} back onBack={() => router.back()} right={<Badge label={member.role} />} />

      <Card style={styles.identity}>
        <Avatar name={fullName(member)} size={56} />
        <View style={styles.flex}>
          <Text style={styles.name}>{fullName(member)}</Text>
          <Text style={styles.meta}>{member.email}</Text>
          <Text style={styles.meta}>{member.course || 'No course'} {member.year ? `· Year ${member.year}` : ''} {member.section ? `· ${member.section}` : ''}</Text>
        </View>
      </Card>

      <Button title="View member QR code" icon="qr-code-outline" variant="secondary" onPress={() => router.push({ pathname: '/my-qr', params: { user_id: String(member.user_id) } })} style={{ marginBottom: spacing.md }} />

      {!canEdit ? (
        <Card style={styles.notice}>
          <Ionicons name="lock-closed-outline" size={17} color={colors.warning} />
          <Text style={styles.noticeText}>Only an adviser can modify a privileged account. You can still submit a deletion request.</Text>
        </Card>
      ) : null}

      <SectionTitle title="Profile details" />
      <View style={styles.twoCol}>
        <Input label="FIRST NAME *" value={fname} onChangeText={setFname} editable={canEdit} containerStyle={styles.flex} />
        <Input label="M.I." value={mname} onChangeText={setMname} editable={canEdit} maxLength={1} containerStyle={{ width: 64 }} />
      </View>
      <Input label="LAST NAME *" value={lname} onChangeText={setLname} editable={canEdit} />
      <Input label="SCHOOL ID *" value={schoolId} onChangeText={setSchoolId} editable={canEdit} autoCapitalize="characters" />
      <Input label="EMAIL *" value={email} onChangeText={setEmail} editable={canEdit} autoCapitalize="none" keyboardType="email-address" />
      <Input label="COURSE" value={course} onChangeText={setCourse} editable={canEdit} />
      <View style={styles.twoCol}>
        <Input label="YEAR" value={year} onChangeText={setYear} editable={canEdit} keyboardType="number-pad" containerStyle={styles.flex} />
        <Input label="SECTION" value={section} onChangeText={setSection} editable={canEdit} autoCapitalize="characters" containerStyle={styles.flex} />
      </View>

      {actorRole === 'adviser' ? (
        <>
          <Text style={styles.fieldLabel}>ROLE</Text>
          <View style={styles.roleRow}>
            {ROLES.map((option) => (
              <Pressable key={option} onPress={() => setRole(option)} style={[styles.roleChip, role === option && styles.roleChipActive]}>
                <Text style={[styles.roleText, role === option && styles.roleTextActive]}>{titleCase(option)}</Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}

      {canEdit ? (
        <Button title={busy ? 'Saving…' : 'Save changes'} icon="checkmark-outline" onPress={save} loading={busy} style={{ marginTop: spacing.sm }} />
      ) : null}

      <SectionTitle title="Danger zone" />
      {actorRole === 'adviser' ? (
        <Card style={styles.danger}>
          <Text style={styles.dangerTitle}>Delete account directly</Text>
          <Text style={styles.dangerText}>Advisers can delete a member and their transactions immediately. This cannot be undone.</Text>
          <Button title="Delete member" icon="trash-outline" variant="danger" onPress={deleteDirectly} style={{ marginTop: spacing.sm }} />
        </Card>
      ) : (
        <Card style={styles.danger}>
          <Text style={styles.dangerTitle}>Request account deletion</Text>
          <Input
            label="REASON"
            value={reason}
            onChangeText={setReason}
            placeholder="Explain why this account should be removed"
            multiline
            containerStyle={{ marginTop: spacing.sm }}
          />
          <Button title={requesting ? 'Submitting…' : 'Submit request'} icon="paper-plane-outline" variant="danger" onPress={requestDeletion} loading={requesting} />
        </Card>
      )}
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    twoCol: { flexDirection: 'row', gap: spacing.sm },
    identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, marginBottom: spacing.md },
    name: { fontSize: 17, fontWeight: '900', color: colors.text },
    meta: { fontSize: 11, color: colors.muted, marginTop: 2 },
    muted: { fontSize: 12, color: colors.muted },
    notice: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', padding: spacing.md, marginBottom: spacing.md },
    noticeText: { flex: 1, fontSize: 11, color: colors.warning, lineHeight: 16, fontWeight: '600' },
    fieldLabel: { fontSize: 12, fontWeight: '700', color: colors.textSoft, marginBottom: 6 },
    roleRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
    roleChip: { flex: 1, height: 40, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.input },
    roleChipActive: { backgroundColor: colors.primarySoft, borderColor: colors.primaryMid },
    roleText: { fontSize: 12, fontWeight: '700', color: colors.muted },
    roleTextActive: { color: colors.primaryMid },
    danger: { padding: spacing.lg, borderColor: colors.danger },
    dangerTitle: { fontSize: 13, fontWeight: '800', color: colors.danger },
    dangerText: { fontSize: 11, color: colors.muted, lineHeight: 16, marginTop: 3 },
  });
