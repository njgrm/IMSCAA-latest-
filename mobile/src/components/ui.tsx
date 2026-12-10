import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError } from '@/lib/api';
import { initials, relativeFromNow, titleCase } from '@/lib/format';
import { useOnline } from '@/lib/network';
import { type Palette, radius, shadow, spacing, statGradients, type StatTone, toneFor, useTheme, useThemedStyles } from '@/lib/theme';

type IconName = keyof typeof Ionicons.glyphMap;

const HEADER_LOGO_DARK = require('../../assets/brand/header-logo-dark.png');
const HEADER_LOGO_LIGHT = require('../../assets/brand/header-logo.png');

function useUI() {
  const { colors, isDark } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return { colors, isDark, styles };
}

export function BrandMark({ size = 36 }: { size?: number }) {
  const { isDark } = useTheme();
  return (
    <Image
      source={isDark ? HEADER_LOGO_DARK : HEADER_LOGO_LIGHT}
      style={{ width: size, height: size, resizeMode: 'contain' }}
      accessibilityIgnoresInvertColors
    />
  );
}

export function Wordmark({ size = 20 }: { size?: number }) {
  return (
    <Text style={{ fontSize: size, fontWeight: '900', letterSpacing: 0.5 }}>
      <Text style={{ color: '#2E9B63' }}>IMS</Text>
      <Text style={{ color: '#F45D05' }}>CCA</Text>
    </Text>
  );
}

export function ThemeToggle({ size = 40 }: { size?: number }) {
  const { colors, isDark, toggle } = useTheme();
  return (
    <Pressable
      onPress={toggle}
      accessibilityRole="button"
      accessibilityLabel={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      style={({ pressed }) => [
        {
          width: size,
          height: size,
          borderRadius: radius.md,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor: colors.border,
        },
        pressed && { opacity: 0.75 },
      ]}
    >
      <Ionicons name={isDark ? 'sunny-outline' : 'moon-outline'} size={Math.round(size * 0.48)} color={isDark ? '#FBBF24' : colors.textSoft} />
    </Pressable>
  );
}

export function Screen({
  children,
  scroll = true,
  refreshing = false,
  onRefresh,
  contentStyle,
  style,
  edges = ['top'],
}: {
  children: React.ReactNode;
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  contentStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
  edges?: Array<'top' | 'bottom' | 'left' | 'right'>;
}) {
  const { colors, styles } = useUI();
  const body = scroll ? (
    <ScrollView
      contentContainerStyle={[styles.scrollContent, contentStyle]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primaryMid} colors={[colors.primaryMid]} progressBackgroundColor={colors.card} />
        ) : undefined
      }
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.flex, contentStyle]}>{children}</View>
  );

  return (
    <SafeAreaView edges={edges} style={[styles.screen, style]}>
      <OfflineBanner />
      {body}
    </SafeAreaView>
  );
}

export function AppHeader({
  title,
  subtitle,
  back,
  onBack,
  right,
  large = false,
  style,
  showTheme = false,
  showBrand = false,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  onBack?: () => void;
  right?: React.ReactNode;
  large?: boolean;
  style?: StyleProp<ViewStyle>;
  showTheme?: boolean;
  showBrand?: boolean;
}) {
  const { styles } = useUI();
  return (
    <View style={[styles.header, large && styles.headerLarge, style]}>
      {back ? <IconButton icon="arrow-back" onPress={onBack} accessibilityLabel="Go back" /> : null}
      {showBrand && !back ? (
        <View style={styles.brandRow}>
          <BrandMark size={30} />
          <Wordmark size={17} />
        </View>
      ) : null}
      <View style={styles.headerText}>
        <Text style={[styles.headerTitle, large && styles.headerTitleLarge]} numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.headerSubtitle} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ? <View style={styles.headerRight}>{right}</View> : null}
      {showTheme ? <ThemeToggle size={40} /> : null}
    </View>
  );
}

