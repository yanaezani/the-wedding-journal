import { z } from 'zod';
import { isValidIsoDate } from '@/utils/dates';
import { isMoneyString, moneyToInput, parseMoney } from '@/utils/money';
import type { WeddingEventDetails } from '@/types/domain';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

const optionalTime = z
  .string()
  .trim()
  .refine((value) => value === '' || TIME_PATTERN.test(value), 'Please enter a valid time.')
  .transform((value) => (value === '' ? null : value.slice(0, 5)));

export const eventSchema = z
  .object({
    name: z.string().trim().min(1, 'Please name the event.').max(120, 'Name is too long.'),
    category: z.enum(['tunang', 'nikah', 'majlis', 'other']),
    eventDate: z
      .string()
      .trim()
      .refine((value) => value === '' || isValidIsoDate(value), 'Please enter a valid date.')
      .transform((value) => (value === '' ? null : value)),
    startTime: optionalTime,
    endTime: optionalTime,
    venue: z.string().trim().max(200, 'Too long.'),
    address: z.string().trim().max(500, 'Too long.'),
    mapsUrl: z
      .string()
      .trim()
      .max(2000, 'Link is too long.')
      .refine((value) => value === '' || /^https:\/\/\S+$/i.test(value), 'Use a link starting with https://')
      .transform((value) => (value === '' ? null : value)),
    expectedGuests: z
      .string()
      .trim()
      .refine((value) => value === '' || /^\d{1,6}$/.test(value), 'Use a whole number.')
      .transform((value) => (value === '' ? null : Number(value))),
    estimatedBudget: z
      .string()
      .trim()
      .refine((value) => value === '' || isMoneyString(value), 'Enter an amount like 1500 or 1500.50.')
      .transform((value) => parseMoney(value)),
    description: z.string().trim().max(2000, 'Too long.'),
    status: z.enum(['planning', 'confirmed', 'completed', 'cancelled']),
    privateNotes: z.string().trim().max(4000, 'Too long.'),
    isPublic: z.boolean(),
  })
  .refine((values) => !values.startTime || !values.endTime || values.endTime > values.startTime, {
    error: 'End time must be after the start time.',
    path: ['endTime'],
  });

export type EventFormInput = z.input<typeof eventSchema>;
export type EventInput = z.output<typeof eventSchema>;

export function eventToForm(event?: WeddingEventDetails): EventFormInput {
  return {
    name: event?.name ?? '',
    category: event?.category ?? 'other',
    eventDate: event?.eventDate ?? '',
    startTime: event?.startTime?.slice(0, 5) ?? '',
    endTime: event?.endTime?.slice(0, 5) ?? '',
    venue: event?.venue ?? '',
    address: event?.address ?? '',
    mapsUrl: event?.mapsUrl ?? '',
    expectedGuests:
      event?.expectedGuests === null || event?.expectedGuests === undefined
        ? ''
        : String(event.expectedGuests),
    estimatedBudget: moneyToInput(event?.estimatedBudget),
    description: event?.description ?? '',
    status: event?.status ?? 'planning',
    privateNotes: event?.privateNotes ?? '',
    isPublic: event?.isPublic ?? false,
  };
}
