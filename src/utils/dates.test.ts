import { describe, expect, it } from 'vitest';
import {
  daysBetween,
  describeCountdown,
  formatEventDate,
  formatTimeAgo,
  formatRelativeExpiry,
  formatTime,
  getCountdown,
  isValidIsoDate,
  todayInTimeZone,
} from '@/utils/dates';

describe('isValidIsoDate', () => {
  it('accepts real calendar dates', () => {
    expect(isValidIsoDate('2028-02-29')).toBe(true);
  });

  it('rejects impossible or malformed dates', () => {
    expect(isValidIsoDate('2027-02-29')).toBe(false);
    expect(isValidIsoDate('2027-13-01')).toBe(false);
    expect(isValidIsoDate('01/02/2027')).toBe(false);
    expect(isValidIsoDate('')).toBe(false);
  });
});

describe('todayInTimeZone', () => {
  it('uses the wedding time zone, not UTC', () => {
    // 17:30 UTC on 1 Jan is already 2 Jan in Kuala Lumpur (UTC+8).
    const now = new Date('2027-01-01T17:30:00Z');
    expect(todayInTimeZone('Asia/Kuala_Lumpur', now)).toBe('2027-01-02');
    expect(todayInTimeZone('UTC', now)).toBe('2027-01-01');
  });
});

describe('daysBetween', () => {
  it('counts whole days across months and leap years', () => {
    expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2);
    expect(daysBetween('2027-12-31', '2028-01-01')).toBe(1);
  });

  it('is negative for past dates and null for invalid input', () => {
    expect(daysBetween('2027-06-10', '2027-06-01')).toBe(-9);
    expect(daysBetween('2027-06-10', 'not-a-date')).toBeNull();
  });
});

describe('getCountdown / describeCountdown', () => {
  const today = '2027-06-01';

  it('handles events without a date', () => {
    expect(getCountdown(null, today)).toEqual({ kind: 'unscheduled' });
    expect(describeCountdown({ kind: 'unscheduled' })).toBe('Date not set');
  });

  it('handles today, tomorrow, future and past', () => {
    expect(getCountdown('2027-06-01', today)).toEqual({ kind: 'today' });
    expect(describeCountdown(getCountdown('2027-06-02', today))).toBe('1 day to go');
    expect(describeCountdown(getCountdown('2027-06-11', today))).toBe('10 days to go');
    expect(describeCountdown(getCountdown('2027-05-31', today))).toBe('1 day ago');
    expect(describeCountdown(getCountdown('2027-05-01', today))).toBe('31 days ago');
  });

  it('treats invalid dates as unscheduled', () => {
    expect(getCountdown('2027-02-30', today)).toEqual({ kind: 'unscheduled' });
  });
});

describe('formatEventDate', () => {
  it('formats a calendar date without shifting the day', () => {
    expect(formatEventDate('2027-06-12')).toBe('Saturday, 12 June 2027');
  });

  it('falls back when no valid date is set', () => {
    expect(formatEventDate(null)).toBe('Date to be confirmed');
    expect(formatEventDate('bad')).toBe('Date to be confirmed');
  });
});

describe('formatTime', () => {
  it('formats Postgres time values in 12-hour time', () => {
    expect(formatTime('20:30:00')).toBe('8:30 PM');
    expect(formatTime('09:05')).toBe('9:05 AM');
  });

  it('returns null for missing or invalid times', () => {
    expect(formatTime(null)).toBeNull();
    expect(formatTime('25:00')).toBeNull();
    expect(formatTime('noon')).toBeNull();
  });
});

describe('formatRelativeExpiry', () => {
  const now = new Date('2027-01-01T00:00:00Z');

  it('describes remaining days', () => {
    expect(formatRelativeExpiry('2027-01-08T00:00:00Z', now)).toBe('Expires in 7 days');
    expect(formatRelativeExpiry('2027-01-01T12:00:00Z', now)).toBe('Expires in 1 day');
  });

  it('reports expired invitations', () => {
    expect(formatRelativeExpiry('2026-12-31T00:00:00Z', now)).toBe('Expired');
  });
});

describe('formatTimeAgo', () => {
  const now = new Date('2026-06-15T12:00:00Z');
  it('describes recent times in words', () => {
    expect(formatTimeAgo('2026-06-15T11:59:30Z', now)).toBe('just now');
    expect(formatTimeAgo('2026-06-15T11:55:00Z', now)).toBe('5 minutes ago');
    expect(formatTimeAgo('2026-06-15T11:00:00Z', now)).toBe('1 hour ago');
    expect(formatTimeAgo('2026-06-14T10:00:00Z', now)).toBe('yesterday');
    expect(formatTimeAgo('2026-06-12T12:00:00Z', now)).toBe('3 days ago');
  });

  it('falls back to a short date after a week', () => {
    expect(formatTimeAgo('2026-05-01T12:00:00Z', now)).toMatch(/2026/);
  });
});
