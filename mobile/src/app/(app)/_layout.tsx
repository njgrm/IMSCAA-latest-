import { Redirect, Stack } from 'expo-router';
import React from 'react';
import { SplashView } from '../_layout';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/lib/theme';

export default function AppLayout() {
  const { user, loading } = useAuth();
  const { colors } = useTheme();
  if (loading) return <SplashView />;
  if (!user) return <Redirect href="/(auth)/login" />;
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: colors.bg },
      }}
    />
  );
}
