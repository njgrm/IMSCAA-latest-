import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  Avatar,
  Badge,
  Card,
  ProgressBar,
} from '@/components/ui';
import {
  dayParts,
  formatDate,
  formatDateTime,
  formatTime,
  fullName,
  money,
  num,
  relativeFromNow,
  titleCase,
} from '@/lib/format';
import { type Palette, radius, spacing, useTheme, useThemedStyles } from '@/lib/theme';
import type { AttendanceRecord, Member, Requirement, Transaction } from '@/lib/types';

function useCardTheme() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return { colors, styles };
}

export function RequirementCard({
  requirement,
  registered,
  onPress,
}: {
  requirement: Requirement;
  registered?: boolean;
  onPress?: () => void;
}) {
  const { colors, styles } = useCardTheme();
  const { day, month } = dayParts(requirement.start_datetime);
  const amount = num(requirement.amount_due);
  const isFee = requirement.requirement_type === 'fee';

  return (
    <Card onPress={onPress} style={styles.reqCard}>
      <View style={styles.reqRow}>
        <View style={[styles.dateBlock, isFee && styles.dateBlockFee]}>
          <Text style={[styles.dateDay, isFee && styles.dateDayFee]}>{isFee ? '₱' : day}</Text>
          <Text style={[styles.dateMonth, isFee && styles.dateMonthFee]}>{isFee ? 'FEE' : month}</Text>
        </View>
        <View style={styles.reqBody}>
          <Text style={styles.reqTitle} numberOfLines={2}>
            {requirement.title}
          </Text>
          <View style={styles.metaRow}>
            <Ionicons name={isFee ? 'cash-outline' : 'time-outline'} size={13} color={colors.muted} style={styles.metaIcon} />
            <Text style={styles.metaText} numberOfLines={2}>
              {isFee
                ? `Due ${formatDate(requirement.end_datetime)} · ${money(amount)}`
                : `${formatDate(requirement.start_datetime)} · ${formatTime(requirement.start_datetime)}`}
            </Text>
          </View>
          {requirement.location && !isFee ? (
            <View style={styles.metaRow}>
              <Ionicons name="location-outline" size={13} color={colors.muted} style={styles.metaIcon} />
              <Text style={styles.metaText} numberOfLines={2}>
                {requirement.location}
              </Text>
            </View>
          ) : null}
          <View style={styles.badgeRow}>
            <Badge label={requirement.status} size="sm" />
            <Badge label={requirement.requirement_type} size="sm" />
            {registered ? <Badge label="registered" size="sm" /> : null}
          </View>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      </View>
    </Card>
  );
}

export function TransactionCard({
  transaction,
  memberName,
  feeTitle,
  onPress,
}: {
  transaction: Transaction;
  memberName?: string;
  feeTitle?: string;
  onPress?: () => void;
}) {
  const { colors, styles } = useCardTheme();
  const due = num(transaction.amount_due);
  const paid = num(transaction.amount_paid);
  const balance = num(transaction.balance ?? due - paid);
  const ratio = due > 0 ? paid / due : 0;

  return (
    <Card onPress={onPress} style={styles.txCard}>
      <View style={styles.txTop}>
        <View style={styles.flex}>
          <Text style={styles.txTitle} numberOfLines={2}>
            {memberName || feeTitle || transaction.description || 'Fee'}
          </Text>
          <Text style={styles.txSub} numberOfLines={2}>
            {feeTitle && memberName ? feeTitle : transaction.description || titleCase(transaction.type)}
          </Text>
        </View>
        <Badge label={transaction.payment_status} size="sm" />
      </View>
      <View style={styles.txAmounts}>
        <Text style={styles.txPaid}>{money(paid)}</Text>
        <Text style={styles.txDue}> of {money(due)}</Text>
        {balance > 0 ? <Text style={styles.txBalance}> · {money(balance)} left</Text> : null}
      </View>
      <ProgressBar value={ratio} color={transaction.payment_status === 'paid' ? colors.primaryMid : colors.accent} />
      {transaction.due_date ? (
        <View style={styles.txFooter}>
          <Ionicons name="calendar-outline" size={12} color={colors.muted} />
          <Text style={styles.txDueText}>Due {formatDate(transaction.due_date)}</Text>
          <Text style={styles.txRel}>{relativeFromNow(transaction.due_date)}</Text>
        </View>
      ) : null}
    </Card>
  );
}

