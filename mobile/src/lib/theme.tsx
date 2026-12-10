import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SystemUI from 'expo-system-ui';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';

/**
 * Design tokens mirrored from the IMSCCA web app (Tailwind + dark mode).
 * Dark:  #111827 page, #1F2937 surface, #374151 border, #2E9B63 / #3FBF7F green.
 * Light: #F9FAFB page, #FFFFFF surface, #E5E7EB border, #238354 green.
 */
export type Palette = {
  primary: string;
  primaryDark: string;
  primaryDeep: string;
  primarySoft: string;
  primaryMid: string;
  accent: string;
  accentSoft: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  warningSoft: string;
  info: string;
  infoSoft: string;
  blue: string;
  purple: string;
  purpleSoft: string;
  amber: string;
  bg: string;
  card: string;
  cardAlt: string;
  header: string;
  tabBar: string;
  text: string;
  textSoft: string;
  muted: string;
  border: string;
  input: string;
  white: string;
  black: string;
  overlay: string;
};

export const lightColors: Palette = {
  primary: '#238354',
  primaryDark: '#145232',
  primaryDeep: '#072112',
  primarySoft: '#DCFCE7',
  primaryMid: '#3FBF7F',
  accent: '#F45D05',
  accentSoft: '#FFF1E0',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  info: '#2563EB',
  infoSoft: '#DBEAFE',
  blue: '#2563EB',
  purple: '#7C3AED',
  purpleSoft: '#EDE9FE',
  amber: '#B45309',
  bg: '#F9FAFB',
  card: '#FFFFFF',
  cardAlt: '#F3F4F6',
  header: '#FFFFFF',
  tabBar: '#FFFFFF',
  text: '#111827',
  textSoft: '#374151',
  muted: '#6B7280',
  border: '#E5E7EB',
  input: '#F9FAFB',
  white: '#FFFFFF',
  black: '#000000',
  overlay: 'rgba(17, 24, 39, 0.55)',
};

export const darkColors: Palette = {
  primary: '#2E9B63',
  primaryDark: '#145232',
  primaryDeep: '#072112',
  primarySoft: 'rgba(63, 191, 127, 0.16)',
  primaryMid: '#3FBF7F',
  accent: '#F45D05',
  accentSoft: 'rgba(244, 93, 5, 0.16)',
  danger: '#F87171',
  dangerSoft: 'rgba(248, 113, 113, 0.16)',
  warning: '#FBBF24',
  warningSoft: 'rgba(251, 191, 36, 0.14)',
  info: '#60A5FA',
  infoSoft: 'rgba(96, 165, 250, 0.16)',
  blue: '#3B82F6',
  purple: '#8B5CF6',
  purpleSoft: 'rgba(139, 92, 246, 0.18)',
  amber: '#F59E0B',
  bg: '#111827',
  card: '#1F2937',
  cardAlt: '#182238',
  header: '#111827',
  tabBar: '#1F2937',
  text: '#F9FAFB',
  textSoft: '#E5E7EB',
  muted: '#9CA3AF',
  border: '#374151',
  input: '#111827',
  white: '#FFFFFF',
  black: '#000000',
  overlay: 'rgba(0, 0, 0, 0.6)',
};

export const statGradients = {
  blue: ['#3B82F6', '#2563EB'],
  green: ['#2E9B63', '#238354'],
  teal: ['#14B8A6', '#0F9D75'],
  amber: ['#D97706', '#B45309'],
  orange: ['#F97316', '#EA580C'],
  red: ['#EF4444', '#DC2626'],
  purple: ['#8B5CF6', '#7C3AED'],
} as const;

export type StatTone = keyof typeof statGradients;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 36,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 18,
  xl: 24,
  pill: 999,
};

export const shadow = {
  card: {
    shadowColor: '#0E3A23',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  raised: {
    shadowColor: '#0E3A23',
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
} as const;

export type ThemeMode = 'light' | 'dark' | 'system';

type ThemeContextValue = {
  mode: ThemeMode;
  isDark: boolean;
  colors: Palette;
  setMode: (mode: ThemeMode) => void;
  toggle: () => void;
  ready: boolean;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);
const STORAGE_KEY = 'imscca.theme';

/** Default to the dark look shown in the web app; the header icon switches to light. */
const DEFAULT_MODE: ThemeMode = 'dark';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>(DEFAULT_MODE);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (!mounted) return;
        if (stored === 'light' || stored === 'dark' || stored === 'system') setModeState(stored);
      })
      .catch(() => undefined)
      .finally(() => {
        if (mounted) setReady(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const isDark = mode === 'dark' || (mode === 'system' && system === 'dark');
  const colors = isDark ? darkColors : lightColors;

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.bg).catch(() => undefined);
  }, [colors.bg]);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => undefined);
  }, []);

  const toggle = useCallback(() => {
    setMode(isDark ? 'light' : 'dark');
  }, [isDark, setMode]);

  const value = useMemo<ThemeContextValue>(
    () => ({ mode, isDark, colors, setMode, toggle, ready }),
    [mode, isDark, colors, setMode, toggle, ready]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme must be used inside ThemeProvider');
  return value;
}

/** Build a theme-aware StyleSheet, memoised per palette. */
export function useThemedStyles<T>(factory: (colors: Palette) => T): T {
  const { colors } = useTheme();
  return useMemo(() => factory(colors), [factory, colors]);
}

export function toneFor(value: string, colors: Palette): { bg: string; fg: string } {
  const v = (value || '').toLowerCase();
  if (['present', 'paid', 'approved', 'verified', 'completed', 'registered', 'active'].includes(v)) {
    return { bg: colors.primarySoft, fg: colors.primaryMid };
  }
  if (v === 'excused') {
    return { bg: colors.purpleSoft, fg: colors.purple };
  }
  if (['late', 'partial', 'pending', 'ongoing', 'scheduled'].includes(v)) {
    return { bg: colors.warningSoft, fg: colors.warning };
  }
  if (['absent', 'unpaid', 'denied', 'rejected', 'canceled', 'voided', 'inactive'].includes(v)) {
    return { bg: colors.dangerSoft, fg: colors.danger };
  }
  return { bg: colors.cardAlt, fg: colors.textSoft };
}
