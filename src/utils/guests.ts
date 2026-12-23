import type { Guest, GuestCategory, RsvpStatus, WeddingSide } from '@/types/domain';

export interface GuestStats {
  brideGuests: number;
  groomGuests: number;
  totalGuests: number;
  /** Everyone invited, counting accompanying guests. */
  totalPeople: number;
  /** Attending guests plus their companions. */
  expectedAttendance: number;
  attending: number;
  pending: number;
  declined: number;
}

const headCount = (guest: Guest) => 1 + guest.companions;

export function guestStats(guests: readonly Guest[]): GuestStats {
  const countRsvp = (status: RsvpStatus) => guests.filter((guest) => guest.rsvpStatus === status).length;
  return {
    brideGuests: guests.filter((guest) => guest.side === 'bride').length,
    groomGuests: guests.filter((guest) => guest.side === 'groom').length,
    totalGuests: guests.length,
    totalPeople: guests.reduce((total, guest) => total + headCount(guest), 0),
    expectedAttendance: guests
      .filter((guest) => guest.rsvpStatus === 'attending')
      .reduce((total, guest) => total + headCount(guest), 0),
    attending: countRsvp('attending'),
    pending: countRsvp('pending'),
    declined: countRsvp('declined'),
  };
}

export interface GuestFilters {
  search: string;
  side: WeddingSide | 'all';
  category: GuestCategory | 'all';
  rsvpStatus: RsvpStatus | 'all';
}

export const EMPTY_GUEST_FILTERS: GuestFilters = {
  search: '',
  side: 'all',
  category: 'all',
  rsvpStatus: 'all',
};

export function filterGuests(guests: readonly Guest[], filters: GuestFilters): Guest[] {
  const query = filters.search.trim().toLowerCase();
  return guests.filter(
    (guest) =>
      (filters.side === 'all' || guest.side === filters.side) &&
      (filters.category === 'all' || guest.category === filters.category) &&
      (filters.rsvpStatus === 'all' || guest.rsvpStatus === filters.rsvpStatus) &&
      (query === '' ||
        guest.fullName.toLowerCase().includes(query) ||
        (guest.phone ?? '').includes(query) ||
        (guest.email ?? '').toLowerCase().includes(query)),
  );
}

/** Normalises a Malaysian-style phone number into wa.me format, or null if it is not usable. */
export function toWhatsAppNumber(phone: string | null): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, '');
  if (digits.startsWith('0')) digits = `6${digits}`;
  return digits.length >= 10 && digits.length <= 15 ? digits : null;
}
