import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Sidebar from './components/Sidebar';

interface Requirement {
  requirement_id: number;
  title: string;
  description?: string;
  start_datetime?: string;
  end_datetime?: string;
  location?: string;
  requirement_type: string;
  status?: string;
  req_picture?: string;
}

interface Registration {
  registration_id: number;
  requirement_id: number;
  user_id: number;
  user_fname: string;
  user_lname: string;
  school_id: string;
  course?: string | null;
  year?: string | number | null;
  section?: string | null;
  registered_at?: string;
  event_title: string;
  attendance_status?: string | null;
  scan_datetime?: string | null;
}

const attendanceTone = (status?: string | null) => {
  switch ((status || '').toLowerCase()) {
    case 'present':
      return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
    case 'late':
      return 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200';
    case 'excused':
      return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200';
    case 'absent':
      return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
    default:
      return 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300';
  }
};

const formatDate = (value?: string | null) => {
  if (!value) return '—';
  const date = new Date(value.replace(' ', 'T'));
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString();
};

const formatDateTime = (value?: string | null) => {
  if (!value) return '—';
  const date = new Date(value.replace(' ', 'T'));
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
};

const EventRegistrations: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [requirements, setRequirements] = useState<Requirement[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  const selectedId = Number(searchParams.get('event')) || 0;

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [reqResponse, regResponse] = await Promise.all([
        fetch('/my-app-server/get_requirement.php', { credentials: 'include' }),
        fetch('/my-app-server/get_event_registrations.php', { credentials: 'include' }),
      ]);
      if (!reqResponse.ok) throw new Error('Unable to load requirements.');
      if (!regResponse.ok) throw new Error('Unable to load registrations.');
      const reqs = await reqResponse.json();
      const regs = await regResponse.json();
      setRequirements(Array.isArray(reqs) ? reqs : []);
      setRegistrations(Array.isArray(regs) ? regs : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load registrations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const counts = useMemo(() => {
    const map = new Map<number, number>();
    registrations.forEach(row => map.set(row.requirement_id, (map.get(row.requirement_id) || 0) + 1));
    return map;
  }, [registrations]);

  // Events and activities are the only requirement types members can register for.
  const eventOptions = useMemo(
    () =>
      requirements
        .filter(item => item.requirement_type === 'event' || item.requirement_type === 'activity')
        .sort((a, b) => {
          const aTime = new Date((a.start_datetime || '').replace(' ', 'T')).getTime();
          const bTime = new Date((b.start_datetime || '').replace(' ', 'T')).getTime();
          return (isNaN(bTime) ? 0 : bTime) - (isNaN(aTime) ? 0 : aTime);
        }),
    [requirements]
  );

  const selectedEvent = eventOptions.find(item => item.requirement_id === selectedId) || null;

  const filteredRegistrations = useMemo(() => {
    const rows = registrations.filter(row => (selectedEvent ? row.requirement_id === selectedEvent.requirement_id : true));
    const term = query.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter(row =>
      `${row.user_fname} ${row.user_lname}`.toLowerCase().includes(term) ||
      String(row.school_id || '').toLowerCase().includes(term) ||
      String(row.course || '').toLowerCase().includes(term)
    );
  }, [registrations, selectedEvent, query]);

  const uniqueMembers = useMemo(() => new Set(registrations.map(row => row.user_id)).size, [registrations]);
  const eventsWithRegistrations = useMemo(
    () => eventOptions.filter(item => (counts.get(item.requirement_id) || 0) > 0).length,
    [eventOptions, counts]
  );

  const selectEvent = (id: number) => {
    setQuery('');
    setSearchParams(id ? { event: String(id) } : {}, { replace: true });
  };

  return (
    <div className="flex min-h-screen min-w-0 w-full bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-white">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col sm:ml-64">
        <header className="border-b border-gray-200 bg-white px-4 py-4 dark:border-gray-700 dark:bg-gray-800">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-primary-600 dark:text-primary-400">Event Registrations</h1>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                See who signed up for each event or activity, and whether attendance was recorded.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void load()}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
            >
              Refresh
            </button>
          </div>
        </header>

        <main className="min-w-0 flex-1 overflow-auto p-3 py-5 sm:p-6">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary-600 dark:border-primary-400" />
              <span className="ml-3 text-gray-500 dark:text-gray-400">Loading registrations…</span>
            </div>
          ) : error ? (
            <div className="rounded-lg border border-red-300 bg-red-50 p-6 text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200">
              <p>{error}</p>
              <button type="button" onClick={() => void load()} className="mt-3 rounded bg-red-700 px-4 py-2 text-white hover:bg-red-600">
                Try again
              </button>
            </div>
          ) : (
            <>
              <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-lg bg-gradient-to-r from-blue-500 to-blue-600 p-5 text-white shadow">
                  <p className="text-sm font-medium text-blue-100">Total Registrations</p>
                  <p className="mt-1 text-2xl font-bold">{registrations.length}</p>
                </div>
                <div className="rounded-lg bg-gradient-to-r from-green-500 to-green-600 p-5 text-white shadow">
                  <p className="text-sm font-medium text-green-100">Members Registered</p>
                  <p className="mt-1 text-2xl font-bold">{uniqueMembers}</p>
                </div>
                <div className="rounded-lg bg-gradient-to-r from-purple-500 to-purple-600 p-5 text-white shadow">
                  <p className="text-sm font-medium text-purple-100">Events With Sign-ups</p>
                  <p className="mt-1 text-2xl font-bold">{eventsWithRegistrations}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* Event list */}
                <div className="lg:col-span-1">
                  <div className="rounded-lg bg-white p-4 shadow dark:bg-gray-800">
                    <div className="mb-3 flex items-center justify-between">
                      <h2 className="text-sm font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">Events</h2>
                      {selectedEvent && (
                        <button type="button" onClick={() => selectEvent(0)} className="text-xs font-medium text-primary-600 hover:underline dark:text-primary-400">
                          Show all
                        </button>
                      )}
                    </div>
                    {eventOptions.length === 0 ? (
                      <p className="py-6 text-center text-sm text-gray-500 dark:text-gray-400">No events or activities yet.</p>
                    ) : (
                      <ul className="max-h-[62vh] space-y-2 overflow-y-auto pr-1">
                        {eventOptions.map(item => {
                          const count = counts.get(item.requirement_id) || 0;
                          const active = selectedId === item.requirement_id;
                          return (
                            <li key={item.requirement_id}>
                              <button
                                type="button"
                                onClick={() => selectEvent(item.requirement_id)}
                                aria-pressed={active}
                                className={`w-full rounded-lg border px-3 py-2 text-left transition-colors ${
                                  active
                                    ? 'border-primary-600 bg-gray-100 dark:border-primary-400 dark:bg-gray-700'
                                    : 'border-gray-200 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-700/60'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{item.title}</span>
                                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${
                                    count > 0 ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400'
                                  }`}>
                                    {count}
                                  </span>
                                </div>
                                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                  {item.requirement_type} · {formatDate(item.start_datetime)}
                                </p>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </div>

                {/* Registrant list */}
                <div className="lg:col-span-2">
                  <div className="rounded-lg bg-white shadow dark:bg-gray-800">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 p-4 dark:border-gray-700">
                      <div className="min-w-0">
                        <h2 className="truncate text-base font-bold">
                          {selectedEvent ? selectedEvent.title : 'All registrations'}
                        </h2>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {filteredRegistrations.length} registration{filteredRegistrations.length === 1 ? '' : 's'}
                          {selectedEvent?.location ? ` · ${selectedEvent.location}` : ''}
                        </p>
                      </div>
                      <input
                        type="search"
                        value={query}
                        onChange={event => setQuery(event.target.value)}
                        placeholder="Search name, School ID, course…"
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-primary-500 focus:outline-none dark:border-gray-600 dark:bg-gray-900 dark:text-white sm:w-64"
                      />
                    </div>

                    {filteredRegistrations.length === 0 ? (
                      <div className="py-14 text-center">
                        <svg className="mx-auto mb-3 h-12 w-12 text-gray-300 dark:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {query ? 'No member matches that search.' : selectedEvent ? 'Nobody has registered for this event yet.' : 'No registrations yet.'}
                        </p>
                        {selectedEvent && (
                          <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
                            Members register from the mobile app or by tapping Register on their dashboard.
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-700/60 dark:text-gray-300">
                            <tr>
                              {['Member', 'School ID', 'Course / Year', 'Registered', 'Attendance'].map(header => (
                                <th key={header} className="px-4 py-3 font-semibold">{header}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {filteredRegistrations.map(row => (
                              <tr key={row.registration_id} className="border-t border-gray-200 dark:border-gray-700">
                                <td className="px-4 py-3">
                                  <div className="font-medium text-gray-900 dark:text-white">{row.user_fname} {row.user_lname}</div>
                                  {selectedEvent ? null : <div className="text-xs text-gray-500 dark:text-gray-400">{row.event_title}</div>}
                                </td>
                                <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{row.school_id}</td>
                                <td className="px-4 py-3 text-gray-600 dark:text-gray-300">
                                  {row.course || '—'}{row.year ? ` · Year ${row.year}` : ''}{row.section ? ` · ${row.section}` : ''}
                                </td>
                                <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{formatDateTime(row.registered_at)}</td>
                                <td className="px-4 py-3">
                                  <span className={`inline-block rounded-full px-2 py-1 text-xs font-medium capitalize ${attendanceTone(row.attendance_status)}`}>
                                    {row.attendance_status || 'not scanned'}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {selectedEvent && (
                    <div className="mt-4 flex flex-wrap gap-3 text-sm">
                      <Link to="/attendance/list" className="rounded-lg bg-primary-600 px-4 py-2 font-medium text-white hover:bg-primary-500">
                        Open attendance records
                      </Link>
                      <Link to="/requirements" className="rounded-lg border border-gray-300 px-4 py-2 font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700">
                        Manage requirement
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default EventRegistrations;
