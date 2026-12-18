import { FunctionsHttpError } from '@supabase/supabase-js';
import { appUrl, env } from '@/lib/env';
import { AppError, raise, toAppError } from '@/lib/errors';
import { supabase } from '@/lib/supabase/client';
import type { InvitationPreview, PartnerInvitation, SentInvitation } from '@/types/domain';
import { ROUTES } from '@/constants/app';

export interface SendInvitationInput {
  email: string;
  replaceExisting: boolean;
}

export async function listPartnerInvitations(weddingId: string): Promise<PartnerInvitation[]> {
  const { data, error } = await supabase
    .from('wedding_invitations')
    .select('id, email, role, status, expires_at, email_sent_at, created_at')
    .eq('wedding_id', weddingId)
    .order('created_at', { ascending: false })
    .limit(10);
  if (error) raise(error);
  return data.map((row) => ({
    id: row.id,
    email: row.email,
    role: row.role,
    status: row.status === 'pending' && new Date(row.expires_at) <= new Date() ? 'expired' : row.status,
    expiresAt: row.expires_at,
    emailSentAt: row.email_sent_at,
    createdAt: row.created_at,
  }));
}

async function readFunctionError(error: unknown): Promise<AppError> {
  const context: unknown = error instanceof FunctionsHttpError ? error.context : null;
  if (context instanceof Response) {
    try {
      const body: unknown = await context.json();
      if (typeof body === 'object' && body !== null && 'error' in body) {
        return toAppError({ message: body.error });
      }
    } catch {
      return new AppError('unexpected_error', { cause: error });
    }
  }
  return toAppError(error);
}

/** Sends through the Edge Function (with email) when enabled, otherwise creates a shareable link only. */
export async function sendPartnerInvitation(input: SendInvitationInput): Promise<SentInvitation> {
  if (env.VITE_ENABLE_INVITE_EMAILS) {
    const response: { data: SentInvitation | null; error: unknown } =
      await supabase.functions.invoke<SentInvitation>('send-partner-invitation', {
        body: { email: input.email, replaceExisting: input.replaceExisting },
      });
    if (response.error) throw await readFunctionError(response.error);
    if (!response.data) throw new AppError('unexpected_error');
    return response.data;
  }

  const { data, error } = await supabase
    .rpc('create_partner_invitation', { p_email: input.email, p_replace_existing: input.replaceExisting })
    .single();
  if (error) raise(error);
  return {
    invitationId: data.invitation_id,
    expiresAt: data.expires_at,
    inviteUrl: `${appUrl}${ROUTES.join(data.token)}`,
    emailSent: false,
  };
}

export async function revokePartnerInvitation(invitationId: string): Promise<void> {
  const { error } = await supabase.rpc('revoke_partner_invitation', { p_invitation_id: invitationId });
  if (error) raise(error);
}

export async function getInvitationPreview(token: string): Promise<InvitationPreview | null> {
  const { data, error } = await supabase
    .rpc('get_partner_invitation_preview', { p_token: token })
    .maybeSingle();
  if (error) raise(error);
  if (!data) return null;
  return {
    weddingName: data.wedding_name,
    inviterName: data.inviter_name,
    invitedEmailHint: data.invited_email_hint,
    status: data.status,
    expiresAt: data.expires_at,
  };
}

export async function acceptPartnerInvitation(token: string): Promise<string> {
  const { data, error } = await supabase.rpc('accept_partner_invitation', { p_token: token });
  if (error) raise(error);
  return data;
}
