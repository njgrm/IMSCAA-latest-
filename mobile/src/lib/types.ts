export type Role = 'adviser' | 'president' | 'officer' | 'member';

export interface User {
  user_id: number;
  school_id: string;
  user_fname: string;
  user_mname?: string | null;
  user_lname: string;
  email?: string | null;
  role: string;
  club_id: number;
  club_name?: string | null;
  course?: string | null;
  year?: string | null;
  section?: string | null;
  avatar?: string | null;
}

export interface Member {
  user_id: number;
  school_id: string;
  user_fname: string;
  user_mname?: string | null;
  user_lname: string;
  email: string;
  role: string;
  course?: string | null;
  year?: string | number | null;
  section?: string | null;
  avatar?: string | null;
  club_id: number;
  approval_status?: string | null;
  pending_request_id?: number | null;
}

export type RequirementType = 'event' | 'activity' | 'fee';
export type RequirementStatus = 'scheduled' | 'ongoing' | 'canceled' | 'completed';

export interface Requirement {
  requirement_id: number;
  title: string;
  description: string;
  start_datetime: string;
  end_datetime: string;
  location: string;
  requirement_type: RequirementType;
  status: RequirementStatus | string;
  club_id: number;
  amount_due: number | string;
  date_added?: string | null;
  req_picture?: string | null;
  assigned_user_ids?: number[];
  pending_request_id?: number | null;
  approval_status?: string | null;
}

export interface Transaction {
  transaction_id: number;
  user_id: number;
  requirement_id: number;
  amount_due: number | string;
  amount_paid: number | string;
  balance: number | string;
  payment_status: 'unpaid' | 'partial' | 'paid' | string;
  payment_method?: string | null;
  description?: string | null;
  due_date?: string | null;
  verified_by?: number | null;
  date?: string | null;
  type?: RequirementType | string | null;
  is_voided?: number;
  pending_request_id?: number | null;
  approval_status?: string | null;
  payment_count?: number;
}

export interface TransactionPayment {
  payment_id: number;
  amount: number | string;
  payment_method: string;
  reference_number?: string | null;
  note?: string | null;
  payment_date?: string | null;
  is_voided?: number;
  voided_at?: string | null;
  void_reason?: string | null;
  recorded_by_name?: string | null;
}

export interface AttendanceRecord {
  attendance_id: number;
  user_id: number;
  requirement_id: number;
  slot_id?: number | null;
  verified_by: number;
  club_id: number;
  scan_datetime: string;
  attendance_status: 'present' | 'late' | 'excused' | 'absent' | string;
  notes?: string | null;
  user_fname: string;
  user_lname: string;
  school_id: string;
  course?: string | null;
  year?: number | string | null;
  section?: string | null;
  avatar?: string | null;
  event_title: string;
  requirement_type?: string;
  slot_name?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  slot_date?: string | null;
  verifier_fname?: string | null;
  verifier_lname?: string | null;
}

export interface EventRegistration {
  registration_id: number;
  requirement_id: number;
  user_id: number;
  registration_status?: string;
  registered_by?: number;
  registered_at?: string;
  user_fname: string;
  user_lname: string;
  school_id: string;
  course?: string | null;
  year?: string | number | null;
  section?: string | null;
  avatar?: string | null;
  event_title: string;
  requirement_type?: string;
  start_datetime?: string;
  end_datetime?: string;
  event_status?: string;
  attendance_id?: number | null;
  attendance_status?: string | null;
  scan_datetime?: string | null;
}

export interface TimeSlot {
  slot_id: number;
  slot_name: string;
  start_time: string;
  end_time: string;
  date: string;
}

export interface QrInfo {
  qr_id: number;
  qr_code_data: string;
  generated_at: string;
  is_active: boolean;
  user: { user_id: number; user_fname: string; user_lname: string };
}

export interface PaymentProof {
  proof_id: number;
  transaction_id: number;
  requirement_id: number;
  user_id: number;
  file_path: string;
  mime_type: string;
  note?: string | null;
  status: 'pending' | 'verified' | 'rejected' | string;
  review_note?: string | null;
  created_at: string;
  reviewed_at?: string | null;
  user_fname: string;
  user_lname: string;
  school_id: string;
  requirement_title: string;
  amount_due: number | string;
  amount_paid: number | string;
  payment_status: string;
  reviewer_fname?: string | null;
  reviewer_lname?: string | null;
}

export interface ApprovalRequest {
  request_id: number;
  type: 'user' | 'requirement' | 'club' | 'transaction' | 'attendance';
  approval_type?: string;
  target_id: number;
  club_id: number;
  requested_by: number;
  status: 'pending' | 'approved' | 'denied';
  reason?: string | null;
  requested_at?: string | null;
  approved_by?: number | null;
  approved_at?: string | null;
  requested_by_fname?: string | null;
  requested_by_lname?: string | null;
  approved_by_fname?: string | null;
  approved_by_lname?: string | null;
  target_summary?: string | null;
}

export interface HistoryItem {
  audit_id: number;
  action: string;
  entity_type: string;
  entity_id?: number | null;
  metadata?: Record<string, unknown> | null;
  created_at: string;
  actor_user_id?: number | null;
  subject_user_id?: number | null;
  actor_name?: string | null;
  subject_name?: string | null;
}

export interface Metrics {
  total_members: number;
  total_transactions: number;
  pending_payments: number;
  recent_transactions: Array<Record<string, unknown>>;
  attendance_rate: number;
}

export interface AuthResponse {
  success: boolean;
  token: string;
  expires_at: string;
  user: User;
}
