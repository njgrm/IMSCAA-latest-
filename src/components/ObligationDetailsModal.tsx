import React, { useCallback, useEffect, useState } from 'react';
import { Modal } from 'flowbite-react';
import { toast } from 'react-toastify';

export interface DetailsPayment {
  payment_id: number;
  amount: number | string;
  payment_method: string;
  reference_number: string | null;
  note: string | null;
  payment_date: string;
  recorded_by_name: string;
  is_voided: number | string;
  void_reason: string | null;
}

export interface DetailsTransaction {
  transaction_id: number;
  amount_due: number;
  amount_paid: number;
  balance: number;
  payment_status: string;
}

interface PaymentProof {
  proof_id: number;
  file_path: string;
  mime_type: string;
  note?: string | null;
  status: string;
  review_note?: string | null;
  created_at: string;
  user_fname?: string;
  user_lname?: string;
}

interface Props {
  show: boolean;
  onClose: () => void;
  transaction: DetailsTransaction | null;
  payments: DetailsPayment[];
  paymentsLoading: boolean;
  role: string;
  onVoidPayment: (payment: DetailsPayment) => void;
  onReceipt: (payment: DetailsPayment) => void;
  onChanged?: () => void;
}

const num = (value: unknown) => (Number.isFinite(Number(value)) ? Number(value) : 0);
const money = (value: number) =>
  `₱${value.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const formatDateTime = (value?: string | null) => {
  if (!value) return '—';
  const date = new Date(value.replace(' ', 'T'));
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
};

const proofTone = (status: string) =>
  status === 'verified'
    ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
    : status === 'rejected'
      ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
      : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';

/**
 * Obligation details for officers, matching the mobile fee screen: payment
 * history with the reference number, plus the uploaded receipts (proof of
 * payment) that members send from the app, including Verify / Reject.
 */
const ObligationDetailsModal: React.FC<Props> = ({
  show,
  onClose,
  transaction,
  payments,
  paymentsLoading,
  role,
  onVoidPayment,
  onReceipt,
  onChanged,
}) => {
  const [proofs, setProofs] = useState<PaymentProof[]>([]);
  const [proofsLoading, setProofsLoading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState<number | null>(null);

  const loadProofs = useCallback(async (transactionId: number) => {
    setProofsLoading(true);
    try {
      const response = await fetch(`/my-app-server/get_payment_proofs.php?transaction_id=${transactionId}`, {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Unable to load receipts.');
      const rows = await response.json();
      setProofs(Array.isArray(rows) ? rows : []);
    } catch {
      setProofs([]);
    } finally {
      setProofsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!show || !transaction) {
      setProofs([]);
      return;
    }
    void loadProofs(transaction.transaction_id);
  }, [show, transaction, loadProofs]);

  const review = async (proof: PaymentProof, status: 'verified' | 'rejected') => {
    setReviewing(proof.proof_id);
    try {
      const response = await fetch('/my-app-server/review_payment_proof.php', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ proof_id: proof.proof_id, status }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || 'Could not review the receipt.');
      toast.success(status === 'verified' ? 'Receipt verified.' : 'Receipt rejected.');
      if (transaction) await loadProofs(transaction.transaction_id);
      onChanged?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not review the receipt.');
    } finally {
      setReviewing(null);
    }
  };

  const isAdviser = role === 'adviser';

  return (
    <>
      <Modal dismissible show={show} onClose={onClose} size="3xl">
        <Modal.Header>Obligation Details</Modal.Header>
        <Modal.Body>
          <div className="space-y-5 dark:text-white">
            {/* Summary */}
            <div className="grid grid-cols-3 gap-2 rounded-lg bg-gray-50 p-3 text-sm dark:bg-gray-700/50">
              {([
                ['Due', transaction?.amount_due || 0],
                ['Paid', transaction?.amount_paid || 0],
                ['Balance', transaction?.balance || 0],
              ] as [string, number][]).map(([label, value]) => (
                <div key={label}>
                  <span className="block text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">{label}</span>
                  <strong className="text-base">{money(num(value))}</strong>
                </div>
              ))}
            </div>

            {/* Receipts (payment proofs uploaded from the mobile app) */}
            <section>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="font-semibold">
                  Receipts <span className="font-normal text-gray-500 dark:text-gray-400">({proofs.length})</span>
                </h3>
                {transaction && (
                  <button
                    type="button"
                    onClick={() => void loadProofs(transaction.transaction_id)}
                    className="text-xs font-medium text-primary-700 underline dark:text-primary-400"
                  >
                    Refresh
                  </button>
                )}
              </div>

              {proofsLoading ? (
                <p className="text-sm text-gray-500">Loading receipts…</p>
              ) : proofs.length === 0 ? (
                <p className="rounded border border-dashed p-4 text-center text-sm text-gray-500 dark:border-gray-600 dark:text-gray-400">
                  No receipt uploaded yet. Members attach one from the mobile app.
                </p>
              ) : (
                <ul className="space-y-2">
                  {proofs.map(proof => {
                    const src = `/my-app-server/${proof.file_path.replace(/^\/+/, '')}`;
                    return (
                      <li
                        key={proof.proof_id}
                        className="flex items-start gap-3 rounded-lg border border-gray-200 p-3 dark:border-gray-600"
                      >
                        <button
                          type="button"
                          onClick={() => setPreview(src)}
                          className="h-20 w-20 shrink-0 overflow-hidden rounded-md border border-gray-200 bg-gray-100 dark:border-gray-600 dark:bg-gray-900"
                          aria-label="View receipt"
                        >
                          <img src={src} alt="Payment receipt" className="h-full w-full object-cover" />
                        </button>

                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-gray-500 dark:text-gray-400">{formatDateTime(proof.created_at)}</p>
                          {proof.user_fname && (
                            <p className="text-xs text-gray-600 dark:text-gray-300">
                              Uploaded by {proof.user_fname} {proof.user_lname}
                            </p>
                          )}
                          {proof.note && (
                            <p className="mt-1 line-clamp-2 text-xs italic text-gray-600 dark:text-gray-300">{proof.note}</p>
                          )}
                          {proof.review_note && (
                            <p className="mt-1 line-clamp-2 text-xs text-gray-500 dark:text-gray-400">Review: {proof.review_note}</p>
                          )}

                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${proofTone(proof.status)}`}>
                              {proof.status}
                            </span>
                            {proof.status === 'pending' && (
                              <>
                                <button
                                  type="button"
                                  disabled={reviewing === proof.proof_id}
                                  onClick={() => void review(proof, 'verified')}
                                  className="rounded bg-green-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-green-500 disabled:opacity-60"
                                >
                                  {reviewing === proof.proof_id ? 'Working…' : 'Verify'}
                                </button>
                                <button
                                  type="button"
                                  disabled={reviewing === proof.proof_id}
                                  onClick={() => void review(proof, 'rejected')}
                                  className="rounded border border-red-500 px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60 dark:hover:bg-red-950/40"
                                >
                                  Reject
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* Payment history */}
            <section>
              <h3 className="mb-2 font-semibold">Payment history</h3>
              {paymentsLoading ? (
                <p className="text-sm text-gray-500">Loading payment history…</p>
              ) : payments.length === 0 ? (
                <p className="text-sm text-gray-500">No payments recorded.</p>
              ) : (
                <div className="space-y-2">
                  {payments.map(p => {
                    const voided = !!num(p.is_voided);
                    return (
                      <article
                        key={p.payment_id}
                        className={`rounded-lg border border-gray-200 p-3 text-sm dark:border-gray-600 ${voided ? 'opacity-60' : ''}`}
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <strong className="text-base text-green-700 dark:text-green-400">{money(num(p.amount))}</strong>
                          <time className="text-xs text-gray-500 dark:text-gray-400">{formatDateTime(p.payment_date)}</time>
                        </div>

                        <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs sm:grid-cols-3">
                          <div>
                            <dt className="text-gray-500 dark:text-gray-400">Method</dt>
                            <dd className="capitalize">{p.payment_method || '—'}</dd>
                          </div>
                          <div>
                            <dt className="text-gray-500 dark:text-gray-400">Reference no.</dt>
                            <dd className={p.reference_number ? 'font-mono font-medium' : 'text-gray-400'}>
                              {p.reference_number || '—'}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-gray-500 dark:text-gray-400">Recorded by</dt>
                            <dd>{p.recorded_by_name?.trim() || 'System'}</dd>
                          </div>
                        </dl>

                        {p.note && <p className="mt-2 text-xs italic text-gray-600 dark:text-gray-300">{p.note}</p>}

                        {voided ? (
                          <p className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">Voided: {p.void_reason || 'no reason given'}</p>
                        ) : (
                          <div className="mt-2 flex flex-wrap gap-3">
                            <button type="button" onClick={() => onReceipt(p)} className="text-xs font-medium text-primary-700 underline dark:text-primary-400">
                              PDF receipt
                            </button>
                            {isAdviser && (
                              <button type="button" onClick={() => onVoidPayment(p)} className="text-xs font-medium text-red-600 underline dark:text-red-400">
                                Void payment
                              </button>
                            )}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </Modal.Body>
      </Modal>

      {preview && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/90 p-4"
          onClick={() => setPreview(null)}
          role="presentation"
        >
          <img src={preview} alt="Payment receipt" className="max-h-[85vh] w-auto max-w-full object-contain" />
          <button
            type="button"
            onClick={() => setPreview(null)}
            aria-label="Close receipt preview"
            className="absolute right-4 top-4 rounded-full bg-white/20 p-2 text-white hover:bg-white/30"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}
    </>
  );
};

export default ObligationDetailsModal;
