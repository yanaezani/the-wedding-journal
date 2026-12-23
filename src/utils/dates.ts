import { DEFAULT_TIMEZONE } from '@/constants/app';

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

/** Parses "YYYY-MM-DD" into a UTC day number, or null when invalid. */
function toUtcDay(isoDate: string): number | null {
  const match = ISO_DATE_PATTERN.exec(isoDate);
  if (!match) return null;
  const [, year, month, day] = match.map(Number) as [number, number, number, number];
  const timestamp = Date.UTC(year, month - 1, day);
  const parsed = new Date(timestamp);
  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) {
    return null;
  }
  return timestamp / MS_PER_DAY;
}

export function isValidIsoDate(value: string): boolean {
  return toUtcDay(value) !== null;
}

/** Today's calendar date ("YYYY-MM-DD") in the wedding's time zone. */
export function todayInTimeZone(timeZone = DEFAULT_TIMEZONE, now: Date = new Date()): string {
  // en-CA formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/** Whole days from `today` to `target` (both "YYYY-MM-DD"). Negative when in the past. */
export function daysBetween(today: string, target: string): number | null {
  const start = toUtcDay(today);
  const end = toUtcDay(target);
  if (start === null || end === null) return null;
  return end - start;
}

export type Countdown =
  | { kind: 'unscheduled' }
  | { kind: 'upcoming'; days: number }
  | { kind: 'today' }
  | { kind: 'past'; days: number };

export function getCountdown(eventDate: string | null, today: string): Countdown {
  if (!eventDate) return { kind: 'unscheduled' };
  const days = daysBetween(today, eventDate);
  if (days === null) return { kind: 'unscheduled' };
  if (days === 0) return { kind: 'today' };
  return days > 0 ? { kind: 'upcoming', days } : { kind: 'past', days: Math.abs(days) };
}

export function describeCountdown(countdown: Countdown): string {
  switch (countdown.kind) {
    case 'unscheduled':
      return 'Date not set';
    case 'today':
      return 'Today';
    case 'upcoming':
      return countdown.days === 1 ? '1 day to go' : `${countdown.days} days to go`;
    case 'past':
      return countdown.days === 1 ? '1 day ago' : `${countdown.days} days ago`;
  }
}

/** "YYYY-MM-DD" -> "Saturday, 12 June 2027". Formatting is done in UTC so the day never shifts. */
export function formatEventDate(isoDate: string | null): string {
  if (!isoDate) return 'Date to be confirmed';
  const day = toUtcDay(isoDate);
  if (day === null) return 'Date to be confirmed';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(day * MS_PER_DAY));
}

/** "HH:MM[:SS]" -> "8:30 PM". Returns null for missing or invalid times. */
export function formatTime(time: string | null): string | null {
  if (!time) return null;
  const match = /^(\d{2}):(\d{2})/.exec(time);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return new Intl.DateTimeFormat('en-MY', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'UTC',
  })
    .format(new Date(Date.UTC(2000, 0, 1, hours, minutes)))
    .toUpperCase();
}

export function formatRelativeExpiry(expiresAt: string, now: Date = new Date()): string {
  const diffDays = Math.ceil((new Date(expiresAt).getTime() - now.getTime()) / MS_PER_DAY);
  if (diffDays <= 0) return 'Expired';
  return diffDays === 1 ? 'Expires in 1 day' : `Expires in ${diffDays} days`;
}

/** "just now", "5 minutes ago", "yesterday", "3 days ago", then a short date. */
export function formatTimeAgo(timestamp: string, now: Date = new Date()): string {
  const seconds = Math.max(0, Math.round((now.getTime() - new Date(timestamp).getTime()) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return minutes === 1 ? '1 minute ago' : `${String(minutes)} minutes ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours === 1 ? '1 hour ago' : `${String(hours)} hours ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'yesterday';
  if (days < 7) return `${String(days)} days ago`;
  return new Intl.DateTimeFormat('en-MY', { day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(timestamp),
  );
}
