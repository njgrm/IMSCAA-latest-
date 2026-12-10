import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppHeader, Card, Screen, SectionTitle } from '@/components/ui';
import { getApiBase } from '@/lib/api';
import { APP_VERSION } from '@/lib/appInfo';
import { type Palette, spacing, useTheme, useThemedStyles } from '@/lib/theme';

export default function HelpScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <Screen>
      <AppHeader title="Help & about" subtitle="How the mobile app fits the web system" back onBack={() => router.back()} />

      <Card style={styles.card}>
        <Text style={styles.title}>One system, two clients</Text>
        <Text style={styles.text}>
          IMSCCA Mobile is the React Native client for the existing IMSCCA web application. Both clients talk to the same
          PHP/MySQL backend, so members, requirements, fees, payments, and attendance stay synchronized.
        </Text>
      </Card>

      <SectionTitle title="Core features" />
      <Card style={styles.card}>
        <Feature icon="log-in-outline" title="Secure sign-in" text="School ID and password with a bearer token stored in the device's secure storage." />
        <Feature icon="calendar-outline" title="Events" text="Browse events, register or unregister, and see your upcoming schedule." />
        <Feature icon="wallet-outline" title="Fees" text="See billed amounts, balances, payment history, and upload a photo of your receipt." />
        <Feature icon="checkmark-done-outline" title="Attendance" text="Review your check-in history, rates, and remarks." />
        <Feature icon="qr-code-outline" title="QR check-in" text="Members show a personal QR code; officers scan it and record attendance." />
      </Card>

      <SectionTitle title="Mobile-only features" />
      <Card style={styles.card}>
        <Feature icon="qr-code-outline" title="Camera QR scanner" text="Officers scan member QR codes, pick an active event and slot, and save the record." />
        <Feature icon="notifications-outline" title="Reminders" text="Local notifications for upcoming events and unpaid fees, scheduled on the device." />
        <Feature icon="camera-outline" title="Camera upload" text="Photograph a payment receipt and attach it to the fee for officer review." />
        <Feature icon="cloud-offline-outline" title="Offline access" text="The last successful data is cached, so key screens remain readable without a connection." />
      </Card>

      <SectionTitle title="Troubleshooting" />
      <Card style={styles.card}>
        <Feature icon="server-outline" title="Cannot reach the server" text="Start Apache and MySQL in XAMPP. Use Settings to set the PC's LAN address (for example http://192.168.254.104/my-app-server) and tap Test." />
        <Feature icon="wifi-outline" title="Phone and PC" text="Both devices must be on the same Wi-Fi. Windows Firewall must allow Apache on port 80." />
        <Feature icon="key-outline" title="Session expired" text="Sign in again. Mobile tokens last 30 days or until you sign out." />
      </Card>

      <Card style={styles.meta}>
        <Text style={styles.metaText}>App version {APP_VERSION}</Text>
        <Text style={styles.metaText}>Expo SDK 58 · React Native 0.88</Text>
        <Text style={styles.metaText}>API: {getApiBase()}</Text>
      </Card>

      <View style={styles.demo}>
        <Ionicons name="information-circle-outline" size={16} color={colors.muted} />
        <Text style={styles.demoText}>
          Demo accounts: ADV-0001 / Admin123!, PRES-0001 / Officer123!, 2024-0001 / Member123!
        </Text>
      </View>
    </Screen>
  );
}

function Feature({ icon, title, text }: { icon: keyof typeof Ionicons.glyphMap; title: string; text: string }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.feature}>
      <View style={styles.icon}><Ionicons name={icon} size={18} color={colors.primary} /></View>
      <View style={styles.flex}>
        <Text style={styles.featureTitle}>{title}</Text>
        <Text style={styles.featureText}>{text}</Text>
      </View>
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    card: { padding: spacing.lg, marginBottom: spacing.md },
    title: { fontSize: 15, fontWeight: '800', color: colors.text, marginBottom: 5 },
    text: { fontSize: 12, color: colors.textSoft, lineHeight: 19 },
    feature: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', marginBottom: spacing.md },
    icon: { width: 34, height: 34, borderRadius: 11, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
    featureTitle: { fontSize: 12.5, fontWeight: '800', color: colors.text },
    featureText: { fontSize: 11, color: colors.muted, lineHeight: 16, marginTop: 2 },
    meta: { padding: spacing.md, gap: 3 },
    metaText: { fontSize: 10.5, color: colors.muted },
    demo: { flexDirection: 'row', gap: 6, alignItems: 'flex-start', marginTop: spacing.sm },
    demoText: { flex: 1, fontSize: 10.5, color: colors.muted, lineHeight: 16 },
  });
