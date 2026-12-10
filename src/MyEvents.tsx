import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import MemberEventCard, { MemberEventSlot } from './components/MemberEventCard';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

interface Requirement {
  requirement_id: number;
  title: string;
  description?: string;
  start_datetime?: string;
  end_datetime?: string;
  due_date?: string;
  location?: string;
  requirement_type: string;
  status?: string;
  club_id: number;
  req_picture?: string;
}

interface TimeSlot extends MemberEventSlot {
  requirement_id: number;
  date: string;
  is_active: boolean;
}

const MyEvents: React.FC = () => {
  const [events, setEvents] = useState<Requirement[]>([]);
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [registeredEvents, setRegisteredEvents] = useState<Set<number>>(new Set());
  const [registrationBusy, setRegistrationBusy] = useState<number | null>(null);
  const [clubId, setClubId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/my-app-server/get_current_user.php', { credentials: 'include' })
      .then(res => res.json())
      .then(user => {
        if (user && user.user_id) {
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
    if (!clubId) return;
    setLoading(true);
    setError('');

    Promise.all([
      fetch(`/my-app-server/get_requirement.php?type=event&club_id=${clubId}`, { credentials: 'include' }).then(res => res.json()),
      fetch('/my-app-server/get_time_slots.php?active_only=true', { credentials: 'include' }).then(res => res.json()),
      fetch('/my-app-server/get_event_registrations.php', { credentials: 'include' }).then(res => res.json()),
    ])
      .then(([reqs, slots, regs]) => {
        const now = new Date();
        const upcoming = Array.isArray(reqs)
          ? reqs.filter((e: Requirement) => e.requirement_type === 'event' && new Date(e.end_datetime || e.due_date || '') > now)
          : [];
        setEvents(upcoming);

        const upcomingSlots = Array.isArray(slots)
          ? slots.filter((slot: TimeSlot) => new Date(`${slot.date} ${slot.end_time}`) > new Date())
          : [];
        setTimeSlots(upcomingSlots);

        setRegisteredEvents(new Set(Array.isArray(regs) ? regs.map((item: { requirement_id: number }) => Number(item.requirement_id)) : []));
      })
      .catch(() => setError('Unable to load upcoming events right now. Please try again.'))
      .finally(() => setLoading(false));
  }, [clubId]);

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
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update registration');
    } finally {
      setRegistrationBusy(null);
    }
  };

  const sortedEvents = useMemo(() => {
    return [...events].sort((a, b) => {
      const aTime = new Date(a.start_datetime || a.end_datetime || '').getTime();
      const bTime = new Date(b.start_datetime || b.end_datetime || '').getTime();
      return (isNaN(aTime) ? 0 : aTime) - (isNaN(bTime) ? 0 : bTime);
    });
  }, [events]);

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
          <h1 className="text-xl font-semibold text-white">Upcoming Events</h1>
        </header>

        <main className="min-w-0 flex-1 overflow-auto p-3 py-5 sm:p-6">
          <p className="mb-6 text-sm text-gray-400">
            Everything scheduled for your club. Register or cancel your attendance right here.
          </p>

          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary-400"></div>
              <span className="ml-3 text-gray-400">Loading upcoming events...</span>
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
          ) : sortedEvents.length === 0 ? (
            <div className="rounded-lg border border-gray-700 bg-gray-800 py-16 text-center">
              <svg className="mx-auto mb-3 h-12 w-12 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <p className="text-gray-400">No upcoming events</p>
            </div>
          ) : (
            <>
              <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-lg bg-gradient-to-r from-orange-500 to-orange-600 p-5 text-white shadow">
                  <p className="text-sm font-medium text-orange-100">Upcoming Events</p>
                  <p className="mt-1 text-2xl font-bold">{sortedEvents.length}</p>
                </div>
                <div className="rounded-lg bg-gradient-to-r from-green-500 to-green-600 p-5 text-white shadow">
                  <p className="text-sm font-medium text-green-100">You Are Registered For</p>
                  <p className="mt-1 text-2xl font-bold">
                    {sortedEvents.filter(ev => registeredEvents.has(ev.requirement_id)).length}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {sortedEvents.map(ev => (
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
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default MyEvents;
