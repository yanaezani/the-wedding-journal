import { describe, expect, it } from 'vitest';
import { makeGuest } from '@/test/fixtures';
import { EMPTY_GUEST_FILTERS, filterGuests, guestStats, toWhatsAppNumber } from '@/utils/guests';

const guests = [
  makeGuest({
    fullName: 'Guest Alpha',
    side: 'bride',
    category: 'family',
    companions: 2,
    rsvpStatus: 'attending',
    phone: '012-345 6789',
  }),
  makeGuest({
    fullName: 'Guest Beta',
    side: 'groom',
    category: 'friends',
    companions: 1,
    rsvpStatus: 'declined',
    email: 'beta@example.test',
  }),
  makeGuest({
    fullName: 'Guest Gamma',
    side: 'groom',
    category: 'colleagues',
    companions: 0,
    rsvpStatus: 'pending',
  }),
];

describe('guestStats', () => {
  it('counts invitations, people and expected attendance', () => {
    expect(guestStats(guests)).toEqual({
      brideGuests: 1,
      groomGuests: 2,
      totalGuests: 3,
      totalPeople: 6,
      expectedAttendance: 3,
      attending: 1,
      pending: 1,
      declined: 1,
    });
  });
});

describe('filterGuests', () => {
  it('returns everyone with empty filters', () => {
    expect(filterGuests(guests, EMPTY_GUEST_FILTERS)).toHaveLength(3);
  });

  it('searches name, phone and email case-insensitively', () => {
    expect(filterGuests(guests, { ...EMPTY_GUEST_FILTERS, search: 'alpha' }).map((g) => g.fullName)).toEqual([
      'Guest Alpha',
    ]);
    expect(filterGuests(guests, { ...EMPTY_GUEST_FILTERS, search: '345' })).toHaveLength(1);
    expect(filterGuests(guests, { ...EMPTY_GUEST_FILTERS, search: 'BETA@' })).toHaveLength(1);
  });

  it('combines side, category and RSVP filters', () => {
    expect(filterGuests(guests, { ...EMPTY_GUEST_FILTERS, side: 'groom' })).toHaveLength(2);
    expect(
      filterGuests(guests, { ...EMPTY_GUEST_FILTERS, side: 'groom', rsvpStatus: 'pending' }),
    ).toHaveLength(1);
    expect(filterGuests(guests, { ...EMPTY_GUEST_FILTERS, category: 'family', side: 'groom' })).toHaveLength(
      0,
    );
  });
});

describe('toWhatsAppNumber', () => {
  it('normalises local Malaysian numbers to the international format', () => {
    expect(toWhatsAppNumber('012-345 6789')).toBe('60123456789');
    expect(toWhatsAppNumber('+60 12-345 6789')).toBe('60123456789');
  });

  it('rejects missing or unusable numbers', () => {
    expect(toWhatsAppNumber(null)).toBeNull();
    expect(toWhatsAppNumber('12345')).toBeNull();
  });
});
