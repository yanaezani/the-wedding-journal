// Edge Function: create a partner invitation and email the link.
//
// Runs with the CALLER's JWT (not the service role), so every rule in
// public.create_partner_invitation (membership, rate limits, duplicates) is
// enforced by the database exactly as for a direct RPC call.
//
// Email is optional. Without RESEND_API_KEY the function still creates the
// invitation and returns the link for the inviter to share another way.
//
// Required secrets: SUPABASE_URL, SUPABASE_ANON_KEY (provided by Supabase), APP_URL
// Optional secrets: RESEND_API_KEY, EMAIL_FROM (e.g. "The Wedding Journal <hello@yourdomain.com>")

import { createClient } from 'npm:@supabase/supabase-js@2';

const APP_URL = (Deno.env.get('APP_URL') ?? '').replace(/\/$/, '');
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
const EMAIL_FROM = Deno.env.get('EMAIL_FROM');
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const KNOWN_ERROR_KEYS = new Set([
  'not_authenticated',
  'not_a_member',
  'invalid_email',
  'cannot_invite_self',
  'wedding_full',
  'invitation_rate_limited',
  'invitation_already_pending',
]);

const corsHeaders = {
  'Access-Control-Allow-Origin': APP_URL || 'null',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  Vary: 'Origin',
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function buildEmail(weddingName: string, inviterName: string, inviteUrl: string) {
  const safeWedding = escapeHtml(weddingName);
  const safeInviter = escapeHtml(inviterName);
  return {
    subject: `${inviterName} invited you to The Wedding Journal`,
    html: `
      <div style="background:#FAF8F4;padding:32px;font-family:Georgia,serif;color:#40372F">
        <h1 style="font-weight:normal;margin:0 0 16px">The Wedding Journal</h1>
        <p style="font-family:Arial,sans-serif;line-height:1.6">
          ${safeInviter} has invited you to plan <strong>${safeWedding}</strong> together.
        </p>
        <p style="margin:24px 0">
          <a href="${escapeHtml(inviteUrl)}"
             style="background:#40372F;color:#FAF8F4;padding:12px 20px;border-radius:999px;text-decoration:none;font-family:Arial,sans-serif">
            Accept invitation
          </a>
        </p>
        <p style="font-family:Arial,sans-serif;font-size:13px;color:#7a6f64">
          This link expires in 7 days and only works for this email address.
          If you were not expecting it, you can ignore this email.
        </p>
      </div>`,
  };
}

async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  if (!RESEND_API_KEY || !EMAIL_FROM) return false;
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: EMAIL_FROM, to: [to], subject, html }),
  });
  if (!response.ok) {
    // Log status only; never log the invite URL or recipient.
    console.error('Invitation email failed', response.status);
    return false;
  }
  return true;
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  if (!APP_URL) return json({ error: 'server_misconfigured' }, 500);

  const authorization = request.headers.get('Authorization');
  if (!authorization) return json({ error: 'not_authenticated' }, 401);

  let payload: { email?: unknown; replaceExisting?: unknown };
  try {
    payload = await request.json();
  } catch {
    return json({ error: 'invalid_request' }, 400);
  }

  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  if (!EMAIL_PATTERN.test(email) || email.length > 254) return json({ error: 'invalid_email' }, 400);
  const replaceExisting = payload.replaceExisting === true;

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false },
  });

  const { data: invitation, error } = await supabase
    .rpc('create_partner_invitation', { p_email: email, p_replace_existing: replaceExisting })
    .single<{ invitation_id: string; token: string; expires_at: string }>();

  if (error || !invitation) {
    const key = error?.message && KNOWN_ERROR_KEYS.has(error.message) ? error.message : 'unexpected_error';
    return json({ error: key }, key === 'unexpected_error' ? 500 : 400);
  }

  const inviteUrl = `${APP_URL}/join/${encodeURIComponent(invitation.token)}`;

  const [{ data: wedding }, { data: userData }] = await Promise.all([
    supabase.from('weddings').select('name').single<{ name: string }>(),
    supabase.auth.getUser(),
  ]);
  const { data: profile } = await supabase
    .from('profiles')
    .select('display_name')
    .eq('id', userData.user?.id ?? '')
    .maybeSingle<{ display_name: string }>();

  const message = buildEmail(
    wedding?.name ?? 'your wedding',
    profile?.display_name || 'Your partner',
    inviteUrl,
  );
  const emailSent = await sendEmail(email, message.subject, message.html);
  if (emailSent) {
    await supabase.rpc('mark_partner_invitation_email_sent', { p_invitation_id: invitation.invitation_id });
  }

  return json({
    invitationId: invitation.invitation_id,
    expiresAt: invitation.expires_at,
    inviteUrl,
    emailSent,
  });
});
