import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Avatar,
  Badge,
  Button,
  Card,
  Divider,
  Input,
  Screen,
  SectionTitle,
} from '@/components/ui';
import { apiPost } from '@/lib/api';
import { formatDateTime, formatTime, titleCase } from '@/lib/format';
import { type Palette, radius, spacing, useTheme, useThemedStyles } from '@/lib/theme';
import { useToast } from '@/lib/toast';
import type { AttendanceRecord, TimeSlot } from '@/lib/types';

interface ActiveEvent {
  requirement_id: number;
  title: string;
  description?: string;
  start_datetime: string;
  end_datetime: string;
  location: string;
  status: string;
  time_slots: TimeSlot[];
}

interface VerifyResponse {
  success: boolean;
  user: {
    user_id: number;
    user_fname: string;
    user_lname: string;
    school_id: string;
    course?: string | null;
    year?: string | number | null;
    section?: string | null;
    email?: string | null;
    avatar?: string | null;
  };
  active_events: ActiveEvent[];
  existing_attendance: AttendanceRecord[];
}

interface RecordResponse {
  success: boolean;
  message?: string;
  warnings?: string[];
  attendance_record?: AttendanceRecord;
}

const STATUSES = ['present', 'late', 'excused', 'absent'];

export default function QrScannerScreen() {
  const toast = useToast();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [permission, requestPermission] = useCameraPermissions();
  const [focused, setFocused] = useState(false);
  const [torch, setTorch] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [verified, setVerified] = useState<VerifyResponse | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [sessionBlocked, setSessionBlocked] = useState(false);

  const [eventId, setEventId] = useState<number | null>(null);
  const [slotId, setSlotId] = useState<number | null>(null);
  const [status, setStatus] = useState('present');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<RecordResponse | null>(null);

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, [])
  );

  const reset = () => {
    setVerified(null);
    setScanError(null);
    setResult(null);
    setScanning(false);
    setSessionBlocked(false);
    setEventId(null);
    setSlotId(null);
    setStatus('present');
    setNotes('');
  };

  const onScan = async (data: string) => {
    if (scanning || verified || sessionBlocked) return;
    setScanning(true);
    setScanError(null);
    try {
      const response = await apiPost<VerifyResponse>('/verify_qr_code.php', { qr_code_data: data });
      setVerified(response);
      const firstEvent = response.active_events?.[0];
      setEventId(firstEvent?.requirement_id ?? null);
      setSlotId(firstEvent?.time_slots?.[0]?.slot_id ?? null);
    } catch (error) {
      setScanError(error instanceof Error ? error.message : 'This QR code could not be verified.');
      setSessionBlocked(true);
    } finally {
      setScanning(false);
    }
  };

  const save = async () => {
    if (!verified) return;
    if (!eventId) {
      toast.error('Select an active event first.');
      return;
    }
    setSaving(true);
    try {
      const response = await apiPost<RecordResponse>('/record_attendance.php', {
        user_id: verified.user.user_id,
        requirement_id: eventId,
        slot_id: slotId,
        attendance_status: status,
        notes: notes.trim(),
      });
      setResult(response);
      toast.success('Attendance saved.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not record attendance.');
    } finally {
      setSaving(false);
    }
  };

  const selectedEvent = verified?.active_events.find((item) => item.requirement_id === eventId);

  return (
    <Screen>
      <AppHeader title="QR check-in" subtitle="Scan a member's personal code" back onBack={() => router.back()} />

      {!permission ? (
        <View style={styles.center}><ActivityIndicator color={colors.primary} /></View>
      ) : !permission.granted ? (
        <Card style={styles.permission}>
          <View style={styles.permIcon}><Ionicons name="camera-outline" size={26} color={colors.primary} /></View>
          <Text style={styles.permTitle}>Camera permission needed</Text>
          <Text style={styles.permText}>IMSCCA uses the camera only to scan member QR codes for attendance.</Text>
          <Button title="Allow camera" onPress={requestPermission} style={{ marginTop: spacing.md }} />
        </Card>
      ) : result ? (
        <Card style={styles.result}>
          <View style={styles.successIcon}><Ionicons name="checkmark" size={26} color={colors.white} /></View>
          <Text style={styles.resultTitle}>Attendance recorded</Text>
          <Text style={styles.resultSub}>
            {verified?.user.user_fname} {verified?.user.user_lname} · {titleCase(status)}
          </Text>
          <Text style={styles.resultMeta}>{selectedEvent?.title}</Text>
          {(result.warnings ?? []).length > 0 ? (
            <View style={styles.warnings}>
              {(result.warnings ?? []).map((warning) => (
                <Text key={warning} style={styles.warningText}>• {warning}</Text>
              ))}
            </View>
          ) : null}
          <Button title="Scan next member" icon="scan-outline" onPress={reset} style={{ marginTop: spacing.lg }} />
        </Card>
      ) : verified ? (
        <>
          <Card style={styles.memberCard}>
            <Avatar name={`${verified.user.user_fname} ${verified.user.user_lname}`} size={54} />
            <View style={styles.flex}>
              <Text style={styles.memberName}>{verified.user.user_fname} {verified.user.user_lname}</Text>
              <Text style={styles.memberMeta}>{verified.user.school_id} · {verified.user.course || '—'} {verified.user.year ? `· ${verified.user.year}` : ''}</Text>
              <Text style={styles.memberMeta}>{verified.user.email}</Text>
            </View>
            <Badge label="verified" />
          </Card>

          {(verified.existing_attendance ?? []).length > 0 ? (
            <Card style={styles.existing}>
              <Ionicons name="alert-circle-outline" size={17} color={colors.warning} />
              <Text style={styles.existingText}>
                Already recorded today: {verified.existing_attendance.map((item) => `${item.event_title} (${item.attendance_status})`).join(', ')}. Saving again updates the record.
              </Text>
            </Card>
          ) : null}

          <SectionTitle title="Active events today" />
          {(verified.active_events ?? []).length === 0 ? (
            <Card style={styles.notice}>
              <Ionicons name="calendar-outline" size={18} color={colors.warning} />
              <Text style={styles.noticeText}>
                There are no events scheduled for today. Create an event for today in Requirements before checking members in.
              </Text>
            </Card>
          ) : null}

          {(verified.active_events ?? []).map((event) => {
            const active = eventId === event.requirement_id;
            return (
              <Pressable
                key={event.requirement_id}
                onPress={() => {
                  setEventId(event.requirement_id);
                  setSlotId(event.time_slots?.[0]?.slot_id ?? null);
                }}
              >
                <Card style={[styles.eventCard, active && styles.eventActive]}>
                  <View style={[styles.radio, active && styles.radioActive]}>
                    {active ? <Ionicons name="checkmark" size={13} color={colors.white} /> : null}
                  </View>
                  <View style={styles.flex}>
                    <Text style={styles.eventTitle}>{event.title}</Text>
                    <Text style={styles.eventMeta}>{formatTime(event.start_datetime)} – {formatTime(event.end_datetime)} · {event.location || 'Venue TBA'}</Text>
                  </View>
                  <Badge label={event.status} size="sm" />
                </Card>
              </Pressable>
            );
          })}

          {selectedEvent ? (
            <>
              <SectionTitle title="Time slot" />
              <View style={styles.chips}>
                <Pressable onPress={() => setSlotId(null)} style={[styles.chip, slotId === null && styles.chipActive]}>
                  <Text style={[styles.chipText, slotId === null && styles.chipTextActive]}>No slot</Text>
                </Pressable>
                {(selectedEvent.time_slots ?? []).map((slot) => (
                  <Pressable key={slot.slot_id} onPress={() => setSlotId(slot.slot_id)} style={[styles.chip, slotId === slot.slot_id && styles.chipActive]}>
                    <Text style={[styles.chipText, slotId === slot.slot_id && styles.chipTextActive]}>
                      {slot.slot_name} · {slot.start_time.slice(0, 5)}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <SectionTitle title="Status" />
              <View style={styles.chips}>
                {STATUSES.map((option) => (
                  <Pressable key={option} onPress={() => setStatus(option)} style={[styles.chip, status === option && styles.chipActive]}>
                    <Text style={[styles.chipText, status === option && styles.chipTextActive]}>{titleCase(option)}</Text>
                  </Pressable>
                ))}
              </View>

              <Input label="NOTES (OPTIONAL)" value={notes} onChangeText={setNotes} placeholder="e.g. Walk-in, adviser approved" />
              <Button title={saving ? 'Saving…' : 'Record attendance'} icon="checkmark-circle-outline" onPress={save} loading={saving} />
              <Button title="Cancel and scan again" variant="ghost" onPress={reset} style={{ marginTop: spacing.sm }} />
            </>
          ) : null}
        </>
      ) : scanError ? (
        <Card style={styles.permission}>
          <View style={[styles.permIcon, { backgroundColor: colors.dangerSoft }]}>
            <Ionicons name="qr-code-outline" size={26} color={colors.danger} />
          </View>
          <Text style={styles.permTitle}>QR not recognized</Text>
          <Text style={styles.permText}>{scanError}</Text>
          <Button title="Try again" onPress={reset} style={{ marginTop: spacing.md }} />
        </Card>
      ) : (
        <View style={styles.cameraWrap}>
          {focused ? (
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              enableTorch={torch}
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={scanning ? undefined : ({ data }) => void onScan(data)}
            />
          ) : null}
          <View style={styles.frame} pointerEvents="none" />
          <View style={styles.cameraTop}>
            <View style={styles.cameraBadge}>
              <View style={styles.liveDot} />
              <Text style={styles.cameraBadgeText}>{scanning ? 'Verifying…' : 'Point at the member QR'}</Text>
            </View>
            <Pressable onPress={() => setTorch((value) => !value)} style={styles.torch}>
              <Ionicons name={torch ? 'flashlight' : 'flashlight-outline'} size={20} color={colors.white} />
            </Pressable>
          </View>
        </View>
      )}

      {!result && !verified && !scanError ? (
        <>
          <Card style={styles.tip}>
            <Ionicons name="information-circle-outline" size={17} color={colors.primary} />
            <Text style={styles.tipText}>
              Members open Profile → My QR code. Only active events dated today can receive attendance.
            </Text>
          </Card>
          {permission?.granted ? <Text style={styles.updated}>Scanner ready · {formatDateTime(new Date().toISOString())}</Text> : null}
        </>
      ) : null}
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    center: { paddingVertical: spacing.xxl, alignItems: 'center' },
    permission: { alignItems: 'center', padding: spacing.xl },
    permIcon: { width: 62, height: 62, borderRadius: 22, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
    permTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
    permText: { fontSize: 12, color: colors.muted, textAlign: 'center', lineHeight: 18, marginTop: 5 },
    cameraWrap: { height: 360, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: '#000' },
    frame: {
      position: 'absolute',
      top: 60,
      left: '18%',
      right: '18%',
      bottom: 60,
      borderWidth: 2,
      borderColor: colors.primaryMid,
      borderRadius: radius.lg,
    },
    cameraTop: { position: 'absolute', top: 12, left: 12, right: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    cameraBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: spacing.md, paddingVertical: 7, borderRadius: radius.pill },
    cameraBadgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
    liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.primaryMid },
    torch: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
    memberCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
    memberName: { fontSize: 16, fontWeight: '900', color: colors.text },
    memberMeta: { fontSize: 11, color: colors.muted, marginTop: 2 },
    existing: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', padding: spacing.md, marginTop: spacing.sm, backgroundColor: colors.warningSoft, borderColor: colors.warning },
    existingText: { flex: 1, fontSize: 10.5, color: colors.warning, lineHeight: 16, fontWeight: '600' },
    notice: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', padding: spacing.md },
    noticeText: { flex: 1, fontSize: 11, color: colors.warning, lineHeight: 17, fontWeight: '600' },
    eventCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, marginBottom: spacing.sm },
    eventActive: { borderColor: colors.primaryMid, backgroundColor: colors.primarySoft },
    radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
    radioActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    eventTitle: { fontSize: 13, fontWeight: '800', color: colors.text },
    eventMeta: { fontSize: 10, color: colors.muted, marginTop: 2 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.sm },
    chip: { paddingHorizontal: spacing.md, height: 36, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.input, justifyContent: 'center' },
    chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    chipText: { fontSize: 11, fontWeight: '700', color: colors.textSoft },
    chipTextActive: { color: '#FFFFFF' },
    result: { alignItems: 'center', padding: spacing.xl },
    successIcon: { width: 62, height: 62, borderRadius: 31, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
    resultTitle: { fontSize: 19, fontWeight: '900', color: colors.text },
    resultSub: { fontSize: 13, color: colors.primaryMid, fontWeight: '700', marginTop: 3 },
    resultMeta: { fontSize: 11, color: colors.muted, marginTop: 2 },
    warnings: { alignSelf: 'stretch', backgroundColor: colors.warningSoft, borderRadius: radius.sm, padding: spacing.md, marginTop: spacing.md },
    warningText: { fontSize: 10.5, color: colors.warning, lineHeight: 16, fontWeight: '600' },
    tip: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', padding: spacing.md, marginTop: spacing.md },
    tipText: { flex: 1, fontSize: 10.5, color: colors.muted, lineHeight: 16 },
    updated: { fontSize: 10, color: colors.muted, textAlign: 'center', marginTop: spacing.md },
  });