export function AttendanceCard({
  record,
  onPress,
  showMember,
}: {
  record: AttendanceRecord;
  onPress?: () => void;
  showMember?: boolean;
}) {
  const { colors, styles } = useCardTheme();
  const status = record.attendance_status;
  const visual =
    status === 'absent'
      ? { icon: 'close' as const, fg: colors.danger, bg: colors.dangerSoft }
      : status === 'excused'
        ? { icon: 'shield-checkmark' as const, fg: colors.purple, bg: colors.purpleSoft }
        : status === 'late'
          ? { icon: 'time' as const, fg: colors.warning, bg: colors.warningSoft }
          : { icon: 'checkmark' as const, fg: colors.primaryMid, bg: colors.primarySoft };

  return (
    <Card onPress={onPress} style={styles.attCard}>
      <View style={styles.attRow}>
        <View style={[styles.attIcon, { backgroundColor: visual.bg }]}>
          <Ionicons name={visual.icon} size={18} color={visual.fg} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.attTitle} numberOfLines={2}>
            {record.event_title}
          </Text>
          {showMember ? (
            <Text style={styles.attMember} numberOfLines={2}>
              {record.user_fname} {record.user_lname}
            </Text>
          ) : null}
          <Text style={styles.attSub} numberOfLines={2}>
            {formatDateTime(record.scan_datetime)}
            {record.slot_name ? ` · ${record.slot_name}` : ''}
          </Text>
          {record.notes ? (
            <Text style={styles.attNotes} numberOfLines={2}>
              {record.notes}
            </Text>
          ) : null}
          <View style={styles.attStatus}>
            <Badge label={status} size="sm" />
          </View>
        </View>
      </View>
    </Card>
  );
}

export function MemberRow({ member, onPress }: { member: Member; onPress?: () => void }) {
  const { colors, styles } = useCardTheme();
  const yearLabel = member.year ? `Year ${member.year}` : '';
  return (
    <Card onPress={onPress} padded={false} style={styles.memberRow}>
      <View style={styles.memberInner}>
        <Avatar name={fullName(member)} size={42} />
        <View style={styles.flex}>
          <View style={styles.memberTitleRow}>
            <Text style={styles.memberName} numberOfLines={2}>
              {fullName(member)}
            </Text>
            <Badge label={member.role} size="sm" />
          </View>
          <Text style={styles.memberSchool} numberOfLines={1}>
            {member.school_id}
          </Text>
          <Text style={styles.memberMeta}>
            {[member.course || 'No course', yearLabel].filter(Boolean).join(' · ')}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={17} color={colors.muted} />
      </View>
    </Card>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    reqCard: { marginBottom: spacing.md, padding: spacing.md },
    reqRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    dateBlock: {
      width: 54,
      height: 60,
      borderRadius: radius.md,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    dateBlockFee: { backgroundColor: colors.accentSoft },
    dateDay: { fontSize: 19, fontWeight: '800', color: colors.primaryMid, letterSpacing: -0.5 },
    dateDayFee: { fontSize: 18, color: colors.accent },
    dateMonth: { fontSize: 9, fontWeight: '800', color: colors.primaryMid, letterSpacing: 0.6 },
    dateMonthFee: { color: colors.accent },
    reqBody: { flex: 1, gap: 3 },
    reqTitle: { fontSize: 14, fontWeight: '700', color: colors.text, lineHeight: 19 },
    metaRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 4 },
    metaIcon: { marginTop: 2 },
    metaText: { fontSize: 11, lineHeight: 15, color: colors.muted, flex: 1 },
    badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 3 },
    txCard: { marginBottom: spacing.md, padding: spacing.md, gap: spacing.sm },
    txTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
    flex: { flex: 1 },
    txTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
    txSub: { fontSize: 11, color: colors.muted, marginTop: 2 },
    txAmounts: { flexDirection: 'row', alignItems: 'baseline' },
    txPaid: { fontSize: 17, fontWeight: '800', color: colors.primaryMid },
    txDue: { fontSize: 12, color: colors.muted, fontWeight: '600' },
    txBalance: { fontSize: 12, color: colors.accent, fontWeight: '700' },
    txFooter: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
    txDueText: { fontSize: 10, color: colors.muted },
    txRel: { fontSize: 10, color: colors.muted, marginLeft: 'auto' },
    attCard: { marginBottom: spacing.sm, padding: spacing.md },
    attRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
    attIcon: {
      width: 36,
      height: 36,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    attTitle: { fontSize: 13, lineHeight: 18, fontWeight: '700', color: colors.text },
    attMember: { fontSize: 11, lineHeight: 15, color: colors.textSoft, marginTop: 3 },
    attSub: { fontSize: 10.5, lineHeight: 14, color: colors.muted, marginTop: 2 },
    attNotes: { fontSize: 10, lineHeight: 14, color: colors.textSoft, marginTop: 3, fontStyle: 'italic' },
    attStatus: { alignSelf: 'flex-start', marginTop: 6 },
    memberRow: { marginBottom: spacing.sm },
    memberInner: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
    memberTitleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
    memberName: { flex: 1, fontSize: 13.5, lineHeight: 18, fontWeight: '700', color: colors.text },
    memberSchool: { fontSize: 10.5, lineHeight: 14, color: colors.muted, marginTop: 2 },
    memberMeta: { fontSize: 10.5, lineHeight: 14.5, color: colors.textSoft, marginTop: 2 },
  });
