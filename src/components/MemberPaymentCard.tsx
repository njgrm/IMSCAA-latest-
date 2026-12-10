import React from 'react';
import RequirementImage from './RequirementImage';

export interface MemberPaymentTransaction {
  transaction_id: number;
  requirement_id: number;
  amount_paid: number | string;
  description?: string;
  payment_status: string;
}

export interface MemberPaymentRequirement {
  title?: string;
  amount_due?: number | string | null;
  start_datetime?: string;
  end_datetime?: string;
  due_date?: string;
  req_picture?: string | null;
}

interface MemberPaymentCardProps {
  transaction: MemberPaymentTransaction;
  requirement?: MemberPaymentRequirement | null;
  className?: string;
  actions?: React.ReactNode;
}

const MemberPaymentCard: React.FC<MemberPaymentCardProps> = ({ transaction, requirement, className = '', actions }) => {
  const amountPaid = typeof transaction.amount_paid === 'number'
    ? transaction.amount_paid
    : parseFloat(String(transaction.amount_paid)) || 0;
  const amountDue = requirement && requirement.amount_due != null && !isNaN(Number(requirement.amount_due))
    ? Number(requirement.amount_due)
    : 0;
  const progress = amountDue > 0 ? Math.min((amountPaid / amountDue) * 100, 100) : 0;
  const dueDate = requirement?.end_datetime
    ? new Date(requirement.end_datetime.replace(' ', 'T')).toLocaleDateString()
    : requirement?.start_datetime
      ? new Date(requirement.start_datetime.replace(' ', 'T')).toLocaleDateString()
      : 'Not specified';

  return (
    <div className={`overflow-hidden rounded-lg border border-gray-600 ${className}`}>
      <RequirementImage src={requirement?.req_picture} alt={requirement?.title || 'Fee'} />

      <div className="p-3">
        <h3 className="mb-2 text-sm font-medium text-white">
          {requirement?.title || '—'}
        </h3>

        <div className="mb-3 space-y-1 text-xs text-gray-400">
          <div className="flex items-center">
            <svg className="mr-2 h-4 w-4 text-gray-500 dark:text-primary-400" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 24 24">
              <path fillRule="evenodd" d="M5 5a1 1 0 0 0 1-1 1 1 0 1 1 2 0 1 1 0 0 0 1 1h1a1 1 0 0 0 1-1 1 1 0 1 1 2 0 1 1 0 0 0 1 1h1a1 1 0 0 0 1-1 1 1 0 1 1 2 0 1 1 0 0 0 1 1 2 2 0 0 1 2 2v1a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a2 2 0 0 1 2-2ZM3 19v-7a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Zm6.01-6a1 1 0 1 0-2 0 1 1 0 0 0 2 0Zm2 0a1 1 0 1 1 2 0 1 1 0 0 1-2 0Zm6 0a1 1 0 1 0-2 0 1 1 0 0 0 2 0Zm-10 4a1 1 0 1 1 2 0 1 1 0 0 1-2 0Zm6 0a1 1 0 1 0-2 0 1 1 0 0 0 2 0Zm2 0a1 1 0 1 1 2 0 1 1 0 0 1-2 0Z" clipRule="evenodd" />
            </svg>
            Due: {dueDate}
          </div>

          <div className="flex items-center">
            <svg className="mr-2 h-4 w-4 text-gray-500 dark:text-primary-400" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 7.205c4.418 0 8-1.165 8-2.602S16.418 2 12 2s-8 1.165-8 2.603S7.582 7.205 12 7.205ZM12 22c4.963 0 8-1.686 8-2.603v-4.404c-.052.032-.112.06-.165.09a7.75 7.75 0 0 1-.745.387c-.193.088-.394.173-.6.253-.063.024-.124.05-.189.073a18.934 18.934 0 0 1-6.3.998c-2.135.027-4.26-.31-6.3-.998-.065-.024-.126-.05-.189-.073a10.143 10.143 0 0 1-.852-.373 7.75 7.75 0 0 1-.493-.267c-.053-.03-.113-.058-.165-.09v4.404C4 20.315 7.037 22 12 22Zm7.09-13.928a9.91 9.91 0 0 1-.6.253c-.063.025-.124.05-.189.074a18.935 18.935 0 0 1-6.3.998c-2.135.027-4.26-.31-6.3-.998-.065-.024-.126-.05-.189-.074a10.163 10.163 0 0 1-.852-.372 7.816 7.816 0 0 1-.493-.268c-.055-.03-.115-.058-.167-.09V12c0 .917 3.037 2.603 8 2.603s8-1.686 8-2.603V7.596c-.052.031-.112.059-.165.09a7.816 7.816 0 0 1-.493.268 9.91 9.91 0 0 1-.252.145Z" />
            </svg>
            Paid: ₱{amountPaid.toFixed(2)} / ₱{amountDue.toFixed(2)}
          </div>

          <div className="font-medium text-gray-300">
            Balance remaining: ₱{Math.max(amountDue - amountPaid, 0).toFixed(2)}
          </div>
        </div>

        {transaction.description && (
          <p className="mb-3 line-clamp-2 text-xs text-gray-300">
            {transaction.description}
          </p>
        )}

        <div className="mb-3">
          <div className="mb-1 flex justify-between text-xs text-gray-400">
            <span>Payment Progress</span>
            <span>{amountDue > 0 ? ((amountPaid / amountDue) * 100).toFixed(0) : 0}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-gray-700">
            <div
              className={`h-2 rounded-full ${
                transaction.payment_status === 'paid' ? 'bg-green-500' :
                transaction.payment_status === 'partial' ? 'bg-yellow-500' :
                'bg-red-500'
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div>
          <span className={`inline-block rounded-full px-2 py-1 text-xs font-medium ${
            transaction.payment_status === 'paid' ? 'bg-green-900 text-green-300' :
            transaction.payment_status === 'partial' ? 'bg-yellow-900 text-yellow-300' :
            'bg-red-900 text-red-300'
          }`}>
            {transaction.payment_status}
          </span>
        </div>

        {actions ? <div className="mt-3">{actions}</div> : null}
      </div>
    </div>
  );
};

export default MemberPaymentCard;
