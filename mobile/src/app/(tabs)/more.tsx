import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppHeader, Avatar, Badge, Card, Divider, Screen, SectionTitle } from '@/components/ui';
import { APP_VERSION_LABEL } from '@/lib/appInfo';
import { useAuth } from '@/lib/auth';
import { fullName, titleCase } from '@/lib/format';
import { type Palette, radius, spacing, useTheme, useThemedStyles } from '@/lib/theme';

type IconName = keyof typeof Ionicons.glyphMap;

export default function MoreScreen() {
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
      <AppHeader large title="More" subtitle="Officer tools and settings" />

      <Card style={styles.profile} onPress={() => router.push('/settings')}>
        <Avatar name={fullName(user)} size={52} />
        <View style={styles.flex}>
          <Text style={styles.name}>{fullName(user)}</Text>
          <Text style={styles.meta}>{user?.school_id} · {user?.club_name || 'IMSCCA'}</Text>
        </View>
        <Badge label={titleCase(role)} />
        <Ionicons name="chevron-forward" size={17} color={colors.border} />
      </Card>

      <SectionTitle title="Operations" />
      <View style={styles.grid}>
        <Tool icon="qr-code-outline" label="QR Scanner" hint="Check-in" onPress={() => router.push('/qr')} tone="primary" />
        <Tool icon="checkmark-done-outline" label="Approvals" hint="Requests" onPress={() => router.push('/approvals')} tone="accent" />
        <Tool icon="clipboard-outline" label="Attendance" hint="Records" onPress={() => router.push('/attendance-records')} tone="info" />
        <Tool icon="stats-chart-outline" label="Reports" hint="Summary" onPress={() => router.push('/reports')} tone="primary" />
      </View>

      <SectionTitle title="Members" />
      <Card padded={false}>
        <Menu icon="person-add-outline" label="Invite a member" hint="Create a one-time invite" onPress={() => router.push('/invite')} />
        <Menu icon="people-outline" label="Member directory" hint="Profiles and roles" onPress={() => router.push('/members')} />
        <Menu icon="time-outline" label="Audit history" hint="Who changed what" onPress={() => router.push('/history')} last />
      </Card>

      <SectionTitle title="App" />
      <Card padded={false}>
        <Menu icon="notifications-outline" label="Reminders" hint="Events and unpaid fees" onPress={() => router.push('/notifications')} />
        <Menu icon="settings-outline" label="Settings" hint="Server, cache, notifications" onPress={() => router.push('/settings')} />
        <Menu icon="help-circle-outline" label="Help & about" hint="How the mobile app works" onPress={() => router.push('/help')} last />
      </Card>

      <Divider />
      <Pressable onPress={confirmLogout} style={({ pressed }) => [styles.logout, pressed && { opacity: 0.75 }]}>
        <Ionicons name="log-out-outline" size={20} color={colors.danger} />
        <Text style={styles.logoutText}>Sign out</Text>
      </Pressable>
      <Text style={styles.footer}>{APP_VERSION_LABEL}</Text>
    </Screen>
  );
}

function Tool({
  icon,
  label,
  hint,
  onPress,
  tone,
}: {
  icon: IconName;
  label: string;
  hint: string;
  onPress: () => void;
  tone: 'primary' | 'accent' | 'info';
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const palette = {
    primary: { bg: colors.primarySoft, fg: colors.primary },
    accent: { bg: colors.accentSoft, fg: colors.accent },
    info: { bg: colors.infoSoft, fg: colors.info },
  }[tone];
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.tool, pressed && { opacity: 0.75 }]}>
      <View style={[styles.toolIcon, { backgroundColor: palette.bg }]}>
        <Ionicons name={icon} size={22} color={palette.fg} />
      </View>
      <Text style={styles.toolLabel}>{label}</Text>
      <Text style={styles.toolHint}>{hint}</Text>
    </Pressable>
  );
}

function Menu({
  icon,
  label,
  hint,
  onPress,
  last,
}: {
  icon: IconName;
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
    profile: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
    name: { fontSize: 16, fontWeight: '800', color: colors.text },
    meta: { fontSize: 11, color: colors.muted, marginTop: 2 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    tool: {
      width: '48.5%',
      backgroundColor: colors.card,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
      gap: 3,
    },
    toolIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
    toolLabel: { fontSize: 13, fontWeight: '800', color: colors.text },
    toolHint: { fontSize: 10, color: colors.muted },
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
      height: 50,
      borderRadius: radius.md,
      backgroundColor: colors.dangerSoft,
    },
    logoutText: { color: colors.danger, fontWeight: '800', fontSize: 14 },
    footer: { textAlign: 'center', fontSize: 10, color: colors.muted, marginTop: spacing.lg },
  });
