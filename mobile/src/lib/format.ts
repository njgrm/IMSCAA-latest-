export function parseDate(value?: string | null): Date | null {
  if (!value) return null;
  const normalized = value.includes('T') ? value : value.replace(' ', 'T');
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function fullName(person?: { user_fname?: string; user_lname?: string } | null): string {
  if (!person) return 'Unknown';
  return [person.user_fname, person.user_lname].filter(Boolean).join(' ').trim() || 'Unknown';
}

export function initials(name?: string | null): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function money(value: number | string | null | undefined): string {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return '₱0.00';
  return '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function num(value: number | string | null | undefined): number {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

const DATE: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' };
const DATE_SHORT: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
const TIME: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit' };

export function formatDate(value?: string | null): string {
  const d = parseDate(value);
  return d ? d.toLocaleDateString('en-PH', DATE) : '—';
}

export function formatDateShort(value?: string | null): string {
  const d = parseDate(value);
  return d ? d.toLocaleDateString('en-PH', DATE_SHORT) : '—';
}

export function formatDateTime(value?: string | null): string {
  const d = parseDate(value);
  if (!d) return '—';
  return `${d.toLocaleDateString('en-PH', DATE_SHORT)} • ${d.toLocaleTimeString('en-PH', TIME)}`;
}

export function formatTime(value?: string | null): string {
  if (!value) return '—';
  const d = parseDate(value.includes('T') || value.includes('-') ? value : `1970-01-01 ${value}`);
  return d ? d.toLocaleTimeString('en-PH', TIME) : value;
}

export function dayParts(value?: string | null): { day: string; month: string } {
  const d = parseDate(value);
  if (!d) return { day: '--', month: '---' };
  return {
    day: d.toLocaleDateString('en-PH', { day: '2-digit' }),
    month: d.toLocaleDateString('en-PH', { month: 'short' }).toUpperCase(),
  };
}

export function relativeFromNow(value?: string | null): string {
  const d = parseDate(value);
  if (!d) return '';
  const diff = d.getTime() - Date.now();
  const abs = Math.abs(diff);
  const day = 86_400_000;
  const hour = 3_600_000;
  if (abs < hour) {
    const mins = Math.max(1, Math.round(abs / 60_000));
    return diff >= 0 ? `in ${mins} min` : `${mins} min ago`;
  }
  if (abs < day) {
    const hours = Math.round(abs / hour);
    return diff >= 0 ? `in ${hours} hr` : `${hours} hr ago`;
  }
  const days = Math.round(abs / day);
  return diff >= 0 ? `in ${days} day${days === 1 ? '' : 's'}` : `${days} day${days === 1 ? '' : 's'} ago`;
}

export function titleCase(value?: string | null): string {
  if (!value) return '';
  return value
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function actionLabel(action?: string | null): string {
  if (!action) return 'Activity';
  return titleCase(action.replace(/_/g, ' '));
}

export function isUpcoming(value?: string | null): boolean {
  const d = parseDate(value);
  return !!d && d.getTime() >= Date.now();
}

export function clamp(text: string, max = 120): string {
  return text.length > max ? text.slice(0, max - 1).trimEnd() + '…' : text;
}
