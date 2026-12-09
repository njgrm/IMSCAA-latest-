import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Input } from '@/components/ui';
import { getApiBase, normalizeBase, pingServer, setApiBase } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/lib/toast';
import { colors, radius, spacing } from '@/lib/theme';

const DEMO_ACCOUNTS = [
  { label: 'Adviser', school: 'ADV-0001', password: 'Admin123!' },
  { label: 'President', school: 'PRES-0001', password: 'Officer123!' },
  { label: 'Member', school: '2024-0001', password: 'Member123!' },
];

export default function LoginScreen() {
  const { signIn } = useAuth();
  const toast = useToast();
  const [schoolId, setSchoolId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [serverOpen, setServerOpen] = useState(false);
  const [serverUrl, setServerUrl] = useState(getApiBase());
  const [testing, setTesting] = useState(false);
  const [testMessage, setTestMessage] = useState<string | null>(null);

  const onSubmit = async () => {
    if (!schoolId.trim() || !password) {
      setError('Enter your School ID and password.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await signIn(schoolId, password);
      toast.success('Welcome back to IMSCCA.');
      router.replace('/(tabs)/home');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  const onTest = async () => {
    setTesting(true);
    setTestMessage(null);
    const result = await pingServer(serverUrl);
    setTestMessage(`${result.ok ? '✓' : '✕'} ${result.message} (${result.latencyMs} ms)`);
    setTesting(false);
  };

  const onSaveServer = async () => {
    const saved = await setApiBase(serverUrl);
    setServerUrl(saved);
    toast.success('Server address saved.');
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <LinearGradient colors={[colors.primaryDeep, colors.primaryDark, colors.primary]} style={StyleSheet.absoluteFill} />
      <SafeAreaView edges={['top']} style={styles.safe}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={styles.hero}>
              <View style={styles.logo}>
                <Text style={styles.logoText}>I</Text>
              </View>
              <Text style={styles.brand}>IMSCCA</Text>
              <Text style={styles.tagline}>Club operations, in your pocket</Text>
            </View>

            <View style={styles.sheet}>
              <Text style={styles.sheetTitle}>Sign in</Text>
              <Text style={styles.sheetSubtitle}>Use the same School ID and password as the web system.</Text>

              <Input
                label="SCHOOL ID"
                value={schoolId}
                onChangeText={setSchoolId}
                placeholder="e.g. 2024-0001"
                autoCapitalize="characters"
                autoCorrect={false}
                returnKeyType="next"
              />
              <Input
                label="PASSWORD"
                value={password}
                onChangeText={setPassword}
                placeholder="Your password"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="go"
                onSubmitEditing={onSubmit}
                right={
                  <Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={10}>
                    <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} />
                  </Pressable>
                }
              />

              {error ? (
                <View style={styles.error}>
                  <Ionicons name="alert-circle" size={15} color={colors.danger} />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              <Button title={busy ? 'Signing in…' : 'Sign in'} onPress={onSubmit} loading={busy} icon="log-in-outline" style={{ marginTop: 4 }} />

              <View style={styles.links}>
                <Pressable onPress={() => router.push('/(auth)/register')} hitSlop={8}>
                  <Text style={styles.link}>I have an invite code</Text>
                </Pressable>
                <Pressable onPress={() => setServerOpen((v) => !v)} hitSlop={8}>
                  <Text style={styles.linkMuted}>Server settings</Text>
                </Pressable>
              </View>

              {serverOpen ? (
                <View style={styles.serverBox}>
                  <Text style={styles.serverHint}>
                    The phone and this PC must be on the same Wi-Fi. Use the PC's LAN address.
                  </Text>
                  <Input
                    label="API BASE URL"
                    value={serverUrl}
                    onChangeText={setServerUrl}
                    autoCapitalize="none"
                    autoCorrect={false}
                    placeholder="http://192.168.1.10/my-app-server"
                    containerStyle={{ marginBottom: spacing.sm }}
                  />
                  <View style={styles.serverActions}>
                    <Button title={testing ? 'Testing…' : 'Test'} variant="ghost" compact onPress={onTest} loading={testing} style={styles.flex} />
                    <Button title="Save" variant="secondary" compact onPress={onSaveServer} style={styles.flex} />
                  </View>
                  {testing ? <ActivityIndicator color={colors.primary} style={{ marginTop: 8 }} /> : null}
                  {testMessage ? (
                    <Text style={[styles.testMessage, testMessage.startsWith('✓') ? styles.testOk : styles.testBad]}>{testMessage}</Text>
                  ) : null}
                  <Text style={styles.serverCurrent}>Current: {normalizeBase(serverUrl)}</Text>
                </View>
              ) : null}

              <View style={styles.demo}>
                <Text style={styles.demoTitle}>DEMO ACCOUNTS</Text>
                <Text style={styles.demoHint}>Tap an account to fill the form.</Text>
                <View style={styles.demoRow}>
                  {DEMO_ACCOUNTS.map((account) => (
                    <Pressable
                      key={account.school}
                      onPress={() => {
                        setSchoolId(account.school);
                        setPassword(account.password);
                        setError(null);
                      }}
                      style={({ pressed }) => [styles.demoChip, pressed && { opacity: 0.7 }]}
                    >
                      <Text style={styles.demoChipLabel}>{account.label}</Text>
                      <Text style={styles.demoChipId}>{account.school}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </View>

            <Text style={styles.footer}>IMSCCA Mobile · React Native + Expo · APK build</Text>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.primaryDark },
  safe: { flex: 1 },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingBottom: spacing.xl },
  hero: { alignItems: 'center', paddingTop: spacing.xxl, paddingBottom: spacing.xl },
  logo: {
    width: 66,
    height: 66,
    borderRadius: 21,
    backgroundColor: colors.primaryMid,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  logoText: { fontSize: 36, fontWeight: '900', color: colors.primaryDeep },
  brand: { fontSize: 32, fontWeight: '900', color: colors.white, letterSpacing: 2 },
  tagline: { fontSize: 12.5, color: '#B9E6CC', fontWeight: '600', marginTop: 4 },
  sheet: {
    flex: 1,
    backgroundColor: colors.bg,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: spacing.xl,
    paddingTop: spacing.xl,
    gap: 2,
  },
  sheetTitle: { fontSize: 24, fontWeight: '800', color: colors.text, letterSpacing: -0.4 },
  sheetSubtitle: { fontSize: 12.5, color: colors.muted, marginBottom: spacing.lg, lineHeight: 18 },
  error: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.dangerSoft,
    padding: spacing.sm,
    borderRadius: radius.sm,
    marginBottom: spacing.sm,
  },
  errorText: { flex: 1, fontSize: 12, color: colors.danger, fontWeight: '600' },
  links: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.md },
  link: { fontSize: 12.5, fontWeight: '700', color: colors.primary },
  linkMuted: { fontSize: 12.5, fontWeight: '600', color: colors.muted },
  serverBox: {
    marginTop: spacing.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  serverHint: { fontSize: 11.5, color: colors.muted, lineHeight: 17, marginBottom: spacing.sm },
  serverActions: { flexDirection: 'row', gap: spacing.sm },
  testMessage: { fontSize: 11.5, fontWeight: '700', marginTop: spacing.sm },
  testOk: { color: colors.primary },
  testBad: { color: colors.danger },
  serverCurrent: { fontSize: 10, color: colors.muted, marginTop: 6 },
  demo: { marginTop: spacing.xl, backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
  demoTitle: { fontSize: 10, fontWeight: '800', color: colors.muted, letterSpacing: 0.8 },
  demoHint: { fontSize: 11, color: colors.muted, marginTop: 2, marginBottom: spacing.sm },
  demoRow: { flexDirection: 'row', gap: spacing.sm },
  demoChip: { flex: 1, backgroundColor: colors.primarySoft, borderRadius: radius.sm, paddingVertical: spacing.sm, alignItems: 'center' },
  demoChipLabel: { fontSize: 11, fontWeight: '800', color: colors.primaryDark },
  demoChipId: { fontSize: 9, color: colors.primary, marginTop: 1 },
  footer: { textAlign: 'center', fontSize: 10, color: colors.muted, marginTop: spacing.lg },
});
