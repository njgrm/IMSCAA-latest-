import { Redirect, Stack } from 'expo-router';
import React from 'react';
import { SplashView } from '../_layout';
import { useAuth } from '@/lib/auth';

export default function AuthLayout() {
  const { user, loading } = useAuth();
  if (loading) return <SplashView />;
  if (user) return <Redirect href="/(tabs)/home" />;
  return <Stack screenOptions={{ headerShown: false, animation: 'fade' }} />;
}
