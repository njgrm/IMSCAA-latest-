import '@/lib/notifications';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import NotificationWatcher from '@/components/NotificationWatcher';
import { AuthProvider, useAuth } from '@/lib/auth';
import { configureChannels } from '@/lib/notifications';
import { spacing, ThemeProvider, useTheme } from '@/lib/theme';
import { ToastProvider } from '@/lib/toast';

const LOGO = require('../../assets/brand/logo.png');

export function SplashView() {
  const { colors, isDark } = useTheme();
  return (
    <View style={[styles.splash, { backgroundColor: colors.bg }]}>
      <Image source={LOGO} style={styles.logo} resizeMode="contain" />
      <Text style={[styles.title, { color: colors.text }]}>IMSCCA</Text>
      <Text style={[styles.subtitle, { color: colors.muted }]}>Create. Curate. Automate.</Text>
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </View>
  );
}

function RootNavigator() {
  const { loading } = useAuth();
  const { colors, isDark } = useTheme();
  useEffect(() => {
    void configureChannels().catch(() => undefined);
  }, []);

  return (
    <>
      <NotificationWatcher />
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: 'slide_from_right',
        }}
      />
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <ToastProvider>
            <RootNavigator />
          </ToastProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  logo: { width: 150, height: 150, marginBottom: spacing.xs },
  title: { fontSize: 30, fontWeight: '900', letterSpacing: 1 },
  subtitle: { fontSize: 13, fontWeight: '600' },
});
