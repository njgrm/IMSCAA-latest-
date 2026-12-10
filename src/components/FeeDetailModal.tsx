import React, { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { fileToReceiptDataUrl } from '../utils/imageUpload';

interface FeeTransaction {
  transaction_id: number;
  requirement_id: number;
  amount_paid: number | string;
  description?: string;
  payment_status: string;
}

interface FeeRequirement {
  title?: string;
  description?: string;
  amount_due?: number | string | null;
  start_datetime?: string;
  end_datetime?: string;
  due_date?: string;
}

interface PaymentProof {
  proof_id: number;
  file_path: string;
  mime_type: string;
  note?: string | null;
  status: string;
  review_note?: string | null;
  created_at: string;
}

interface TransactionPayment {
  payment_id: number;
  amount: number | string;
  payment_method?: string | null;
  reference_number?: string | null;
  note?: string | null;
  payment_date: string;
  is_voided?: number | boolean | string;
  recorded_by_name?: string | null;
}

interface FeeDetailModalProps {
  transaction: FeeTransaction;
  requirement?: FeeRequirement | null;
  onClose: () => void;
}

const money = (value: number | string | null | undefined) => `₱${(Number(value) || 0).toFixed(2)}`;

const formatDateTime = (value?: string | null) => {
  if (!value) return '';
  return new Date(value.replace(' ', 'T')).toLocaleString();
};

const proofTone = (status: string) =>
  status === 'verified' ? 'bg-green-900 text-green-300' :
  status === 'rejected' ? 'bg-red-900 text-red-300' :
  'bg-yellow-900 text-yellow-300';

const FeeDetailModal: React.FC<FeeDetailModalProps> = ({ transaction, requirement, onClose }) => {
  const [proofs, setProofs] = useState<PaymentProof[]>([]);
  const [payments, setPayments] = useState<TransactionPayment[]>([]);
  const [loadingDetails, setLoadingDetails] = useState(true);
  const [detailsError, setDetailsError] = useState('');

  const [image, setImage] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  const cameraInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);

  const amountDue = requirement?.amount_due != null ? Number(requirement.amount_due) : 0;
  const amountPaid = Number(transaction.amount_paid) || 0;
  const balance = Math.max(amountDue - amountPaid, 0);
  const progress = amountDue > 0 ? Math.min((amountPaid / amountDue) * 100, 100) : 0;
  const dueDate = requirement?.end_datetime
    ? new Date(requirement.end_datetime.replace(' ', 'T')).toLocaleDateString()
    : requirement?.due_date
      ? new Date(requirement.due_date.replace(' ', 'T')).toLocaleDateString()
      : 'Not specified';

  const loadDetails = useCallback(async () => {
    setLoadingDetails(true);
    setDetailsError('');
    try {
      const [proofsResponse, paymentsResponse] = await Promise.all([
        fetch(`/my-app-server/get_payment_proofs.php?transaction_id=${transaction.transaction_id}`, { credentials: 'include' }),
        fetch(`/my-app-server/get_transaction_payments.php?transaction_id=${transaction.transaction_id}`, { credentials: 'include' }),
      ]);
      if (!proofsResponse.ok) throw new Error('Unable to load your receipts.');
      if (!paymentsResponse.ok) throw new Error('Unable to load the payment history.');
      const proofRows = await proofsResponse.json();
      const paymentRows = await paymentsResponse.json();
      setProofs(Array.isArray(proofRows) ? proofRows : []);
      setPayments(Array.isArray(paymentRows) ? paymentRows : []);
    } catch (error) {
      setDetailsError(error instanceof Error ? error.message : 'Unable to load this fee.');
    } finally {
      setLoadingDetails(false);
    }
  }, [transaction.transaction_id]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const pickFile = async (file?: File | null) => {
    if (!file) return;
    try {
      setImage(await fileToReceiptDataUrl(file));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'The selected image could not be read.');
    }
  };

  const submitProof = async () => {
    if (!image) {
      toast.error('Attach a photo of your receipt first.');
      return;
    }
    setUploading(true);
    try {
      const response = await fetch('/my-app-server/upload_payment_proof.php', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transaction_id: transaction.transaction_id,
          note: note.trim(),
          image_base64: image,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'The receipt could not be uploaded.');
      toast.success('Receipt uploaded. An officer will review it.');
      setImage(null);
      setNote('');
      await loadDetails();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'The receipt could not be uploaded.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-3 sm:p-6"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-gray-800 text-white shadow-2xl"
        onClick={event => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Fee details: ${requirement?.title || 'Fee'}`}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-gray-700 bg-gray-800 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-wide text-gray-400">Fee details</p>
            <h2 className="truncate text-lg font-bold text-primary-400">{requirement?.title || 'Fee'}</h2>
          </div>
          <div className="flex items-center gap-2">
            <span className={`rounded-full px-2 py-1 text-xs font-medium ${
              transaction.payment_status === 'paid' ? 'bg-green-900 text-green-300' :
              transaction.payment_status === 'partial' ? 'bg-yellow-900 text-yellow-300' :
              'bg-red-900 text-red-300'
            }`}>
              {transaction.payment_status}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-700 hover:text-white"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="space-y-5 px-4 py-5 sm:px-6">
          {/* Balance summary */}
          <div className="rounded-lg border border-gray-700 bg-gray-900/60 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Balance</p>
            <p className="text-3xl font-bold text-white">{money(balance)}</p>
            <p className="text-sm text-gray-400">of {money(amountDue)} · paid {money(amountPaid)}</p>
            <div className="mt-3 h-2 w-full rounded-full bg-gray-700">
              <div
                className={`h-2 rounded-full ${balance > 0 ? 'bg-yellow-500' : 'bg-green-500'}`}
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-gray-400">
              <span>Due {dueDate}</span>
              <span>{progress.toFixed(0)}% paid</span>
            </div>
          </div>

          {requirement?.description && (
            <p className="text-sm text-gray-300">{requirement.description}</p>
          )}

          {/* Upload proof */}
          <section>
            <h3 className="mb-2 text-sm font-bold text-primary-400">Pay / upload proof</h3>
            <p className="mb-3 text-xs leading-5 text-gray-400">
              Pay at the treasurer office or via GCash, then attach a clear photo of the receipt.
              Uploading proof does not mark the fee as paid — an officer verifies it and records the payment.
            </p>

            {image && (
              <div className="relative mb-3">
                <img src={image} alt="Receipt preview" className="h-44 w-full rounded-lg border border-gray-700 object-cover" />
                <button
                  type="button"
                  onClick={() => setImage(null)}
                  aria-label="Remove selected receipt"
                  className="absolute right-2 top-2 rounded-full bg-black/70 p-1.5 text-white hover:bg-black"
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            )}

            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => cameraInput.current?.click()}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-gray-600 bg-gray-700 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-gray-600"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h1.5l1-2h7l1 2H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Take photo
              </button>
              <button
                type="button"
                onClick={() => galleryInput.current?.click()}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-gray-600 px-3 py-2 text-sm font-medium text-gray-200 transition-colors hover:bg-gray-700"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14M4 5h16a1 1 0 011 1v12a1 1 0 01-1 1H4a1 1 0 01-1-1V6a1 1 0 011-1z" />
                </svg>
                Choose image
              </button>
            </div>

            <input
              ref={cameraInput}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={event => {
                void pickFile(event.target.files?.[0]);
                event.target.value = '';
              }}
            />
            <input
              ref={galleryInput}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={event => {
                void pickFile(event.target.files?.[0]);
                event.target.value = '';
              }}
            />

            <label className="mt-3 block text-xs font-semibold uppercase tracking-wide text-gray-400">
              Note (optional)
              <textarea
                value={note}
                onChange={event => setNote(event.target.value)}
                maxLength={500}
                rows={2}
                placeholder="e.g. GCash reference 123456789"
                className="mt-1 w-full rounded-lg border border-gray-600 bg-gray-900 px-3 py-2 text-sm font-normal normal-case text-white placeholder-gray-500 focus:border-primary-400 focus:outline-none"
              />
            </label>

            <button
              type="button"
              onClick={() => void submitProof()}
              disabled={!image || uploading}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-primary-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M12 16V4m0 0L8 8m4-4l4 4" />
              </svg>
              {uploading ? 'Uploading…' : 'Upload receipt'}
            </button>
          </section>

          {/* Receipts */}
          <section>
            <h3 className="mb-2 text-sm font-bold text-primary-400">Receipts ({proofs.length})</h3>
            {loadingDetails ? (
              <div className="flex items-center py-6 text-sm text-gray-400">
                <span className="mr-2 h-4 w-4 animate-spin rounded-full border-b-2 border-primary-400" />
                Loading receipts…
              </div>
            ) : detailsError ? (
              <div className="rounded-lg border border-red-800 bg-red-950/40 p-4 text-sm text-red-200">
                <p>{detailsError}</p>
                <button type="button" onClick={() => void loadDetails()} className="mt-2 rounded bg-red-700 px-3 py-1.5 text-white hover:bg-red-600">
                  Retry
                </button>
              </div>
            ) : proofs.length === 0 ? (
              <p className="text-sm text-gray-500">No receipt uploaded yet.</p>
            ) : (
              <ul className="space-y-2">
                {proofs.map(proof => {
                  const source = `/my-app-server/${proof.file_path.replace(/^\/+/, '')}`;
                  return (
                    <li key={proof.proof_id} className="flex items-start gap-3 rounded-lg border border-gray-700 bg-gray-900/40 p-3">
                      <button
                        type="button"
                        onClick={() => setPreview(source)}
                        className="h-14 w-14 shrink-0 overflow-hidden rounded-md border border-gray-700 bg-gray-900"
                        aria-label="View receipt"
                      >
                        <img src={source} alt="Receipt" className="h-full w-full object-cover" />
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-gray-400">{formatDateTime(proof.created_at)}</p>
                        {proof.note && <p className="mt-0.5 line-clamp-2 text-xs italic text-gray-300">{proof.note}</p>}
                        {proof.review_note && <p className="mt-0.5 line-clamp-2 text-xs text-gray-400">Review: {proof.review_note}</p>}
                      </div>
                      <span className={`shrink-0 rounded-full px-2 py-1 text-xs font-medium ${proofTone(proof.status)}`}>
                        {proof.status}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Payment history */}
          <section>
            <h3 className="mb-2 text-sm font-bold text-primary-400">Payment history</h3>
            {loadingDetails ? (
              <div className="flex items-center py-6 text-sm text-gray-400">
                <span className="mr-2 h-4 w-4 animate-spin rounded-full border-b-2 border-primary-400" />
                Loading payments…
              </div>
            ) : payments.length === 0 ? (
              <p className="text-sm text-gray-500">No payments recorded yet.</p>
            ) : (
              <ul className="space-y-2">
                {payments.map(payment => (
                  <li key={payment.payment_id} className="flex items-start justify-between gap-3 rounded-lg border border-gray-700 bg-gray-900/40 p-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-green-400">{money(payment.amount)}</p>
                      <p className="text-xs text-gray-400">
                        {payment.payment_method || 'Payment'} · {formatDateTime(payment.payment_date)}
                        {payment.reference_number ? ` · Ref ${payment.reference_number}` : ''}
                      </p>
                      {payment.recorded_by_name && (
                        <p className="text-xs text-gray-500">Recorded by {payment.recorded_by_name}</p>
                      )}
                    </div>
                    {payment.is_voided ? (
                      <span className="shrink-0 rounded-full bg-gray-700 px-2 py-1 text-xs font-medium text-gray-300">voided</span>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <p className="text-center text-xs text-gray-500">
            Receipts are stored on the IMSCCA server and visible to club officers.
          </p>
        </div>
      </div>

      {preview && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4"
          onClick={event => {
            event.stopPropagation();
            setPreview(null);
          }}
          role="presentation"
        >
          <img src={preview} alt="Receipt preview" className="max-h-[85vh] w-auto max-w-full object-contain" />
          <button
            type="button"
            onClick={() => setPreview(null)}
            aria-label="Close preview"
            className="absolute right-4 top-4 rounded-full bg-white/20 p-2 text-white hover:bg-white/30"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
};

export default FeeDetailModal;
