import { Redirect } from 'expo-router';
import React from 'react';
import { SplashView } from './_layout';
import { useAuth } from '@/lib/auth';

export default function Index() {
  const { user, loading } = useAuth();
  if (loading) return <SplashView />;
  return <Redirect href={user ? '/(tabs)/home' : '/(auth)/login'} />;
}
