import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandMark, Button, Input, ThemeToggle, Wordmark } from '@/components/ui';
import { getApiBase, normalizeBase, pingServer, setApiBase } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { type Palette, radius, spacing, useTheme, useThemedStyles } from '@/lib/theme';
import { useToast } from '@/lib/toast';

const LOGO_LIGHT = require('../../../assets/brand/logo.png');
const LOGO_DARK = require('../../../assets/brand/logo-dark.png');

const DEMO_ACCOUNTS = [
  { label: 'Adviser', school: 'ADV-0001', password: 'Admin123!' },
  { label: 'President', school: 'PRES-0001', password: 'Officer123!' },
  { label: 'Member', school: '2024-0001', password: 'Member123!' },
];

export default function LoginScreen() {
  const { signIn } = useAuth();
  const toast = useToast();
  const { colors, isDark } = useTheme();
  const styles = useThemedStyles(makeStyles);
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
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <LinearGradient
        colors={isDark ? ['#0B1220', '#111827', '#12262F'] : ['#F9FAFB', '#F0FDF4', '#DCFCE7']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.7, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.glow, isDark ? styles.glowDark : styles.glowLight]} />

      <SafeAreaView edges={['top']} style={styles.safe}>
        <View style={styles.topBar}>
          <View style={styles.brand}>
            <BrandMark size={34} />
            <Wordmark size={19} />
          </View>
          <ThemeToggle />
        </View>

        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={styles.hero}>
              <Image source={isDark ? LOGO_DARK : LOGO_LIGHT} style={styles.logo} resizeMode="contain" />
              <Text style={styles.title}>Log In</Text>
              <Text style={styles.subtitle}>Create. Curate. Automate.</Text>
            </View>

            <View style={styles.card}>
              <Input
                label="School ID"
                value={schoolId}
                onChangeText={setSchoolId}
                placeholder="Enter School ID"
                autoCapitalize="characters"
                autoCorrect={false}
                returnKeyType="next"
              />
              <Input
                label="Password"
                value={password}
                onChangeText={setPassword}
                placeholder="Enter password"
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

              <Button title={busy ? 'Signing in…' : 'Log In'} onPress={onSubmit} loading={busy} style={styles.loginButton} />

              <Pressable onPress={() => router.push('/(auth)/register')} hitSlop={8} style={styles.signup}>
                <Text style={styles.signupText}>
                  Don&apos;t have an account yet? <Text style={styles.signupLink}>Sign Up</Text>
                </Text>
              </Pressable>

              <View style={styles.divider} />

              <Pressable onPress={() => setServerOpen((v) => !v)} hitSlop={8} style={styles.serverToggle}>
                <Ionicons name="server-outline" size={15} color={colors.muted} />
                <Text style={styles.serverToggleText}>Server settings</Text>
                <Ionicons name={serverOpen ? 'chevron-up' : 'chevron-down'} size={14} color={colors.muted} />
              </Pressable>

              {serverOpen ? (
                <View style={styles.serverBox}>
                  <Text style={styles.serverHint}>
                    The phone and this PC must be on the same Wi-Fi. Use the PC&apos;s LAN address.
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
                  {testing ? <ActivityIndicator color={colors.primaryMid} style={{ marginTop: 8 }} /> : null}
                  {testMessage ? (
                    <Text style={[styles.testMessage, testMessage.startsWith('✓') ? styles.testOk : styles.testBad]}>{testMessage}</Text>
                  ) : null}
                  <Text style={styles.serverCurrent}>Current: {normalizeBase(serverUrl)}</Text>
                </View>
              ) : null}
            </View>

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

            <Text style={styles.footer}>IMSCCA Mobile · React Native + Expo · APK build</Text>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    safe: { flex: 1 },
    flex: { flex: 1 },
    glow: {
      position: 'absolute',
      width: 420,
      height: 420,
      borderRadius: 210,
      opacity: 0.22,
    },
    glowDark: { backgroundColor: '#2E9B63', right: -160, top: 60 },
    glowLight: { backgroundColor: '#3FBF7F', right: -180, top: 40 },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.sm,
      paddingBottom: spacing.sm,
    },
    brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    scroll: { flexGrow: 1, paddingHorizontal: spacing.xl, paddingBottom: spacing.xxl },
    hero: { alignItems: 'center', paddingTop: spacing.md, paddingBottom: spacing.lg },
    logo: { width: 170, height: 170 },
    title: { fontSize: 36, fontWeight: '900', color: colors.primaryMid, letterSpacing: -0.8, marginTop: -6 },
    subtitle: { fontSize: 14, color: colors.muted, fontWeight: '600', marginTop: 4, letterSpacing: 0.2 },
    card: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.lg,
      padding: spacing.xl,
      width: '100%',
      maxWidth: 520,
      alignSelf: 'center',
    },
    loginButton: { marginTop: spacing.sm },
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
    signup: { alignItems: 'center', marginTop: spacing.lg },
    signupText: { fontSize: 12.5, color: colors.muted, textAlign: 'center' },
    signupLink: { color: colors.primaryMid, fontWeight: '700' },
    divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.lg },
    serverToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
    serverToggleText: { fontSize: 12, color: colors.muted, fontWeight: '600' },
    serverBox: {
      marginTop: spacing.md,
      backgroundColor: colors.cardAlt,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      padding: spacing.md,
    },
    serverHint: { fontSize: 11.5, color: colors.muted, lineHeight: 17, marginBottom: spacing.sm },
    serverActions: { flexDirection: 'row', gap: spacing.sm },
    testMessage: { fontSize: 11.5, fontWeight: '700', marginTop: spacing.sm },
    testOk: { color: colors.primaryMid },
    testBad: { color: colors.danger },
    serverCurrent: { fontSize: 10, color: colors.muted, marginTop: 6 },
    demo: {
      marginTop: spacing.lg,
      backgroundColor: colors.card,
      borderRadius: radius.md,
      padding: spacing.md,
      borderWidth: 1,
      borderColor: colors.border,
      width: '100%',
      maxWidth: 520,
      alignSelf: 'center',
    },
    demoTitle: { fontSize: 10, fontWeight: '800', color: colors.muted, letterSpacing: 0.8 },
    demoHint: { fontSize: 11, color: colors.muted, marginTop: 2, marginBottom: spacing.sm },
    demoRow: { flexDirection: 'row', gap: spacing.sm },
    demoChip: { flex: 1, backgroundColor: colors.primarySoft, borderRadius: radius.sm, paddingVertical: spacing.sm, alignItems: 'center' },
    demoChipLabel: { fontSize: 11, fontWeight: '800', color: colors.primaryMid },
    demoChipId: { fontSize: 9, color: colors.muted, marginTop: 1 },
    footer: { textAlign: 'center', fontSize: 10, color: colors.muted, marginTop: spacing.xl },
  });
