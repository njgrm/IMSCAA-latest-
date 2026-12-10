import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import React from 'react';
import { ColorValue, Platform } from 'react-native';
import { SplashView } from '../_layout';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/lib/theme';

type IconName = keyof typeof Ionicons.glyphMap;

function tabIcon(active: IconName, inactive: IconName) {
  return ({ color, size, focused }: { color: ColorValue; size: number; focused: boolean }) => (
    <Ionicons name={focused ? active : inactive} size={size - 1} color={color as string} />
  );
}

export default function TabsLayout() {
  const { user, isAdmin, loading } = useAuth();
  const { colors, isDark } = useTheme();

  if (loading) return <SplashView />;
  if (!user) return <Redirect href="/(auth)/login" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primaryMid,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.tabBar,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: Platform.OS === 'ios' ? 86 : 64,
          paddingTop: 6,
          paddingBottom: Platform.OS === 'ios' ? 22 : 8,
        },
        tabBarLabelStyle: { fontSize: 9, fontWeight: '700' },
        tabBarItemStyle: { borderRadius: 10 },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{ title: 'Home', tabBarIcon: tabIcon('home', 'home-outline') }}
      />
      <Tabs.Screen
        name="events"
        options={{ title: 'Events', href: isAdmin ? null : undefined, tabBarIcon: tabIcon('calendar', 'calendar-outline') }}
      />
      <Tabs.Screen
        name="fees"
        options={{ title: 'Fees', href: isAdmin ? null : undefined, tabBarIcon: tabIcon('wallet', 'wallet-outline') }}
      />
      <Tabs.Screen
        name="attendance"
        options={{ title: 'Attendance', href: isAdmin ? null : undefined, tabBarIcon: tabIcon('checkmark-done-circle', 'checkmark-done-circle-outline') }}
      />
      <Tabs.Screen
        name="members"
        options={{ title: 'Members', href: isAdmin ? undefined : null, tabBarIcon: tabIcon('people', 'people-outline') }}
      />
      <Tabs.Screen
        name="requirements"
        options={{
          title: 'Reqs',
          tabBarAccessibilityLabel: 'Requirements',
          href: isAdmin ? undefined : null,
          tabBarIcon: tabIcon('document-text', 'document-text-outline'),
        }}
      />
      <Tabs.Screen
        name="transactions"
        options={{ title: 'Money', href: isAdmin ? undefined : null, tabBarIcon: tabIcon('cash', 'cash-outline') }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: 'Profile', href: isAdmin ? null : undefined, tabBarIcon: tabIcon('person', 'person-outline') }}
      />
      <Tabs.Screen
        name="more"
        options={{ title: 'More', href: isAdmin ? undefined : null, tabBarIcon: tabIcon('grid', 'grid-outline') }}
      />
    </Tabs>
  );
}
