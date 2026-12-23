import type {
  EventCategory,
  EventStatus,
  GuestCategory,
  GuestInvitationStatus,
  Payer,
  PaymentMethod,
  PaymentStatus,
  RsvpStatus,
  WeddingSide,
} from '@/types/domain';

/** Display labels for database enums. Keys mirror the Postgres enum values exactly. */
export const EVENT_CATEGORY_LABELS: Record<EventCategory, string> = {
  tunang: 'Tunang',
  nikah: 'Nikah',
  majlis: 'Majlis',
  other: 'Other event',
};

export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  planning: 'Planning',
  confirmed: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const PAYER_LABELS: Record<Payer, string> = { bride: 'Bride', groom: 'Groom', shared: 'Shared' };

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'Cash',
  bank_transfer: 'Bank transfer',
  card: 'Card',
  ewallet: 'E-wallet',
  cheque: 'Cheque',
  other: 'Other',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  unpaid: 'Unpaid',
  partially_paid: 'Partially paid',
  paid: 'Paid',
};

export const GUEST_CATEGORY_LABELS: Record<GuestCategory, string> = {
  family: 'Family',
  relatives: 'Relatives',
  friends: 'Friends',
  colleagues: 'Colleagues',
  others: 'Others',
};

export const SIDE_LABELS: Record<WeddingSide, string> = { bride: "Bride's side", groom: "Groom's side" };

export const RSVP_STATUS_LABELS: Record<RsvpStatus, string> = {
  pending: 'Pending',
  attending: 'Attending',
  declined: 'Declined',
};

export const GUEST_INVITATION_STATUS_LABELS: Record<GuestInvitationStatus, string> = {
  not_sent: 'Not sent',
  sent: 'Sent',
};

/** Turns a label map into <Select> options, keeping the declared order. */
export function toOptions<T extends string>(labels: Record<T, string>): { value: T; label: string }[] {
  return (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));
}
