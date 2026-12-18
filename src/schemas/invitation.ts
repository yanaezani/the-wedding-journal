import { z } from 'zod';

export const partnerInvitationSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Please enter your partner's email.")
    .max(254, 'Email is too long.')
    .pipe(z.email('Please enter a valid email address.')),
});

export type PartnerInvitationValues = z.infer<typeof partnerInvitationSchema>;
