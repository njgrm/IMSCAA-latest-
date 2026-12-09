import { Ionicons } from '@expo/vector-icons';
import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { type Palette, radius, spacing, useTheme, useThemedStyles } from './theme';

type ToastKind = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  message: string;
  kind: ToastKind;
}

interface ToastContextValue {
  show: (message: string, kind?: ToastKind) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const ICONS: Record<ToastKind, keyof typeof Ionicons.glyphMap> = {
  success: 'checkmark-circle',
  error: 'alert-circle',
  info: 'information-circle',
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);

  const tones: Record<ToastKind, { bg: string; fg: string }> = {
    success: { bg: colors.primaryDark, fg: '#FFFFFF' },
    error: { bg: '#7F1D1D', fg: '#FFFFFF' },
    info: { bg: '#1E3A5F', fg: '#FFFFFF' },
  };

  const remove = useCallback((id: number) => {
    setItems((previous) => previous.filter((item) => item.id !== id));
  }, []);

  const show = useCallback(
    (message: string, kind: ToastKind = 'info') => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setItems((previous) => [...previous.slice(-2), { id, message, kind }]);
      setTimeout(() => remove(id), 3200);
    },
    [remove]
  );

  const value = useMemo<ToastContextValue>(
    () => ({
      show,
      success: (message: string) => show(message, 'success'),
      error: (message: string) => show(message, 'error'),
      info: (message: string) => show(message, 'info'),
    }),
    [show]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <View pointerEvents="none" style={[styles.host, { paddingTop: insets.top + spacing.sm }]}>
        {items.map((item) => {
          const tone = tones[item.kind];
          return (
            <View key={item.id} style={[styles.toast, { backgroundColor: tone.bg }]}>
              <Ionicons name={ICONS[item.kind]} size={18} color={tone.fg} />
              <Text style={[styles.text, { color: tone.fg }]} numberOfLines={4}>
                {item.message}
              </Text>
            </View>
          );
        })}
      </View>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside ToastProvider');
  return context;
}

const makeStyles = (_colors: Palette) =>
  StyleSheet.create({
    host: {
      position: 'absolute',
      top: 0,
      left: spacing.lg,
      right: spacing.lg,
      zIndex: 999,
      gap: spacing.sm,
    },
    toast: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.lg,
      borderRadius: radius.md,
      shadowColor: '#000',
      shadowOpacity: 0.18,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 6 },
      elevation: 6,
    },
    text: {
      flex: 1,
      fontSize: 14,
      fontWeight: '600',
      lineHeight: 19,
    },
  });
