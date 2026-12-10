import React from 'react';
import RequirementImage from './RequirementImage';

export interface MemberEvent {
  requirement_id: number;
  title: string;
  status?: string;
  location?: string;
  description?: string;
  start_datetime?: string;
  req_picture?: string | null;
}

export interface MemberEventSlot {
  slot_id: number;
  slot_name: string;
  start_time: string;
  end_time: string;
}

interface MemberEventCardProps {
  event: MemberEvent;
  timeSlots?: MemberEventSlot[];
  registered: boolean;
  busy?: boolean;
  onToggleRegistration: () => void;
  className?: string;
}

const MemberEventCard: React.FC<MemberEventCardProps> = ({
  event,
  timeSlots = [],
  registered,
  busy = false,
  onToggleRegistration,
  className = '',
}) => {
  return (
    <div className={`overflow-hidden rounded-lg border border-gray-600 ${className}`}>
      <RequirementImage src={event.req_picture} alt={event.title} />

      <div className="p-3">
        <h3 className="mb-2 text-sm font-medium text-white">
          {event.title}
        </h3>

        <div className="mb-3 space-y-1 text-xs text-gray-400">
          <div className="flex items-center">
            <svg className="mr-2 h-4 w-4 text-gray-500 dark:text-primary-400" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 24 24">
              <path fillRule="evenodd" d="M5 5a1 1 0 0 0 1-1 1 1 0 1 1 2 0 1 1 0 0 0 1 1h1a1 1 0 0 0 1-1 1 1 0 1 1 2 0 1 1 0 0 0 1 1h1a1 1 0 0 0 1-1 1 1 0 1 1 2 0 1 1 0 0 0 1 1 2 2 0 0 1 2 2v1a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a2 2 0 0 1 2-2ZM3 19v-7a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Zm6.01-6a1 1 0 1 0-2 0 1 1 0 0 0 2 0Zm2 0a1 1 0 1 1 2 0 1 1 0 0 1-2 0Zm6 0a1 1 0 1 0-2 0 1 1 0 0 0 2 0Zm-10 4a1 1 0 1 1 2 0 1 1 0 0 1-2 0Zm6 0a1 1 0 1 0-2 0 1 1 0 0 0 2 0Zm2 0a1 1 0 1 1 2 0 1 1 0 0 1-2 0Z" clipRule="evenodd" />
            </svg>
            {event.start_datetime ? new Date(event.start_datetime.replace(' ', 'T')).toLocaleDateString() : ''}
          </div>

          {event.location && (
            <div className="flex items-center">
              <svg className="mr-2 h-4 w-4 text-gray-500 dark:text-primary-400" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 24 24">
                <path fillRule="evenodd" d="M11.906 1.994a8.002 8.002 0 0 1 8.09 8.421 7.996 7.996 0 0 1-1.297 3.957.996.996 0 0 1-.133.204l-.108.129c-.178.243-.37.477-.573.699l-5.112 6.224a1 1 0 0 1-1.545 0L5.982 15.26l-.002-.002a18.146 18.146 0 0 1-.309-.38l-.133-.163a.999.999 0 0 1-.13-.202 7.995 7.995 0 0 1 6.498-12.518ZM15 9.997a3 3 0 1 1-5.999 0 3 3 0 0 1 5.999 0Z" clipRule="evenodd" />
              </svg>
              {event.location}
            </div>
          )}
        </div>

        {event.description && (
          <p className="mb-3 line-clamp-2 text-xs text-gray-300">
            {event.description}
          </p>
        )}

        {timeSlots.length > 0 && (
          <div className="mb-3 rounded bg-gray-700 p-2">
            <div className="mb-2 flex items-center text-xs font-medium text-gray-300">
              <svg className="mr-1 h-4 w-4 text-gray-500 dark:text-primary-400" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 24 24">
                <path fillRule="evenodd" d="M2 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10S2 17.523 2 12Zm11-4a1 1 0 1 0-2 0v4a1 1 0 0 0 .293.707l3 3a1 1 0 0 0 1.414-1.414L13 11.586V8Z" clipRule="evenodd" />
              </svg>
              Attendance Time Slots:
            </div>
            <div className="space-y-1">
              {timeSlots.slice(0, 2).map(slot => (
                <div key={slot.slot_id} className="flex items-center text-xs">
                  <span className="mr-2 inline-block h-2 w-2 rounded-full bg-green-400"></span>
                  <span className="text-gray-400">
                    {slot.slot_name}: {slot.start_time} - {slot.end_time}
                  </span>
                </div>
              ))}
              {timeSlots.length > 2 && (
                <div className="ml-4 text-xs text-gray-500">
                  +{timeSlots.length - 2} more slots
                </div>
              )}
            </div>
          </div>
        )}

        <div>
          <span className={`inline-block rounded-full px-2 py-1 text-xs font-medium ${
            event.status === 'scheduled' ? 'bg-blue-900 text-blue-300' :
            event.status === 'ongoing' ? 'bg-green-900 text-green-300' :
            'bg-gray-700 text-gray-300'
          }`}>
            {event.status}
          </span>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={onToggleRegistration}
          className="relative z-10 mt-3 w-full rounded bg-primary-600 px-3 py-2 text-sm font-medium text-white hover:bg-primary-500 disabled:cursor-wait disabled:opacity-60"
        >
          {busy ? 'Updating...' : registered ? 'Cancel registration' : 'Register for event'}
        </button>
      </div>
    </div>
  );
};

export default MemberEventCard;