export function Card({
  children,
  style,
  onPress,
  padded = true,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  padded?: boolean;
}) {
  const { styles } = useUI();
  const content = <View style={[styles.card, padded && styles.cardPadded, style]}>{children}</View>;
  if (!onPress) return content;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [pressed && styles.pressed]}>
      {content}
    </Pressable>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent';

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  loading = false,
  disabled = false,
  style,
  compact = false,
}: {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
}) {
  const { colors, styles } = useUI();
  const palette: Record<ButtonVariant, { bg: string; fg: string; border?: string }> = {
    primary: { bg: colors.primary, fg: colors.white },
    secondary: { bg: colors.primarySoft, fg: colors.primaryMid },
    ghost: { bg: 'transparent', fg: colors.primaryMid, border: colors.border },
    danger: { bg: colors.danger, fg: colors.white },
    accent: { bg: colors.accent, fg: colors.white },
  };
  const tone = palette[variant];
  const blocked = disabled || loading;
  return (
    <Pressable
      onPress={blocked ? undefined : onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        compact && styles.buttonCompact,
        { backgroundColor: tone.bg, borderColor: tone.border ?? tone.bg, borderWidth: tone.border ? 1 : 0 },
        pressed && !blocked && styles.pressed,
        blocked && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={tone.fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={compact ? 16 : 18} color={tone.fg} /> : null}
          <Text style={[styles.buttonText, compact && styles.buttonTextCompact, { color: tone.fg }]} numberOfLines={1}>
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  tone = 'default',
  size = 40,
  accessibilityLabel,
  disabled,
}: {
  icon: IconName;
  onPress?: () => void;
  tone?: 'default' | 'primary' | 'danger' | 'light';
  size?: number;
  accessibilityLabel?: string;
  disabled?: boolean;
}) {
  const { colors, styles } = useUI();
  const bg =
    tone === 'primary' ? colors.primarySoft : tone === 'danger' ? colors.dangerSoft : tone === 'light' ? 'rgba(255,255,255,0.16)' : colors.card;
  const fg = tone === 'primary' ? colors.primaryMid : tone === 'danger' ? colors.danger : tone === 'light' ? colors.white : colors.textSoft;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.iconButton,
        { width: size, height: size, borderRadius: radius.md, backgroundColor: bg },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Ionicons name={icon} size={Math.round(size * 0.5)} color={fg} />
    </Pressable>
  );
}

