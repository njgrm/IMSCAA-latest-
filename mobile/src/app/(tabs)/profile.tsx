import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppHeader, Avatar, Badge, Card, Divider, Screen } from '@/components/ui';
import { APP_VERSION, APP_VERSION_LABEL } from '@/lib/appInfo';
import { useAuth } from '@/lib/auth';
import { fullName, titleCase } from '@/lib/format';
import { type Palette, radius, spacing, useTheme, useThemedStyles } from '@/lib/theme';

export default function ProfileScreen() {
  const { user, role, signOut } = useAuth();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);

  const confirmLogout = () => {
    Alert.alert('Sign out', 'Are you sure you want to sign out of IMSCCA?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void signOut() },
    ]);
  };

  return (
    <Screen>
      <AppHeader large title="Profile" subtitle="Account and app settings" />

      <Card style={styles.identity}>
        <Avatar name={fullName(user)} size={64} />
        <Text style={styles.name}>{fullName(user)}</Text>
        <Text style={styles.school}>{user?.school_id} · {user?.email}</Text>
        <View style={styles.badges}>
          <Badge label={role || 'member'} />
          <Badge label={user?.club_name || 'IMSCCA'} />
        </View>
      </Card>

      <Card style={styles.details}>
        <Row label="Course" value={user?.course || '—'} icon="school-outline" />
        <Divider />
        <Row label="Year / Section" value={`${user?.year || '—'}${user?.section ? ` · ${user.section}` : ''}`} icon="layers-outline" />
        <Divider />
        <Row label="Club" value={user?.club_name || 'IMSCCA'} icon="people-outline" />
        <Divider />
        <Row label="Role" value={titleCase(role)} icon="shield-checkmark-outline" />
      </Card>

      <Text style={styles.section}>MY IMSCCA</Text>
      <Card padded={false}>
        <MenuItem icon="qr-code-outline" label="My QR code" hint="Show this at check-in" onPress={() => router.push('/my-qr')} />
        <MenuItem icon="time-outline" label="Activity history" hint="Your audit trail" onPress={() => router.push('/history')} />
        <MenuItem icon="notifications-outline" label="Reminders" hint="Events and fees" onPress={() => router.push('/notifications')} />
        <MenuItem icon="settings-outline" label="App settings" hint="Server, cache, notifications" onPress={() => router.push('/settings')} last />
      </Card>

      <Text style={styles.section}>SUPPORT</Text>
      <Card padded={false}>
        <MenuItem icon="help-circle-outline" label="How check-in works" hint="Scan, verify, record" onPress={() => router.push('/help')} />
        <MenuItem icon="information-circle-outline" label="About IMSCCA" hint={`Version ${APP_VERSION} · APK`} onPress={() => router.push('/help')} last />
      </Card>

      <Pressable onPress={confirmLogout} style={({ pressed }) => [styles.logout, pressed && { opacity: 0.75 }]}>
        <Ionicons name="log-out-outline" size={20} color={colors.danger} />
        <Text style={styles.logoutText}>Sign out</Text>
      </Pressable>

      <Text style={styles.footer}>{APP_VERSION_LABEL}</Text>
    </Screen>
  );
}

function Row({ label, value, icon }: { label: string; value: string; icon: keyof typeof Ionicons.glyphMap }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.row}>
      <Ionicons name={icon} size={17} color={colors.primary} />
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue} numberOfLines={2}>{value}</Text>
    </View>
  );
}

function MenuItem({
  icon,
  label,
  hint,
  onPress,
  last,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  hint: string;
  onPress: () => void;
  last?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.menu, !last && styles.menuBorder, pressed && { opacity: 0.7 }]}>
      <View style={styles.menuIcon}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.menuLabel}>{label}</Text>
        <Text style={styles.menuHint}>{hint}</Text>
      </View>
      <Ionicons name="chevron-forward" size={17} color={colors.border} />
    </Pressable>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    identity: { alignItems: 'center', paddingVertical: spacing.xl, gap: 6 },
    name: { fontSize: 20, fontWeight: '900', color: colors.text, letterSpacing: -0.4 },
    school: { fontSize: 12, color: colors.muted },
    badges: { flexDirection: 'row', gap: spacing.sm, marginTop: 4, flexWrap: 'wrap', justifyContent: 'center' },
    details: { marginTop: spacing.md, padding: spacing.lg },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 5 },
    rowLabel: { fontSize: 12, color: colors.muted, flex: 1 },
    rowValue: { fontSize: 12.5, color: colors.text, fontWeight: '700', maxWidth: '55%' },
    section: { fontSize: 10, fontWeight: '800', color: colors.muted, letterSpacing: 0.9, marginTop: spacing.xl, marginBottom: spacing.sm },
    menu: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
    menuBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
    menuIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
    menuLabel: { fontSize: 13.5, fontWeight: '700', color: colors.text },
    menuHint: { fontSize: 10.5, color: colors.muted, marginTop: 1 },
    logout: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      marginTop: spacing.xl,
      height: 50,
      borderRadius: radius.md,
      backgroundColor: colors.dangerSoft,
    },
    logoutText: { color: colors.danger, fontWeight: '800', fontSize: 14 },
    footer: { textAlign: 'center', fontSize: 10, color: colors.muted, marginTop: spacing.xl },
  });
