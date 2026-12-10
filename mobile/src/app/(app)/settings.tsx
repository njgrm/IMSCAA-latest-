import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Badge,
  Button,
  Card,
  Divider,
  Input,
  Screen,
  SectionTitle,
  Segmented,
} from '@/components/ui';
import { DEFAULT_API_URL, getApiBase, pingServer, setApiBase } from '@/lib/api';
import { APP_ABOUT_LINE } from '@/lib/appInfo';
import { useAuth } from '@/lib/auth';
import { cancelAllReminders, scheduledReminderCount, sendTestNotification } from '@/lib/notifications';
import { clearCache } from '@/lib/storage';
import { type Palette, radius, spacing, useTheme, useThemedStyles } from '@/lib/theme';
import { useToast } from '@/lib/toast';

export default function SettingsScreen() {
  const toast = useToast();
  const { signOut, user } = useAuth();
  const { colors, mode, setMode } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [url, setUrl] = useState(getApiBase());
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [permission, setPermission] = useState('checking');
  const [scheduled, setScheduled] = useState(0);

  const refreshNotifications = async () => {
    const status = await Notifications.getPermissionsAsync();
    setPermission(status.granted ? 'granted' : status.status);
    setScheduled(await scheduledReminderCount());
  };

  useEffect(() => {
    void refreshNotifications();
  }, []);

  const test = async () => {
    setTesting(true);
    setTestResult(null);
    const result = await pingServer(url);
    setTestResult(`${result.ok ? '✓' : '✕'} ${result.message} · ${result.latencyMs} ms`);
    setTesting(false);
  };

  const save = async () => {
    const saved = await setApiBase(url);
    setUrl(saved);
    setTestResult(null);
    toast.success('Server address saved. Screens will reload.');
  };

  const reset = async () => {
    await setApiBase(DEFAULT_API_URL);
    setUrl(DEFAULT_API_URL);
    toast.info('Restored the build-time server address.');
  };

  const clear = () => {
    Alert.alert('Clear cached data', 'Offline copies of screens will be removed. Your account stays signed in.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        onPress: async () => {
          await clearCache();
          toast.success('Cached data cleared.');
        },
      },
    ]);
  };

  const logout = () => {
    Alert.alert('Sign out', 'Sign out of IMSCCA on this device?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void signOut() },
    ]);
  };

  return (
    <Screen>
      <AppHeader title="Settings" subtitle="Appearance, connection, notifications" back onBack={() => router.back()} />

      <SectionTitle title="Appearance" />
      <Card style={styles.card}>
        <Text style={styles.help}>Use the same light and dark themes as the web app. The sun/moon button on the dashboard switches the whole app instantly.</Text>
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { label: 'Dark', value: 'dark' },
            { label: 'Light', value: 'light' },
            { label: 'System', value: 'system' },
          ]}
        />
      </Card>

      <SectionTitle title="Backend connection" />
      <Card style={styles.card}>
        <Text style={styles.help}>
          The phone must reach this URL over Wi-Fi. In XAMPP, the backend is deployed to htdocs/my-app-server. Use the PC's
          LAN address, not localhost.
        </Text>
        <Input label="API BASE URL" value={url} onChangeText={setUrl} autoCapitalize="none" autoCorrect={false} placeholder={DEFAULT_API_URL} />
        <View style={styles.rowActions}>
          <Button title={testing ? 'Testing…' : 'Test connection'} variant="ghost" compact onPress={test} loading={testing} style={styles.flex} />
          <Button title="Save" variant="secondary" compact onPress={save} style={styles.flex} />
        </View>
        {testResult ? (
          <Text style={[styles.testResult, testResult.startsWith('✓') ? styles.ok : styles.bad]}>{testResult}</Text>
        ) : null}
        <Pressable onPress={reset} style={{ marginTop: spacing.sm }}>
          <Text style={styles.link}>Reset to build default ({DEFAULT_API_URL})</Text>
        </Pressable>
      </Card>

      <SectionTitle title="Notifications" />
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.label}>Permission</Text>
          <Badge label={permission === 'granted' ? 'granted' : permission} />
        </View>
        <View style={styles.rowBetween}>
          <Text style={styles.label}>Scheduled reminders</Text>
          <Text style={styles.value}>{scheduled}</Text>
        </View>
        <Divider />
        <View style={styles.rowActions}>
          <Button title="Send test" icon="notifications-outline" variant="secondary" compact onPress={async () => {
            const ok = await sendTestNotification();
            toast[ok ? 'success' : 'error'](ok ? 'Test notification sent.' : 'Enable notifications in Android settings first.');
            await refreshNotifications();
          }} style={styles.flex} />
          <Button title="Clear reminders" icon="trash-outline" variant="ghost" compact onPress={async () => {
            await cancelAllReminders();
            await refreshNotifications();
            toast.info('Scheduled reminders cleared.');
          }} style={styles.flex} />
        </View>
        <Button title="Manage reminders" variant="ghost" compact onPress={() => router.push('/notifications')} style={{ marginTop: spacing.sm }} />
      </Card>

      <SectionTitle title="Storage & account" />
      <Card style={styles.card}>
        <SettingRow icon="cloud-offline-outline" label="Clear cached data" hint="Remove offline screen copies" onPress={clear} />
        <Divider />
        <SettingRow icon="person-outline" label="Signed in as" hint={`${user?.school_id} · ${user?.role}`} onPress={() => router.push(user?.role?.toLowerCase() === 'member' ? '/profile' : '/more')} />
        <Divider />
        <SettingRow icon="help-circle-outline" label="Help & about" hint="Features and troubleshooting" onPress={() => router.push('/help')} />
      </Card>

      <Button title="Sign out" icon="log-out-outline" variant="danger" onPress={logout} style={{ marginTop: spacing.lg }} />

      <Card style={[styles.card, { marginTop: spacing.lg }]}>
        <Text style={styles.aboutTitle}>IMSCCA Mobile</Text>
        <Text style={styles.about}>{APP_ABOUT_LINE}</Text>
        <Text style={styles.about}>Android APK · built locally</Text>
      </Card>
    </Screen>
  );
}

function SettingRow({
  icon,
  label,
  hint,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  hint: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.setting, pressed && { opacity: 0.7 }]}>
      <View style={styles.settingIcon}><Ionicons name={icon} size={17} color={colors.primary} /></View>
      <View style={styles.flex}>
        <Text style={styles.settingLabel}>{label}</Text>
        <Text style={styles.settingHint}>{hint}</Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={colors.border} />
    </Pressable>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    card: { padding: spacing.lg },
    help: { fontSize: 11, color: colors.muted, lineHeight: 16, marginBottom: spacing.md },
    rowActions: { flexDirection: 'row', gap: spacing.sm },
    testResult: { fontSize: 11, fontWeight: '700', marginTop: spacing.sm },
    ok: { color: colors.primaryMid },
    bad: { color: colors.danger },
    link: { fontSize: 10.5, color: colors.muted, textDecorationLine: 'underline' },
    rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
    label: { fontSize: 12, color: colors.muted, fontWeight: '600' },
    value: { fontSize: 13, color: colors.text, fontWeight: '800' },
    setting: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
    settingIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
    settingLabel: { fontSize: 12.5, fontWeight: '700', color: colors.text },
    settingHint: { fontSize: 10, color: colors.muted, marginTop: 1 },
    aboutTitle: { fontSize: 13, fontWeight: '800', color: colors.text },
    about: { fontSize: 10.5, color: colors.muted, marginTop: 2 },
  });
