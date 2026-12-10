import { money, titleCase } from './format';
import type { HistoryItem } from './types';

export type HistoryCategory = 'Session' | 'Payment' | 'Attendance' | 'Member' | 'Requirement' | 'Club' | 'Request' | 'Activity';

const TITLES: Record<string, string> = {
  login: 'Signed in',
  logout: 'Signed out',
  mobile_login: 'Signed in',
  mobile_logout: 'Signed out',
  payment_recorded: 'Payment recorded',
  record_payment: 'Payment recorded',
  payment_voided: 'Payment voided',
  void_payment: 'Payment voided',
  payment_proof_uploaded: 'Payment proof uploaded',
  payment_proof_verified: 'Payment proof verified',
  payment_proof_rejected: 'Payment proof rejected',
  upload_payment_proof: 'Payment proof uploaded',
  review_payment_proof: 'Payment proof reviewed',
  transaction_corrected: 'Transaction corrected',
  transaction_voided: 'Transaction voided',
  correct_transaction: 'Transaction corrected',
  void_transaction: 'Transaction voided',
  add_transaction: 'Transaction created',
  attendance_recorded: 'Attendance recorded',
  attendance_recorded_outside_window: 'Attendance recorded',
  attendance_recorded_unregistered: 'Attendance recorded',
  record_attendance: 'Attendance recorded',
  verify_qr_code: 'QR code verified',
  generate_qr_code: 'QR code generated',
  add_requirement: 'Requirement created',
  update_requirement: 'Requirement updated',
  delete_requirement: 'Requirement deleted',
  add_deletion_request: 'Deletion requested',
  approve_deletion_request: 'Deletion approved',
  deny_deletion_request: 'Deletion denied',
  update_user: 'Member updated',
  delete_user: 'Member removed',
  member_invited: 'Member invited',
  member_imported: 'Members imported',
  account_registered: 'Account registered',
  club_registered: 'Club registered',
  create_member_invite: 'Member invited',
};

function hasValue(value: unknown): boolean {
  return value !== null && value !== undefined && value !== '';
}

function friendlyMethod(value: string): string {
  const method = value.toLowerCase();
  if (method.includes('gcash')) return 'GCash';
  if (method.includes('maya') || method.includes('paymaya')) return 'Maya';
  if (method.includes('bank')) return 'Bank transfer';
  if (method.includes('card')) return 'Card';
  if (method.includes('cash')) return 'Cash';
  return titleCase(value);
}

function fileName(path: string): string {
  return path.split(/[\\/]/).pop() || path;
}

/** Category shown on the badge; never repeats the card title. */
export function historyCategory(item: HistoryItem): HistoryCategory {
  const action = (item.action || '').toLowerCase();
  const entity = (item.entity_type || '').toLowerCase();
  const value = `${action} ${entity}`;

  if (['login', 'logout', 'mobile_login', 'mobile_logout'].includes(action) || value.includes('login') || value.includes('logout')) {
    return 'Session';
  }
  if (value.includes('payment') || value.includes('transaction') || value.includes('fee')) return 'Payment';
  if (value.includes('attendance') || value.includes('qr')) return 'Attendance';
  if (value.includes('member') || value.includes('user') || value.includes('invite') || value.includes('account')) return 'Member';
  if (value.includes('requirement') || value.includes('event')) return 'Requirement';
  if (value.includes('club')) return 'Club';
  if (value.includes('delete') || value.includes('request') || value.includes('approve') || value.includes('deny')) return 'Request';
  return 'Activity';
}

export function historyTitle(item: HistoryItem): string {
  const action = (item.action || '').toLowerCase();
  if (TITLES[action]) return TITLES[action];
  if (action.includes('logout')) return 'Signed out';
  if (action.includes('login')) return 'Signed in';
  if (action.startsWith('payment_proof_')) return `Payment proof ${titleCase(action.replace('payment_proof_', ''))}`;
  if (action.startsWith('attendance_recorded')) return 'Attendance recorded';
  return titleCase(item.action || item.entity_type || 'Activity');
}

export function historyActorLine(item: HistoryItem): string {
  const actor = (item.actor_name || '').trim();
  const subject = (item.subject_name || '').trim();
  if (!actor && !subject) return 'System';
  if (!subject || actor.toLowerCase() === subject.toLowerCase()) return actor || subject;
  return `${actor} → ${subject}`;
}

/** Converts audit metadata into short, human-readable detail text. */
export function historyDetail(item: HistoryItem): string | null {
  const m = item.metadata ?? {};
  const action = (item.action || '').toLowerCase();
  const parts: string[] = [];
  const push = (value: string) => {
    if (value && !parts.includes(value)) parts.push(value);
  };

  if (hasValue(m.amount)) {
    const method = typeof m.payment_method === 'string' ? friendlyMethod(m.payment_method) : '';
    push(`${money(Number(m.amount))}${method ? ` · ${method}` : ''}`);
  }
  if (hasValue(m.previous_amount_due) && hasValue(m.amount_due)) {
    push(`Adjusted from ${money(Number(m.previous_amount_due))} to ${money(Number(m.amount_due))}`);
  }
  if (hasValue(m.client)) {
    const client = String(m.client);
    push(client.toLowerCase() === 'react-native' ? 'via mobile app' : `via ${client}`);
  }
  if (hasValue(m.path)) push('Proof of payment attached');
  if (hasValue(m.filename)) push(`File: ${fileName(String(m.filename))}`);
  if (hasValue(m.club)) push(String(m.club));
  if (hasValue(m.event)) push(String(m.event));
  if (hasValue(m.school_id)) push(String(m.school_id));
  if (hasValue(m.email)) push(String(m.email));
  if (m.registered === false) push('Walk-in (not registered)');
  if (m.window === 'before_start') push('Recorded before the event started');
  if (m.window === 'after_end') push('Recorded after the event ended');
  if (hasValue(m.old_status) && hasValue(m.new_status)) {
    push(`${titleCase(String(m.old_status))} → ${titleCase(String(m.new_status))}`);
  }
  if (hasValue(m.valid_rows)) push(`${String(m.valid_rows)} valid rows`);
  if (hasValue(m.invalid_rows)) push(`${String(m.invalid_rows)} invalid rows`);
  if (hasValue(m.note)) push(String(m.note));
  if (hasValue(m.review_note)) push(`Note: ${String(m.review_note)}`);
  if (hasValue(m.reason)) push(`Reason: ${String(m.reason)}`);
  if (hasValue(m.status) && !action.includes(String(m.status).toLowerCase())) {
    push(titleCase(String(m.status)));
  }

  return parts.length ? parts.join(' · ') : null;
}
