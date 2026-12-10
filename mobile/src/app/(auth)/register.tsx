import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppHeader, Button, Card, Input, Screen, Select } from '@/components/ui';
import { apiPost, apiRequest } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/lib/toast';
import { type Palette, radius, spacing, useTheme, useThemedStyles } from '@/lib/theme';

const COURSES = [
  'BS in Information Technology',
  'BS in Information System',
  'BS in Computer Engineering',
  'BS in Electronics and Communication Engineering',
  'BTV Teacher Education',
  'BS in Industrial Technology',
];
const YEARS = ['1', '2', '3', '4'];
const SECTIONS = ['A', 'B', 'C', 'D'];

interface InviteInfo {
  valid: boolean;
  role?: string;
  club_id?: number;
  club_name?: string;
  target_school_id?: string | null;
  target_email?: string | null;
  error?: string;
}

export default function RegisterScreen() {
  const params = useLocalSearchParams<{ invite?: string }>();
  const { signIn } = useAuth();
  const toast = useToast();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);

  const [token, setToken] = useState(typeof params.invite === 'string' ? params.invite : '');
  const [invite, setInvite] = useState<InviteInfo | null>(null);
  const [checking, setChecking] = useState(false);
  const [schoolId, setSchoolId] = useState('');
  const [fname, setFname] = useState('');
  const [mname, setMname] = useState('');
  const [lname, setLname] = useState('');
  const [email, setEmail] = useState('');
  const [course, setCourse] = useState('');
  const [year, setYear] = useState('');
  const [section, setSection] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validate = useCallback(async (value: string) => {
    if (!value.trim()) return;
    setChecking(true);
    setError(null);
    try {
      const result = await apiRequest<InviteInfo>(`/validate_invite.php?token=${encodeURIComponent(value.trim())}`, { auth: false });
      setInvite(result);
      if (result.valid) {
        setSchoolId((previous) => previous || result.target_school_id || '');
        setEmail((previous) => previous || result.target_email || '');
      }
    } catch (err) {
      setInvite({ valid: false, error: err instanceof Error ? err.message : 'Invite could not be validated.' });
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    if (typeof params.invite === 'string' && params.invite) void validate(params.invite);
  }, [params.invite, validate]);

  const submit = async () => {
    if (!invite?.valid) {
      setError('Validate your invitation first.');
      return;
    }
    if (!schoolId.trim() || !fname.trim() || !lname.trim() || !email.trim() || !course.trim() || !year.trim() || !section.trim()) {
      setError('Complete all required fields.');
      return;
    }
    if (password.length < 8) {
      setError('Use at least 8 characters for your password.');
      return;
    }
    if (password !== confirm) {
      setError('The passwords do not match.');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await apiPost(
        '/register.php',
        {
          invite_token: token.trim(),
          school_id: schoolId.trim(),
          fname: fname.trim(),
          mname: mname.trim(),
          lname: lname.trim(),
          email: email.trim(),
          course: course.trim(),
          year: year.trim(),
          section: section.trim(),
          password,
        },
        { auth: false }
      );
      await signIn(schoolId.trim(), password);
      toast.success('Account created. Welcome to IMSCCA.');
      router.replace('/(tabs)/home');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <AppHeader title="Create account" subtitle="Invitation required" back onBack={() => router.back()} />

      {!invite?.valid ? (
        <Card style={{ marginBottom: spacing.lg }}>
          <Text style={styles.cardTitle}>Enter your invite code</Text>
          <Text style={styles.cardText}>
            An officer or adviser creates a one-time invite from the mobile app or web system. Paste the token or open the
            invitation link.
          </Text>
          <Input
            label="INVITE TOKEN"
            value={token}
            onChangeText={setToken}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="Paste the invite token"
            containerStyle={{ marginTop: spacing.md }}
          />
          <Button title={checking ? 'Checking…' : 'Validate invite'} onPress={() => validate(token)} loading={checking} variant="secondary" />
        </Card>
      ) : (
        <Card style={{ marginBottom: spacing.lg }}>
          <View style={styles.inviteHeader}>
            <View style={styles.inviteIcon}>
              <Ionicons name="shield-checkmark" size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{invite.club_name || 'IMSCCA'}</Text>
              <Text style={styles.cardText}>Valid {invite.role || 'member'} invitation</Text>
            </View>
            <Pressable onPress={() => { setInvite(null); setToken(''); }}>
              <Text style={styles.change}>Change</Text>
            </Pressable>
          </View>
        </Card>
      )}

      {invite?.valid ? (
        <>
          <Input label="SCHOOL ID *" value={schoolId} onChangeText={setSchoolId} autoCapitalize="characters" autoCorrect={false} />
          <View style={styles.twoCol}>
            <Input label="FIRST NAME *" value={fname} onChangeText={setFname} containerStyle={styles.flex} />
            <Input label="M.I." value={mname} onChangeText={setMname} maxLength={1} containerStyle={{ width: 64 }} />
          </View>
          <Input label="LAST NAME *" value={lname} onChangeText={setLname} />
          <Input label="EMAIL *" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
          <Select label="COURSE *" value={course} options={COURSES} onChange={setCourse} placeholder="Select your course" />
          <View style={styles.twoCol}>
            <Select label="YEAR *" value={year} options={YEARS} onChange={setYear} placeholder="Year" containerStyle={styles.flex} />
            <Select label="SECTION *" value={section} options={SECTIONS} onChange={setSection} placeholder="Section" containerStyle={styles.flex} />
          </View>
          <Input
            label="PASSWORD *"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            right={
              <Pressable onPress={() => setShowPassword((value) => !value)} hitSlop={10} accessibilityRole="button" accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}>
                <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} />
              </Pressable>
            }
          />
          <Input
            label="CONFIRM PASSWORD *"
            value={confirm}
            onChangeText={setConfirm}
            secureTextEntry={!showConfirm}
            autoCapitalize="none"
            right={
              <Pressable onPress={() => setShowConfirm((value) => !value)} hitSlop={10} accessibilityRole="button" accessibilityLabel={showConfirm ? 'Hide password' : 'Show password'}>
                <Ionicons name={showConfirm ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} />
              </Pressable>
            }
          />

          {error ? (
            <View style={styles.error}>
              <Ionicons name="alert-circle" size={15} color={colors.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Button title={busy ? 'Creating account…' : 'Create account'} onPress={submit} loading={busy} icon="person-add-outline" />
        </>
      ) : null}

      {invite && !invite.valid ? (
        <View style={styles.error}>
          <Ionicons name="alert-circle" size={15} color={colors.danger} />
          <Text style={styles.errorText}>{invite.error || 'This invitation is not valid.'}</Text>
        </View>
      ) : null}

      <Text style={styles.footnote}>
        Invitations are single-use and expire after 7 days. Your School ID and email must match the invitation exactly.
      </Text>
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    cardTitle: { fontSize: 15, fontWeight: '800', color: colors.text },
    cardText: { fontSize: 12, color: colors.muted, lineHeight: 18, marginTop: 3 },
    inviteHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    inviteIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
    change: { fontSize: 12, fontWeight: '700', color: colors.primaryMid },
    twoCol: { flexDirection: 'row', gap: spacing.sm },
    flex: { flex: 1 },
    error: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.dangerSoft,
      padding: spacing.sm,
      borderRadius: radius.sm,
      marginBottom: spacing.md,
    },
    errorText: { flex: 1, fontSize: 12, color: colors.danger, fontWeight: '600' },
    footnote: { fontSize: 11, color: colors.muted, lineHeight: 17, marginTop: spacing.lg, textAlign: 'center' },
  });
