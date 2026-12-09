import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Badge,
  Button,
  Card,
  Divider,
  EmptyState,
  ErrorView,
  LoadingView,
  Screen,
  Segmented,
  SectionTitle,
} from '@/components/ui';
import { apiPost } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDateTime, titleCase } from '@/lib/format';
import { type Palette, radius, spacing, useTheme, useThemedStyles } from '@/lib/theme';
import { useToast } from '@/lib/toast';
import type { ApprovalRequest } from '@/lib/types';
import { useApiQuery } from '@/lib/useApi';

type Filter = 'pending' | 'history';

export default function ApprovalsScreen() {
  const { role, user } = useAuth();
  const toast = useToast();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [filter, setFilter] = useState<Filter>('pending');
  const requests = useApiQuery<ApprovalRequest[]>('approvals', '/get_deletion_requests.php');

  const list = requests.data ?? [];
  const pending = useMemo(() => list.filter((item) => item.status === 'pending'), [list]);
  const history = useMemo(() => list.filter((item) => item.status !== 'pending'), [list]);
  const visible = filter === 'pending' ? pending : history;

  const decide = (request: ApprovalRequest, decision: 'approved' | 'denied') => {
    const verb = decision === 'approved' ? 'Approve' : 'Deny';
    const effect =
      decision === 'approved'
        ? request.type === 'transaction'
          ? 'This will void the obligation.'
          : 'This will permanently delete the selected records.'
        : 'The request will be closed without changes.';
    Alert.alert(`${verb} request`, `${effect} Continue?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: verb,
        style: decision === 'denied' ? 'destructive' : 'default',
        onPress: async () => {
          try {
            await apiPost(decision === 'approved' ? '/approve_deletion_request.php' : '/deny_deletion_request.php', { request_id: request.request_id });
            toast.success(`Request ${decision}.`);
            requests.reload();
          } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Could not update the request.');
          }
        },
      },
    ]);
  };

  const cancel = async (request: ApprovalRequest) => {
    try {
      await apiPost('/cancel_deletion_request.php', { request_id: request.request_id });
      toast.success('Request cancelled.');
      requests.reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not cancel the request.');
    }
  };

  if (requests.loading && !requests.data) return <LoadingView label="Loading approvals…" />;
  if (requests.error && !requests.data) return <ErrorView message={requests.error} onRetry={requests.reload} />;

  return (
    <Screen refreshing={requests.refreshing} onRefresh={requests.refresh}>
      <AppHeader
        title="Approvals"
        subtitle={role === 'adviser' ? 'Adviser decision queue' : 'Your requests'}
        back
        onBack={() => router.back()}
        right={pending.length > 0 ? <Badge label={`${pending.length} pending`} /> : undefined}
      />

      <Segmented
        value={filter}
        onChange={setFilter}
        options={[
          { label: `Pending ${pending.length}`, value: 'pending' },
          { label: `History ${history.length}`, value: 'history' },
        ]}
      />

      {visible.map((request) => {
        const isMine = request.requested_by === user?.user_id;
        return (
          <Card key={request.request_id} style={styles.card}>
            <View style={styles.top}>
              <View style={styles.icon}>
                <Ionicons
                  name={request.type === 'transaction' ? 'cash-outline' : request.type === 'attendance' ? 'checkmark-done-outline' : request.type === 'user' ? 'person-remove-outline' : 'document-text-outline'}
                  size={19}
                  color={colors.primaryDark}
                />
              </View>
              <View style={styles.flex}>
                <Text style={styles.title} numberOfLines={1}>{request.target_summary || `${titleCase(request.type)} #${request.target_id}`}</Text>
                <Text style={styles.meta}>Requested by {request.requested_by_fname} {request.requested_by_lname} · {formatDateTime(request.requested_at)}</Text>
              </View>
              <Badge label={request.status} />
            </View>

            <View style={styles.chips}>
              <Badge label={request.type} size="sm" />
              <Badge label={request.approval_type || 'delete'} size="sm" />
            </View>

            {request.reason ? <Text style={styles.reason}>“{request.reason}”</Text> : null}

            {request.status !== 'pending' ? (
              <Text style={styles.decision}>
                {titleCase(request.status)} by {[request.approved_by_fname, request.approved_by_lname].filter(Boolean).join(' ') || 'adviser'}
                {request.approved_at ? ` · ${formatDateTime(request.approved_at)}` : ''}
              </Text>
            ) : null}

            {request.status === 'pending' && role === 'adviser' ? (
              <View style={styles.actions}>
                <Button title="Approve" icon="checkmark" variant="secondary" compact onPress={() => decide(request, 'approved')} style={styles.flex} />
                <Button title="Deny" icon="close" variant="danger" compact onPress={() => decide(request, 'denied')} style={styles.flex} />
              </View>
            ) : null}

            {request.status === 'pending' && role !== 'adviser' && isMine ? (
              <Button title="Cancel my request" variant="ghost" compact onPress={() => cancel(request)} style={{ marginTop: spacing.sm }} />
            ) : null}
          </Card>
        );
      })}

      {visible.length === 0 ? (
        <EmptyState
          icon="checkmark-done-outline"
          title={filter === 'pending' ? 'No pending approvals' : 'No processed requests'}
          message={filter === 'pending' ? 'Deletion and void requests from officers will appear here.' : undefined}
        />
      ) : null}

      <SectionTitle title="How approvals work" />
      <Card style={styles.help}>
        <Text style={styles.helpText}>
          Officers cannot delete records directly. They submit a reason; the adviser approves or denies it here. Every decision
          is recorded in the audit history.
        </Text>
      </Card>
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    card: { padding: spacing.md, marginBottom: spacing.sm },
    top: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    icon: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
    title: { fontSize: 13, fontWeight: '800', color: colors.text },
    meta: { fontSize: 10, color: colors.muted, marginTop: 2 },
    chips: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
    reason: { fontSize: 11.5, color: colors.textSoft, fontStyle: 'italic', marginTop: spacing.sm },
    decision: { fontSize: 10.5, color: colors.muted, marginTop: spacing.sm },
    actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
    help: { padding: spacing.md },
    helpText: { fontSize: 11, color: colors.muted, lineHeight: 16 },
  });
