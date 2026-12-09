import '@/lib/notifications';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '@/lib/auth';
import { configureChannels } from '@/lib/notifications';
import { colors } from '@/lib/theme';
import { ToastProvider } from '@/lib/toast';

export function SplashView() {
  return (
    <View style={styles.splash}>
      <View style={styles.logo}>
        <Text style={styles.logoText}>I</Text>
      </View>
      <Text style={styles.title}>IMSCCA</Text>
      <Text style={styles.subtitle}>Club operations, in your pocket</Text>
    </View>
  );
}

function RootNavigator() {
  const { loading } = useAuth();
  useEffect(() => {
    void configureChannels().catch(() => undefined);
  }, []);

  return (
    <>
      <StatusBar style="dark" />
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
      <AuthProvider>
        <ToastProvider>
          <RootNavigator />
        </ToastProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logo: {
    width: 74,
    height: 74,
    borderRadius: 24,
    backgroundColor: colors.primaryMid,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  logoText: { color: colors.primaryDeep, fontSize: 40, fontWeight: '900' },
  title: { color: colors.white, fontSize: 30, fontWeight: '900', letterSpacing: 1 },
  subtitle: { color: '#B9E6CC', fontSize: 13, fontWeight: '600' },
});
