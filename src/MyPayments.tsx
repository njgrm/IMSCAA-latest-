import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Sidebar from './components/Sidebar';
import MemberPaymentCard from './components/MemberPaymentCard';
import FeeDetailModal from './components/FeeDetailModal';

type PaymentFilter = 'all' | 'pending' | 'paid';

const isPending = (status: string) => status === 'unpaid' || status === 'partial';

interface Transaction {
  transaction_id: number;
  user_id: number;
  requirement_id: number;
  amount_paid: number;
  description: string;
  date: string;
  type: string;
  payment_status: string;
}

interface Requirement {
  requirement_id: number;
  title: string;
  description?: string;
  start_datetime?: string;
  end_datetime?: string;
  due_date?: string;
  amount_due?: number;
  req_picture?: string;
}

const MyPayments: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [feeRequirements, setFeeRequirements] = useState<Requirement[]>([]);
  const [userId, setUserId] = useState<number | null>(null);
  const [clubId, setClubId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openFee, setOpenFee] = useState<Transaction | null>(null);

  useEffect(() => {
    fetch('/my-app-server/get_current_user.php', { credentials: 'include' })
      .then(res => res.json())
      .then(user => {
        if (user && user.user_id) {
          setUserId(user.user_id);
          setClubId(user.club_id || null);
        } else {
          setError('We could not confirm your account. Please sign in again.');
          setLoading(false);
        }
      })
      .catch(() => {
        setError('We could not confirm your account. Please sign in again.');
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!userId || !clubId) return;
    setLoading(true);
    setError('');

    Promise.all([
      fetch(`/my-app-server/get_transaction.php?user_id=${userId}&type=fee`, { credentials: 'include' }).then(res => res.json()),
      fetch(`/my-app-server/get_requirement.php?type=fee&club_id=${clubId}`, { credentials: 'include' }).then(res => res.json()),
    ])
      .then(([txns, reqs]) => {
        setTransactions(Array.isArray(txns) ? txns : []);
        setFeeRequirements(Array.isArray(reqs) ? reqs : []);
      })
      .catch(() => setError('Unable to load your payments right now. Please try again.'))
      .finally(() => setLoading(false));
  }, [userId, clubId]);

  const feeRequirementMap = useMemo(() => {
    return Object.fromEntries(feeRequirements.map(f => [f.requirement_id, f]));
  }, [feeRequirements]);

  // Only show the latest transaction per fee, newest payment wins.
  const latestTxns = useMemo(() => {
    const map = new Map<string, Transaction>();
    transactions.forEach(t => {
      const key = `${t.requirement_id}`;
      if (!map.has(key) || t.transaction_id > map.get(key)!.transaction_id) {
        map.set(key, t);
      }
    });
    const rank = (status: string) => status === 'unpaid' ? 0 : status === 'partial' ? 1 : 2;
    return Array.from(map.values()).sort((a, b) => rank(a.payment_status) - rank(b.payment_status));
  }, [transactions]);

  const totalPaid = latestTxns.reduce((sum, tx) => sum + (Number(tx.amount_paid) || 0), 0);
  const totalOutstanding = latestTxns.reduce((sum, tx) => {
    const req = feeRequirementMap[tx.requirement_id];
    const due = req && req.amount_due != null ? Number(req.amount_due) : 0;
    return sum + Math.max(due - (Number(tx.amount_paid) || 0), 0);
  }, 0);

  const [searchParams, setSearchParams] = useSearchParams();
  const statusParam = searchParams.get('status');
  const filter: PaymentFilter = statusParam === 'pending' || statusParam === 'paid' ? statusParam : 'all';

  const counts = {
    all: latestTxns.length,
    pending: latestTxns.filter(tx => isPending(tx.payment_status)).length,
    paid: latestTxns.filter(tx => tx.payment_status === 'paid').length,
  };

  const visibleTxns = latestTxns.filter(tx =>
    filter === 'all' ? true : filter === 'pending' ? isPending(tx.payment_status) : tx.payment_status === 'paid'
  );

  const changeFilter = (next: PaymentFilter) => {
    setSearchParams(next === 'all' ? {} : { status: next }, { replace: true });
  };

  return (
    <div className="flex min-h-screen min-w-0 w-full bg-gray-900 text-white">
      <Sidebar />
      <ToastContainer position="top-right" theme="dark" />
      <div className="flex min-w-0 flex-1 flex-col sm:ml-64">
        <header className="flex items-center gap-3 border-b border-gray-700 bg-gray-800 px-4 py-4">
          <Link
            to="/dashboard"
            className="flex items-center gap-1 rounded px-2 py-1 text-sm text-gray-300 transition-colors hover:bg-gray-700 hover:text-white"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Dashboard
          </Link>
          <h1 className="text-xl font-semibold text-white">My Payments</h1>
        </header>

        <main className="min-w-0 flex-1 overflow-auto p-3 py-5 sm:p-6">
          <p className="mb-6 text-sm text-gray-400">
            Every fee assigned to you, with the amount paid and the balance still remaining.
          </p>

          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary-400"></div>
              <span className="ml-3 text-gray-400">Loading your payments...</span>
            </div>
          ) : error ? (
            <div className="rounded-lg border border-red-800 bg-red-950/40 p-6 text-red-200">
              <p>{error}</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-4 rounded bg-red-700 px-4 py-2 text-white hover:bg-red-600"
              >
                Try again
              </button>
            </div>
          ) : latestTxns.length === 0 ? (
            <div className="rounded-lg border border-gray-700 bg-gray-800 py-16 text-center">
              <svg className="mx-auto mb-3 h-12 w-12 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
              </svg>
              <p className="text-gray-400">No payments found</p>
            </div>
          ) : (
            <>
              <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-lg bg-gradient-to-r from-green-500 to-green-600 p-5 text-white shadow">
                  <p className="text-sm font-medium text-green-100">Total Paid</p>
                  <p className="mt-1 text-2xl font-bold">₱{totalPaid.toFixed(2)}</p>
                </div>
                <div className="rounded-lg bg-gradient-to-r from-yellow-500 to-yellow-600 p-5 text-white shadow">
                  <p className="text-sm font-medium text-yellow-100">Outstanding Balance</p>
                  <p className="mt-1 text-2xl font-bold">₱{totalOutstanding.toFixed(2)}</p>
                </div>
                <div className="rounded-lg bg-gradient-to-r from-blue-500 to-blue-600 p-5 text-white shadow">
                  <p className="text-sm font-medium text-blue-100">Fees Assigned</p>
                  <p className="mt-1 text-2xl font-bold">{latestTxns.length}</p>
                </div>
              </div>

              <div className="mb-4 flex flex-wrap gap-2">
                {([
                  { key: 'all', label: 'All fees' },
                  { key: 'pending', label: 'Pending' },
                  { key: 'paid', label: 'Paid' },
                ] as const).map(tab => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => changeFilter(tab.key)}
                    aria-pressed={filter === tab.key}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                      filter === tab.key
                        ? 'bg-primary-600 text-white'
                        : 'bg-gray-800 text-gray-300 hover:bg-gray-700 hover:text-white'
                    }`}
                  >
                    {tab.label}
                    <span className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] ${
                      filter === tab.key ? 'bg-white/20' : 'bg-gray-700'
                    }`}>
                      {counts[tab.key]}
                    </span>
                  </button>
                ))}
              </div>

              {visibleTxns.length === 0 ? (
                <div className="rounded-lg border border-gray-700 bg-gray-800 py-12 text-center">
                  <p className="text-gray-400">
                    {filter === 'pending'
                      ? 'No pending payments — you are all caught up.'
                      : 'No paid fees yet.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => changeFilter('all')}
                    className="mt-3 text-sm font-medium text-primary-400 hover:text-primary-300"
                  >
                    Show all fees
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {visibleTxns.map(tx => {
                    const requirement = feeRequirementMap[tx.requirement_id];
                    const due = requirement && requirement.amount_due != null ? Number(requirement.amount_due) : 0;
                    const paid = Number(tx.amount_paid) || 0;
                    return (
                      <MemberPaymentCard
                        key={tx.transaction_id}
                        transaction={tx}
                        requirement={requirement}
                        actions={
                          <button
                            type="button"
                            onClick={() => setOpenFee(tx)}
                            className="w-full rounded-lg bg-primary-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-500"
                          >
                            {paid < due ? 'Pay / upload receipt' : 'View receipts'}
                          </button>
                        }
                      />
                    );
                  })}
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {openFee && (
        <FeeDetailModal
          transaction={openFee}
          requirement={feeRequirementMap[openFee.requirement_id]}
          onClose={() => setOpenFee(null)}
        />
      )}
    </div>
  );
};

export default MyPayments;
