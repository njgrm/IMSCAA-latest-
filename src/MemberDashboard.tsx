import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import QRCodeDisplay from './components/QRCodeDisplay';
import MemberPaymentCard from './components/MemberPaymentCard';
import MemberEventCard from './components/MemberEventCard';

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
  description: string;
  start_datetime?: string;
  end_datetime?: string;
  due_date?: string;
  location?: string;
  requirement_type: string;
  status?: string;
  club_id: number;
  amount_due?: number;
  req_picture?: string;
  date_added?: string;
}

interface QRCodeData {
  qr_id: number;
  qr_code_data: string;
  generated_at: string;
  is_active: boolean;
}

interface TimeSlot {
  slot_id: number;
  requirement_id: number;
  slot_name: string;
  start_time: string;
  end_time: string;
  date: string;
  is_active: boolean;
  created_at: string;
  event_title: string;
}

const MemberDashboard: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [feeRequirements, setFeeRequirements] = useState<Requirement[]>([]);
  const [eventRequirements, setEventRequirements] = useState<Requirement[]>([]);
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [qrCodeData, setQrCodeData] = useState<QRCodeData | null>(null);
  const [qrLoading, setQrLoading] = useState(false);
  const [userId, setUserId] = useState<number | null>(null);
  const [userName, setUserName] = useState<string>('');
  const [clubId, setClubId] = useState<number | null>(null);
  const [registeredEvents, setRegisteredEvents] = useState<Set<number>>(new Set());
  const [registrationBusy, setRegistrationBusy] = useState<number | null>(null);

  useEffect(() => {
    fetch('/my-app-server/get_current_user.php', { credentials: 'include' })
      .then(res => res.json())
      .then(user => {
        if (user && user.user_id) {
          setUserId(user.user_id);
          setUserName(user.user_fname ? `${user.user_fname} ${user.user_lname || ''}` : 'Member');
          setClubId(user.club_id || null);
        }
      });
  }, []);

  useEffect(() => {
    if (!userId || !clubId) return;
    setLoading(true);
    
    fetchQRCode();
    
    fetch(`/my-app-server/get_transaction.php?user_id=${userId}&type=fee`, { credentials: 'include' })
      .then(res => res.json())
      .then(data => setTransactions(Array.isArray(data) ? data : []));

    fetch(`/my-app-server/get_requirement.php?type=fee&club_id=${clubId}`, { credentials: 'include' })
      .then(res => res.json())
      .then(data => setFeeRequirements(Array.isArray(data) ? data : []));

    fetch(`/my-app-server/get_requirement.php?type=event&club_id=${clubId}`, { credentials: 'include' })
      .then(res => res.json())
      .then(data => {

        const now = new Date();
        setEventRequirements(Array.isArray(data) ? data.filter((e: Requirement) => e.requirement_type === 'event' && new Date(e.end_datetime || e.due_date || '') > now) : []);
        setLoading(false);
      });
      
    fetch('/my-app-server/get_time_slots.php?active_only=true', { credentials: 'include' })
      .then(res => res.json())
      .then(data => {
        const upcomingSlots = Array.isArray(data) ? data.filter((slot: TimeSlot) => 
          new Date(`${slot.date} ${slot.end_time}`) > new Date()
        ) : [];
        setTimeSlots(upcomingSlots);
      })
      .catch(error => console.error('Error fetching time slots:', error));

    fetch('/my-app-server/get_event_registrations.php', { credentials: 'include' })
      .then(res => res.json())
      .then(data => setRegisteredEvents(new Set(Array.isArray(data) ? data.map(item => Number(item.requirement_id)) : [])))
      .catch(error => console.error('Error fetching event registrations:', error));
  }, [userId, clubId]);

  const toggleEventRegistration = async (eventId: number) => {
    setRegistrationBusy(eventId);
    try {
      const response = await fetch('/my-app-server/register_for_event.php', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event_id: eventId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to update registration');
      setRegisteredEvents(previous => {
        const next = new Set(previous);
        if (data.action === 'registered') next.add(eventId); else next.delete(eventId);
        return next;
      });
      toast.success(data.message);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to update registration');
    } finally {
      setRegistrationBusy(null);
    }
  };

  const fetchQRCode = async () => {
    if (!userId) return;
    setQrLoading(true);
    try {
      const response = await fetch(`/my-app-server/generate_qr_code.php?user_id=${userId}`, {
        method: 'GET',
        credentials: 'include'
      });
      
      if (response.ok) {
        const data = await response.json();
        setQrCodeData(data);
      } else {
        const errorData = await response.json();
        console.error('Failed to fetch QR code:', errorData.error);
        toast.error('Failed to load QR code');
      }
    } catch (error) {
      console.error('Error fetching QR code:', error);
      toast.error('Error loading QR code');
    } finally {
      setQrLoading(false);
    }
  };

  const regenerateQRCode = async () => {
    if (!userId) return;
    setQrLoading(true);
    try {
      const response = await fetch('/my-app-server/generate_qr_code.php', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: userId,
          regenerate: true
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        setQrCodeData(data);
        toast.success('QR code regenerated successfully!');
      } else {
        const errorData = await response.json();
        toast.error(errorData.error || 'Failed to regenerate QR code');
      }
    } catch (error) {
      console.error('Error regenerating QR code:', error);
      toast.error('Error regenerating QR code');
    } finally {
      setQrLoading(false);
    }
  };

  const feeRequirementMap = React.useMemo(() => {
    return Object.fromEntries(feeRequirements.map(f => [f.requirement_id, f]));
  }, [feeRequirements]);

  // Only show the latest transaction per (user_id, requirement_id)
  const latestTxns = React.useMemo(() => {
    const map = new Map<string, Transaction>();
    transactions.forEach(t => {
      const key = `${t.user_id || userId}-${t.requirement_id}`;
      if (!map.has(key) || t.transaction_id > map.get(key)!.transaction_id) {
        map.set(key, t);
      }
    });
    return Array.from(map.values());
  }, [transactions, userId]);

  return (
    <div className="flex min-h-screen min-w-0 w-full bg-gray-900 text-white">
      <Sidebar />
      <ToastContainer position="top-right" theme="dark" />
      <div className="flex min-w-0 flex-1 flex-col sm:ml-64">
        {/* Header */}
        <header className="relative flex items-center justify-center bg-gray-800 px-4 py-4 border-b border-gray-700">
          <h1 className="mx-auto text-xl font-semibold text-white">
            Welcome, {userName}
          </h1>
        </header>
        {/* Main Content */}
        <main className="min-w-0 p-3 py-5 sm:p-6 flex-1 overflow-auto">
          {/* Metric Cards Row - Member personal stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
            {/* Total Paid Card */}
            <Link
              to="/my-payments"
              aria-label="Open My Payments"
              className="block rounded-lg bg-gradient-to-r from-green-500 to-green-600 p-6 text-white shadow transition-all duration-200 transform hover:scale-105 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              <div className="flex items-center justify-between">
                           <div>
                  <h2 className="text-sm font-medium text-green-100">Total Paid</h2>
                  <p className="mt-1 text-3xl font-bold">
                    {loading ? (
                      <span className="inline-block animate-pulse bg-green-300 h-8 w-20 rounded" />
                    ) : (
                      `₱${latestTxns.reduce((sum, tx) => sum + (typeof tx.amount_paid === 'number' ? tx.amount_paid : parseFloat(tx.amount_paid as any) || 0), 0).toFixed(0)}`
                    )}
                  </p>
                </div>
                <div className="bg-green-400 p-3 rounded-full">
                  <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z"/>
                  </svg>
                </div>
              </div>
            </Link>

            {/* Pending Payments Card */}
            <Link
              to="/my-payments?status=pending"
              aria-label="Open pending payments"
              className="block rounded-lg bg-gradient-to-r from-yellow-500 to-yellow-600 p-6 text-white shadow transition-all duration-200 transform hover:scale-105 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-medium text-yellow-100">Pending</h2>
                  <p className="mt-1 text-3xl font-bold">
                    {loading ? (
                      <span className="inline-block animate-pulse bg-yellow-300 h-8 w-16 rounded" />
                    ) : (
                      latestTxns.filter(p => p.payment_status === 'unpaid' || p.payment_status === 'partial').length
                    )}
                  </p>
                </div>
                <div className="bg-yellow-400 p-3 rounded-full">
                  <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd"/>
                  </svg>
                </div>
              </div>
            </Link>

            {/* Completed Payments Card */}
            <Link
              to="/my-payments?status=paid"
              aria-label="Open completed payments"
              className="block rounded-lg bg-gradient-to-r from-emerald-500 to-emerald-600 p-6 text-white shadow transition-all duration-200 transform hover:scale-105 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-medium text-emerald-100">Completed</h2>
                  <p className="mt-1 text-3xl font-bold">
                    {loading ? (
                      <span className="inline-block animate-pulse bg-emerald-300 h-8 w-16 rounded" />
                    ) : (
                      latestTxns.filter(p => p.payment_status === 'paid').length
                    )}
                  </p>
                </div>
                <div className="bg-emerald-400 p-3 rounded-full">
                  <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
                  </svg>
                </div>
              </div>
            </Link>

            {/* Upcoming Events Card */}
            <Link
              to="/my-events"
              aria-label="Open upcoming events"
              className="block rounded-lg bg-gradient-to-r from-orange-500 to-orange-600 p-6 text-white shadow transition-all duration-200 transform hover:scale-105 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-medium text-orange-100">Upcoming Events</h2>
                  <p className="mt-1 text-3xl font-bold">
                    {loading ? (
                      <span className="inline-block animate-pulse bg-orange-300 h-8 w-16 rounded" />
                    ) : (
                      eventRequirements.length
                    )}
                  </p>
                </div>
                <div className="bg-orange-400 p-3 rounded-full">
                  <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5 5a1 1 0 0 0 1-1 1 1 0 1 1 2 0 1 1 0 0 0 1 1h1a1 1 0 0 0 1-1 1 1 0 1 1 2 0 1 1 0 0 0 1 1h1a1 1 0 0 0 1-1 1 1 0 1 1 2 0 1 1 0 0 0 1 1 2 2 0 0 1 2 2v1a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a2 2 0 0 1 2-2ZM3 19v-7a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" clipRule="evenodd"/>
                  </svg>
                </div>
              </div>
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* QR Code Card */}
            <div className="bg-gray-800 rounded-lg shadow p-4 lg:col-span-1">
              <h2 className="text-lg font-bold mb-4 text-primary-400">My QR Code</h2>
              {qrLoading ? (
                <div className="flex items-center justify-center h-48">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-400"></div>
                  <span className="ml-2 text-gray-400">Loading QR code...</span>
                </div>
              ) : qrCodeData ? (
                <div className="text-center">
                  <QRCodeDisplay
                    qrCodeData={qrCodeData.qr_code_data}
                    size={160}
                    downloadFileName={`${userName.replace(/\s+/g, '_')}_QR_Code`}
                    className="mb-4"
                  />
                  <div className="text-xs text-gray-400 mb-4">
                    Generated: {new Date(qrCodeData.generated_at).toLocaleDateString()}
                  </div>
                  <div className="text-xs text-gray-400 mb-4 break-all">
                    Code: {qrCodeData.qr_code_data}
                  </div>
                  <div className="space-y-2">
                    <button
                      onClick={regenerateQRCode}
                      className="w-full bg-gray-600 hover:bg-gray-700 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center"
                    >
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                      Generate New
                    </button>
                  </div>
                  <div className="mt-4 p-3 bg-blue-900/30 rounded-lg border border-blue-700">
                    <div className="flex items-center text-blue-300 mb-2">
                      <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd"></path>
                      </svg>
                      <span className="font-medium text-sm">How to use:</span>
                    </div>
                    <p className="text-xs text-blue-200">
                      Present this QR code to officers in charge of attendance for verification. Download it to your phone for easy access.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center text-gray-400">
                  <svg className="w-16 h-16 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="mb-4">No QR code available</p>
                  <button
                    onClick={() => fetchQRCode()}
                    className="bg-primary-600 hover:bg-primary-700 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200 inline-block"
                  >
                    Generate QR Code
                  </button>
                </div>
              )}
            </div>

            {/* Payments Card - Takes 2 columns */}
            <div className="group relative bg-gray-800 rounded-lg shadow p-4 lg:col-span-2 transition-shadow duration-200 hover:shadow-lg">
              <Link
                to="/my-payments"
                aria-label="Open My Payments"
                className="absolute inset-0 z-0 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
              />
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-primary-400">My Payments</h2>
                <span className="flex items-center gap-1 text-xs font-medium text-primary-400 group-hover:text-primary-300">
                  View all
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </span>
              </div>
              {loading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-400"></div>
                  <span className="ml-2 text-gray-400 text-sm">Loading payments...</span>
                </div>
              ) : latestTxns.length === 0 ? (
                <div className="text-center py-8">
                  <svg className="w-12 h-12 mx-auto mb-3 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                  </svg>
                  <p className="text-gray-400 text-sm">No payments found</p>
                </div>
              ) : (
                <div className="space-y-4 overflow-y-auto max-h-[66vh]">
                  {latestTxns.map((tx) => (
                    <MemberPaymentCard
                      key={tx.transaction_id}
                      transaction={tx}
                      requirement={feeRequirementMap[tx.requirement_id]}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Events Card - Takes 2 columns */}
            <div className="group relative bg-gray-800 rounded-lg shadow p-4 lg:col-span-2 transition-shadow duration-200 hover:shadow-lg">
              <Link
                to="/my-events"
                aria-label="Open Upcoming Events"
                className="absolute inset-0 z-0 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
              />
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-primary-400">Upcoming Events</h2>
                <span className="flex items-center gap-1 text-xs font-medium text-primary-400 group-hover:text-primary-300">
                  View all
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </span>
              </div>
              {loading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-400"></div>
                  <span className="ml-2 text-gray-400 text-sm">Loading events...</span>
                </div>
              ) : eventRequirements.length === 0 ? (
                <div className="text-center py-8">
                  <svg className="w-12 h-12 mx-auto mb-3 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <p className="text-gray-400 text-sm">No upcoming events</p>
                </div>
              ) : (
                <div className="space-y-4 overflow-y-auto max-h-[66vh]">
                  {eventRequirements.map(ev => (
                    <MemberEventCard
                      key={ev.requirement_id}
                      event={ev}
                      timeSlots={timeSlots.filter(slot => slot.requirement_id === ev.requirement_id)}
                      registered={registeredEvents.has(ev.requirement_id)}
                      busy={registrationBusy === ev.requirement_id}
                      onToggleRegistration={() => void toggleEventRegistration(ev.requirement_id)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default MemberDashboard; 
