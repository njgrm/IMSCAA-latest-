import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui';
import { type Palette, radius, spacing, useTheme, useThemedStyles } from '@/lib/theme';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const pad = (value: number) => String(value).padStart(2, '0');

function parseValue(value?: string | null): Date | null {
  if (!value) return null;
  const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), Number(match[4]), Number(match[5]));
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatValue(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatDisplay(date: Date): string {
  return date.toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1, date.getHours(), date.getMinutes());
}

function buildCells(month: Date): Array<number | null> {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: Array<number | null> = [];
  for (let index = 0; index < first.getDay(); index += 1) cells.push(null);
  for (let day = 1; day <= daysInMonth; day += 1) cells.push(day);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function DateTimeField({
  label,
  value,
  onChange,
  placeholder = 'Pick a date and time',
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Date>(() => parseValue(value) ?? new Date());

  const parsed = parseValue(value);
  const month = startOfMonth(draft);
  const cells = buildCells(month);
  const today = new Date();

  const openPicker = () => {
    setDraft(parseValue(value) ?? new Date());
    setOpen(true);
  };

  const selectDay = (day: number) => {
    setDraft((current) => new Date(current.getFullYear(), current.getMonth(), day, current.getHours(), current.getMinutes()));
  };

  const changeMonth = (offset: number) => {
    setDraft((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1, current.getHours(), current.getMinutes()));
  };

  const changeHour = (offset: number) => {
    setDraft((current) => {
      const next = new Date(current);
      next.setHours((current.getHours() + offset + 24) % 24);
      return next;
    });
  };

  const changeMinute = (offset: number) => {
    setDraft((current) => {
      const next = new Date(current);
      const minutes = current.getMinutes() + offset * 5;
      next.setMinutes((minutes + 60) % 60);
      return next;
    });
  };

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        onPress={openPicker}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${parsed ? formatDisplay(parsed) : placeholder}`}
        style={({ pressed }) => [styles.inputWrap, pressed && styles.pressed]}
      >
        <Text style={[styles.valueText, !parsed && styles.placeholderText]} numberOfLines={1}>
          {parsed ? formatDisplay(parsed) : placeholder}
        </Text>
        <View style={styles.iconBadge}>
          <Ionicons name="calendar-outline" size={18} color={colors.primaryMid} />
        </View>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <View style={styles.sheetHeader}>
              <View>
                <Text style={styles.sheetTitle}>Choose date & time</Text>
                <Text style={styles.sheetSubtitle}>{MONTHS[month.getMonth()]} {month.getFullYear()}</Text>
              </View>
              <Pressable onPress={() => setOpen(false)} hitSlop={10} accessibilityLabel="Close date picker">
                <Ionicons name="close" size={20} color={colors.muted} />
              </Pressable>
            </View>

            <View style={styles.monthRow}>
              <Pressable onPress={() => changeMonth(-1)} style={styles.monthButton} accessibilityLabel="Previous month">
                <Ionicons name="chevron-back" size={18} color={colors.textSoft} />
              </Pressable>
              <Text style={styles.monthLabel}>{MONTHS[month.getMonth()]} {month.getFullYear()}</Text>
              <Pressable onPress={() => changeMonth(1)} style={styles.monthButton} accessibilityLabel="Next month">
                <Ionicons name="chevron-forward" size={18} color={colors.textSoft} />
              </Pressable>
            </View>

            <View style={styles.weekRow}>
              {WEEKDAYS.map((day, index) => (
                <Text key={`${day}-${index}`} style={styles.weekday}>{day}</Text>
              ))}
            </View>

            <View style={styles.grid}>
              {cells.map((day, index) => {
                if (day === null) return <View key={`empty-${index}`} style={styles.dayCell} />;
                const active = draft.getDate() === day;
                const isToday =
                  today.getFullYear() === month.getFullYear() &&
                  today.getMonth() === month.getMonth() &&
                  today.getDate() === day;
                return (
                  <Pressable
                    key={`day-${day}`}
                    onPress={() => selectDay(day)}
                    accessibilityRole="button"
                    accessibilityLabel={`${MONTHS[month.getMonth()]} ${day}`}
                    style={({ pressed }) => [styles.dayCell, active && styles.dayActive, isToday && !active && styles.dayToday, pressed && styles.pressed]}
                  >
                    <Text style={[styles.dayText, active && styles.dayTextActive]}>{day}</Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.timeRow}>
              <View style={styles.timeCard}>
                <Text style={styles.timeLabel}>HOUR</Text>
                <View style={styles.stepperRow}>
                  <Pressable onPress={() => changeHour(-1)} style={styles.stepButton} accessibilityLabel="Earlier hour">
                    <Ionicons name="remove" size={18} color={colors.text} />
                  </Pressable>
                  <Text style={styles.timeValue}>{pad(draft.getHours())}</Text>
                  <Pressable onPress={() => changeHour(1)} style={styles.stepButton} accessibilityLabel="Later hour">
                    <Ionicons name="add" size={18} color={colors.text} />
                  </Pressable>
                </View>
              </View>
              <View style={styles.timeCard}>
                <Text style={styles.timeLabel}>MINUTE</Text>
                <View style={styles.stepperRow}>
                  <Pressable onPress={() => changeMinute(-1)} style={styles.stepButton} accessibilityLabel="Earlier minute">
                    <Ionicons name="remove" size={18} color={colors.text} />
                  </Pressable>
                  <Text style={styles.timeValue}>{pad(draft.getMinutes())}</Text>
                  <Pressable onPress={() => changeMinute(1)} style={styles.stepButton} accessibilityLabel="Later minute">
                    <Ionicons name="add" size={18} color={colors.text} />
                  </Pressable>
                </View>
              </View>
            </View>

            <View style={styles.footerRow}>
              <Button title="Cancel" variant="ghost" onPress={() => setOpen(false)} style={styles.flex} />
              <Button
                title="Set date"
                icon="checkmark-outline"
                onPress={() => {
                  onChange(formatValue(draft));
                  setOpen(false);
                }}
                style={styles.flex}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    field: { gap: 6, marginBottom: spacing.md },
    label: { fontSize: 12, fontWeight: '700', color: colors.textSoft, letterSpacing: 0.2 },
    inputWrap: {
      backgroundColor: colors.input,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      flexDirection: 'row',
      alignItems: 'center',
      paddingLeft: spacing.md,
      paddingRight: spacing.sm,
      minHeight: 50,
    },
    valueText: { flex: 1, fontSize: 15, color: colors.text, paddingVertical: 14, paddingRight: spacing.sm },
    placeholderText: { color: colors.muted },
    iconBadge: {
      width: 34,
      height: 34,
      borderRadius: radius.sm,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressed: { opacity: 0.82 },
    flex: { flex: 1 },
    backdrop: { flex: 1, backgroundColor: 'rgba(3,7,18,0.65)', justifyContent: 'center', padding: spacing.lg },
    sheet: {
      backgroundColor: colors.card,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.lg,
      maxWidth: 520,
      width: '100%',
      alignSelf: 'center',
    },
    sheetHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: spacing.sm },
    sheetTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
    sheetSubtitle: { fontSize: 11.5, color: colors.muted, marginTop: 2 },
    monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: spacing.sm },
    monthButton: {
      width: 36,
      height: 36,
      borderRadius: radius.sm,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.cardAlt,
      borderWidth: 1,
      borderColor: colors.border,
    },
    monthLabel: { fontSize: 14, fontWeight: '800', color: colors.text },
    weekRow: { flexDirection: 'row', marginTop: spacing.xs },
    weekday: { width: `${100 / 7}%`, textAlign: 'center', fontSize: 10, fontWeight: '800', color: colors.muted, paddingVertical: 4 },
    grid: { flexDirection: 'row', flexWrap: 'wrap' },
    dayCell: {
      width: `${100 / 7}%`,
      height: 40,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radius.sm,
    },
    dayActive: { backgroundColor: colors.primary },
    dayToday: { borderWidth: 1, borderColor: colors.primaryMid },
    dayText: { fontSize: 13.5, fontWeight: '600', color: colors.text },
    dayTextActive: { color: '#FFFFFF', fontWeight: '800' },
    timeRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
    timeCard: {
      flex: 1,
      backgroundColor: colors.cardAlt,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      padding: spacing.sm,
    },
    timeLabel: { fontSize: 9.5, fontWeight: '800', color: colors.muted, letterSpacing: 0.6, textAlign: 'center' },
    stepperRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
    stepButton: {
      width: 32,
      height: 32,
      borderRadius: radius.sm,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.input,
      borderWidth: 1,
      borderColor: colors.border,
    },
    timeValue: { fontSize: 20, fontWeight: '800', color: colors.text, letterSpacing: -0.5 },
    footerRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  });