export function Input({
  label,
  error,
  right,
  containerStyle,
  multiline,
  ...props
}: TextInputProps & {
  label?: string;
  error?: string | null;
  right?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
}) {
  const { colors, styles } = useUI();
  return (
    <View style={[styles.field, containerStyle]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.inputWrap, multiline && styles.inputWrapMultiline, error ? styles.inputError : null]}>
        <TextInput
          placeholderTextColor={colors.muted}
          style={[styles.input, multiline && styles.inputMultiline]}
          multiline={multiline}
          {...props}
        />
        {right ? <View style={styles.inputRight}>{right}</View> : null}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

type SelectOption = string | { label: string; value: string };

export function Select({
  label,
  value,
  options,
  onChange,
  placeholder = 'Select an option',
  error,
  disabled = false,
  containerStyle,
}: {
  label?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string | null;
  disabled?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
}) {
  const { colors, styles } = useUI();
  const [open, setOpen] = React.useState(false);
  const items = options.map((option) => (typeof option === 'string' ? { label: option, value: option } : option));
  const selected = items.find((option) => option.value === value);

  return (
    <View style={[styles.field, containerStyle]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <Pressable
        onPress={disabled ? undefined : () => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={label ? `${label}: ${selected?.label ?? placeholder}` : selected?.label ?? placeholder}
        style={({ pressed }) => [styles.inputWrap, error ? styles.inputError : null, pressed && !disabled && styles.pressed, disabled && styles.disabled]}
      >
        <Text style={[styles.selectValue, !selected && styles.selectPlaceholder]} numberOfLines={2}>
          {selected?.label ?? placeholder}
        </Text>
        <Ionicons name="chevron-down" size={18} color={colors.muted} />
      </Pressable>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.sheetBackdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>{label ?? 'Choose an option'}</Text>
            <ScrollView style={styles.sheetList} showsVerticalScrollIndicator={false}>
              {items.map((option) => {
                const active = option.value === value;
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => {
                      onChange(option.value);
                      setOpen(false);
                    }}
                    style={({ pressed }) => [styles.sheetOption, pressed && styles.pressed]}
                  >
                    <Text style={[styles.sheetOptionText, active && styles.sheetOptionTextActive]}>{option.label}</Text>
                    {active ? <Ionicons name="checkmark" size={18} color={colors.primaryMid} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

export function Badge({
  label,
  tone,
  size = 'md',
}: {
  label: string;
  tone?: { bg: string; fg: string };
  size?: 'sm' | 'md';
}) {
  const { colors, styles } = useUI();
  const palette = tone ?? toneFor(label, colors);
  return (
    <View style={[styles.badge, size === 'sm' && styles.badgeSm, { backgroundColor: palette.bg }]}>
      <Text style={[styles.badgeText, size === 'sm' && styles.badgeTextSm, { color: palette.fg }]} numberOfLines={1}>
        {titleCase(label)}
      </Text>
    </View>
  );
}

export function Avatar({ name, uri, size = 44 }: { name?: string | null; uri?: string | null; size?: number }) {
  const { colors, styles } = useUI();
  const palette = ['#2E9B63', '#2563EB', '#B45309', '#7C3AED', '#BE123C', '#0F766E'];
  const seed = (name || '?').split('').reduce((sum, c) => sum + c.charCodeAt(0), 0);
  const background = palette[seed % palette.length];
  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.input }}
      />
    );
  }
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: background }]}>
      <Text style={[styles.avatarText, { fontSize: Math.round(size * 0.36) }]}>{initials(name)}</Text>
    </View>
  );
}

export function StatCard({
  label,
  value,
  icon,
  tone = 'green',
  sub,
  style,
  onPress,
  labelLines = 2,
}: {
  label: string;
  value: string | number;
  icon: IconName;
  tone?: StatTone | 'primary' | 'accent' | 'info' | 'danger';
  sub?: string;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  /** Use 1 on narrow cards so a label shrinks instead of breaking a word. */
  labelLines?: 1 | 2;
}) {
  const { styles } = useUI();
  const resolved: StatTone =
    tone === 'primary' ? 'green' : tone === 'accent' ? 'orange' : tone === 'info' ? 'blue' : tone === 'danger' ? 'red' : tone;
  const gradient = statGradients[resolved];
  const content = (
    <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.statCard, style]}>
      <View style={styles.statTop}>
        <Text
          style={styles.statLabel}
          numberOfLines={labelLines}
          adjustsFontSizeToFit={labelLines === 1}
          minimumFontScale={0.8}
        >
          {label}
        </Text>
        <View style={styles.statIcon}>
          <Ionicons name={icon} size={16} color="#FFFFFF" />
        </View>
      </View>
      <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65}>
        {value}
      </Text>
      {sub ? <Text style={styles.statSub}>{sub}</Text> : null}
    </LinearGradient>
  );
  if (!onPress) return content;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      style={({ pressed }) => [styles.statPress, pressed && styles.statPressed]}
    >
      {content}
    </Pressable>
  );
}

