import { z } from 'zod';
import type { Guest } from '@/types/domain';

export const MAX_COMPANIONS = 50;

export const guestSchema = z.object({
  fullName: z.string().trim().min(1, "Please enter the guest's name.").max(120, 'Name is too long.'),
  phone: z
    .string()
    .trim()
    .max(30, 'Phone number is too long.')
    .refine(
      (value) => value === '' || /^[+\d][\d\s-]{5,}$/.test(value),
      'Please enter a valid phone number.',
    ),
  email: z
    .string()
    .trim()
    .max(254, 'Email is too long.')
    .refine(
      (value) => value === '' || z.email().safeParse(value).success,
      'Please enter a valid email address.',
    ),
  category: z.enum(['family', 'relatives', 'friends', 'colleagues', 'others']),
  side: z.enum(['bride', 'groom']),
  companions: z.coerce
    .number<string>({ error: 'Enter a number.' })
    .int('Use a whole number.')
    .min(0, 'Cannot be negative.')
    .max(MAX_COMPANIONS, `At most ${MAX_COMPANIONS}.`),
  rsvpStatus: z.enum(['pending', 'attending', 'declined']),
  invitationStatus: z.enum(['not_sent', 'sent']),
  dietaryRequirements: z.string().trim().max(500, 'Too long.'),
  privateNotes: z.string().trim().max(2000, 'Too long.'),
});

export type GuestFormInput = z.input<typeof guestSchema>;
export type GuestInput = z.output<typeof guestSchema>;

export const EMPTY_GUEST_FORM: GuestFormInput = {
  fullName: '',
  phone: '',
  email: '',
  category: 'family',
  side: 'bride',
  companions: '0',
  rsvpStatus: 'pending',
  invitationStatus: 'not_sent',
  dietaryRequirements: '',
  privateNotes: '',
};

export function guestToForm(guest: Guest): GuestFormInput {
  return {
    fullName: guest.fullName,
    phone: guest.phone ?? '',
    email: guest.email ?? '',
    category: guest.category,
    side: guest.side,
    companions: String(guest.companions),
    rsvpStatus: guest.rsvpStatus,
    invitationStatus: guest.invitationStatus,
    dietaryRequirements: guest.dietaryRequirements,
    privateNotes: guest.privateNotes,
  };
}
