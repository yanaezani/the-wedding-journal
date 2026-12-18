import { z } from 'zod';
import { isValidIsoDate } from '@/utils/dates';

const optionalDate = z
  .string()
  .trim()
  .refine((value) => value === '' || isValidIsoDate(value), 'Please enter a valid date.');

const personName = z.string().trim().max(80, 'Name is too long.');

export const createWeddingSchema = z.object({
  weddingName: z.string().trim().min(1, 'Please name your wedding journal.').max(120, 'Name is too long.'),
  myRole: z.enum(['bride', 'groom']),
  myDisplayName: z.string().trim().min(1, 'Please enter your name.').max(80, 'Name is too long.'),
  brideName: personName,
  groomName: personName,
  tunangDate: optionalDate,
  nikahDate: optionalDate,
  majlisDate: optionalDate,
});

export const weddingProfileSchema = z.object({
  name: z.string().trim().min(1, 'Please name your wedding journal.').max(120, 'Name is too long.'),
  brideName: personName,
  groomName: personName,
});

export type CreateWeddingValues = z.infer<typeof createWeddingSchema>;
export type WeddingProfileValues = z.infer<typeof weddingProfileSchema>;