export function SectionTitle({
  title,
  action,
  onAction,
  style,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { styles } = useUI();
  return (
    <View style={[styles.sectionTitle, style]}>
      <Text style={styles.sectionTitleText}>{title}</Text>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={styles.sectionAction}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  scroll = false,
}: {
  options: Array<{ label: string; value: T }>;
  value: T;
  onChange: (value: T) => void;
  scroll?: boolean;
}) {
  const { styles } = useUI();
  const content = (
    <View style={styles.segmented}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            style={[styles.segment, active && styles.segmentActive]}
          >
            <Text
              style={[styles.segmentText, active && styles.segmentTextActive]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
  if (!scroll) return content;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.segmentedScroll}>
      {content}
    </ScrollView>
  );
}

export function SearchBar({
  value,
  onChangeText,
  placeholder = 'Search',
}: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
}) {
  const { colors, styles } = useUI();
  return (
    <View style={styles.search}>
      <Ionicons name="search" size={18} color={colors.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        style={styles.searchInput}
      />
      {value ? (
        <Pressable onPress={() => onChangeText('')} hitSlop={8}>
          <Ionicons name="close-circle" size={18} color={colors.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function EmptyState({
  icon = 'file-tray-outline',
  title,
  message,
  actionLabel,
  onAction,
}: {
  icon?: IconName;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { colors, styles } = useUI();
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={30} color={colors.primaryMid} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {message ? <Text style={styles.emptyMessage}>{message}</Text> : null}
      {actionLabel && onAction ? <Button title={actionLabel} onPress={onAction} variant="secondary" compact style={{ marginTop: spacing.md }} /> : null}
    </View>
  );
}

export function LoadingView({ label = 'Loading…' }: { label?: string }) {
  const { colors, styles } = useUI();
  return (
    <View style={[styles.loading, { backgroundColor: colors.bg }]}>
      <ActivityIndicator color={colors.primaryMid} size="large" />
      <Text style={styles.loadingText}>{label}</Text>
    </View>
  );
}

export function ErrorView({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { colors, styles } = useUI();
  return (
    <View style={[styles.empty, { backgroundColor: colors.bg }]}>
      <View style={[styles.emptyIcon, { backgroundColor: colors.dangerSoft }]}>
        <Ionicons name="cloud-offline-outline" size={30} color={colors.danger} />
      </View>
      <Text style={styles.emptyTitle}>Could not load this screen</Text>
      <Text style={styles.emptyMessage}>{message}</Text>
      {onRetry ? <Button title="Try again" onPress={onRetry} variant="secondary" compact style={{ marginTop: spacing.md }} /> : null}
    </View>
  );
}

export function KeyValue({ label, value, icon }: { label: string; value: string; icon?: IconName }) {
  const { colors, styles } = useUI();
  return (
    <View style={styles.keyValue}>
      {icon ? <Ionicons name={icon} size={16} color={colors.muted} style={{ marginTop: 2 }} /> : null}
      <View style={styles.flex}>
        <Text style={styles.kvLabel}>{label}</Text>
        <Text style={styles.kvValue}>{value || '—'}</Text>
      </View>
    </View>
  );
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  const { styles } = useUI();
  return <View style={[styles.divider, style]} />;
}

export function ProgressBar({ value, color }: { value: number; color?: string }) {
  const { colors, styles } = useUI();
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${pct * 100}%`, backgroundColor: color ?? colors.primaryMid }]} />
    </View>
  );
}

export function FAB({ onPress, icon = 'add', label }: { onPress: () => void; icon?: IconName; label?: string }) {
  const { colors, styles } = useUI();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.fab, pressed && styles.pressed]}>
      <Ionicons name={icon} size={22} color={colors.white} />
      {label ? <Text style={styles.fabLabel}>{label}</Text> : null}
    </Pressable>
  );
}

export function CachedNotice({ cached, cachedAt, onRetry }: { cached?: boolean; cachedAt?: number; onRetry?: () => void }) {
  const { colors, styles } = useUI();
  if (!cached) return null;
  return (
    <Pressable onPress={onRetry} style={styles.cached}>
      <Ionicons name="time-outline" size={14} color={colors.warning} />
      <Text style={styles.cachedText}>
        Showing saved data{cachedAt ? ` · ${relativeFromNow(new Date(cachedAt).toISOString())}` : ''}. Tap to retry.
      </Text>
    </Pressable>
  );
}

export function OfflineBanner() {
  const online = useOnline();
  const { styles } = useUI();
  if (online) return null;
  return (
    <View style={styles.offline}>
      <Ionicons name="cloud-offline" size={15} color="#FFFFFF" />
      <Text style={styles.offlineText}>You are offline — saved data is shown where available.</Text>
    </View>
  );
}

export function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Something went wrong. Please try again.';
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    screen: { flex: 1, backgroundColor: colors.bg },
    // 16pt screen gutter; the bottom padding clears the 54pt FAB plus 24pt breathing room.
    scrollContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxxl * 2 + spacing.lg },
    pressed: { opacity: 0.82 },
    disabled: { opacity: 0.55 },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.sm,
      paddingBottom: spacing.md,
    },
    headerLarge: { paddingTop: spacing.md, paddingBottom: spacing.lg },
    brandRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginRight: 2 },
    headerText: { flex: 1 },
    headerTitle: { fontSize: 20, fontWeight: '700', color: colors.text, letterSpacing: -0.3 },
    headerTitleLarge: { fontSize: 27, fontWeight: '800', letterSpacing: -0.7 },
    headerSubtitle: { fontSize: 13, color: colors.muted, marginTop: 2, lineHeight: 18 },
    headerRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    card: {
      backgroundColor: colors.card,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cardPadded: { padding: spacing.lg },
    button: {
      height: 50,
      borderRadius: radius.md,
      paddingHorizontal: spacing.lg,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: spacing.sm,
    },
    buttonCompact: { height: 38, paddingHorizontal: spacing.md, borderRadius: radius.sm },
    buttonText: { fontSize: 15, fontWeight: '700' },
    buttonTextCompact: { fontSize: 13 },
    iconButton: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
    field: { gap: 6, marginBottom: spacing.md },
    label: { fontSize: 12, fontWeight: '700', color: colors.textSoft, letterSpacing: 0.2 },
    inputWrap: {
      backgroundColor: colors.input,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: spacing.md,
      minHeight: 50,
    },
    inputWrapMultiline: { minHeight: 110, alignItems: 'flex-start', paddingVertical: spacing.sm },
    inputError: { borderColor: colors.danger },
    input: { flex: 1, fontSize: 15, color: colors.text, paddingVertical: 12 },
    inputMultiline: { minHeight: 90, textAlignVertical: 'top' },
    inputRight: { paddingLeft: spacing.sm },
    selectValue: { flex: 1, fontSize: 15, color: colors.text, paddingVertical: 14, paddingRight: spacing.sm, lineHeight: 20 },
    selectPlaceholder: { color: colors.muted },
    sheetBackdrop: { flex: 1, backgroundColor: 'rgba(3,7,18,0.65)', justifyContent: 'flex-end' },
    sheet: {
      backgroundColor: colors.card,
      borderTopLeftRadius: radius.lg,
      borderTopRightRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.sm,
      paddingBottom: spacing.xl,
      maxHeight: '78%',
    },
    sheetHandle: { alignSelf: 'center', width: 44, height: 4, borderRadius: 2, backgroundColor: colors.border, marginBottom: spacing.md },
    sheetTitle: { fontSize: 15, fontWeight: '800', color: colors.text, marginBottom: spacing.sm },
    sheetList: { maxHeight: 380 },
    sheetOption: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingVertical: 13,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    sheetOptionText: { flex: 1, fontSize: 14.5, color: colors.text, lineHeight: 20 },
    sheetOptionTextActive: { color: colors.primaryMid, fontWeight: '800' },
    errorText: { fontSize: 12, color: colors.danger, fontWeight: '600' },
    badge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.pill, alignSelf: 'flex-start' },
    badgeSm: { paddingHorizontal: 7, paddingVertical: 2 },
    badgeText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.2 },
    badgeTextSm: { fontSize: 10 },
    avatar: { alignItems: 'center', justifyContent: 'center' },
    avatarText: { color: '#FFFFFF', fontWeight: '800' },
    statCard: {
      flex: 1,
      minWidth: 0,
      minHeight: 96,
      borderRadius: radius.md,
      padding: spacing.md,
      overflow: 'hidden',
      justifyContent: 'space-between',
    },
    statPress: { flex: 1, minWidth: 0, borderRadius: radius.md },
    statPressed: { opacity: 0.85, transform: [{ scale: 0.985 }] },
    statTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.sm },
    statIcon: {
      width: 29,
      height: 29,
      borderRadius: 15,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255,255,255,0.18)',
    },
    statValue: { fontSize: 26, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.6, marginTop: spacing.sm },
    statLabel: { flex: 1, fontSize: 11.5, lineHeight: 15, color: 'rgba(255,255,255,0.94)', fontWeight: '700' },
    statSub: { fontSize: 10, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
    sectionTitle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.xl, marginBottom: spacing.md },
    sectionTitleText: { fontSize: 16, fontWeight: '800', color: colors.text, letterSpacing: -0.2 },
    sectionAction: { fontSize: 13, fontWeight: '700', color: colors.primaryMid },
    segmented: {
      flexDirection: 'row',
      backgroundColor: colors.cardAlt,
      borderRadius: radius.md,
      padding: 3,
      gap: 2,
      marginBottom: spacing.md,
    },
    segmentedScroll: { paddingRight: spacing.lg, marginBottom: spacing.md },
    segment: {
      flex: 1,
      minHeight: 34,
      paddingVertical: 7,
      paddingHorizontal: 4,
      borderRadius: radius.sm,
      alignItems: 'center',
      justifyContent: 'center',
    },
    segmentActive: { backgroundColor: colors.primary },
    segmentText: { fontSize: 11, lineHeight: 14, fontWeight: '700', color: colors.muted, textAlign: 'center' },
    segmentTextActive: { color: '#FFFFFF' },
    search: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      backgroundColor: colors.input,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      paddingHorizontal: spacing.md,
      height: 46,
      marginBottom: spacing.md,
    },
    searchInput: { flex: 1, fontSize: 14, color: colors.text },
    empty: { alignItems: 'center', paddingVertical: spacing.xxl, paddingHorizontal: spacing.lg },
    emptyIcon: {
      width: 62,
      height: 62,
      borderRadius: 22,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: spacing.md,
    },
    emptyTitle: { fontSize: 16, fontWeight: '800', color: colors.text, textAlign: 'center' },
    emptyMessage: { fontSize: 13, color: colors.muted, textAlign: 'center', marginTop: 5, lineHeight: 19 },
    loading: { paddingVertical: spacing.xxl * 2, alignItems: 'center', gap: spacing.md },
    loadingText: { color: colors.muted, fontSize: 13, fontWeight: '600' },
    keyValue: { flexDirection: 'row', gap: spacing.sm, paddingVertical: 6 },
    kvLabel: { fontSize: 11, color: colors.muted, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.3 },
    kvValue: { fontSize: 14, color: colors.text, fontWeight: '600', marginTop: 1, lineHeight: 20 },
    divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.md },
    progressTrack: { height: 7, borderRadius: radius.pill, backgroundColor: colors.cardAlt, overflow: 'hidden' },
    progressFill: { height: '100%', borderRadius: radius.pill },
    fab: {
      position: 'absolute',
      right: spacing.xl,
      bottom: spacing.xl,
      minWidth: 54,
      height: 54,
      borderRadius: 27,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: spacing.sm,
      paddingHorizontal: spacing.lg,
      ...shadow.raised,
    },
    fabLabel: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
    cached: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.warningSoft,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: radius.sm,
      marginBottom: spacing.md,
    },
    cachedText: { flex: 1, fontSize: 11, color: colors.warning, fontWeight: '600' },
    offline: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: '#92400E',
      paddingVertical: 6,
      paddingHorizontal: spacing.md,
    },
    offlineText: { color: '#FFFFFF', fontSize: 11, fontWeight: '600' },
  });
