/**
 * Row shapes are type aliases (not interfaces) so they satisfy supabase-js generic constraints.
 * Insert/Update types describe column shapes only; whether a role may actually
 * insert or update is decided by grants and RLS in the database.
 *
 * Database types for the tables and functions used by the app so far.
 *
 * Shape follows `supabase gen types typescript`. After applying migrations to a
 * local stack, regenerate the complete file with:
 *   npx supabase gen types typescript --local > src/types/database.ts
 * Tables are added here as each phase starts using them.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type MemberRole = 'bride' | 'groom';
type InvitationStatus = 'pending' | 'accepted' | 'revoked' | 'expired';
type EventStatus = 'planning' | 'confirmed' | 'completed' | 'cancelled';

type ProfileRow = {
  id: string;
  display_name: string;
  avatar_path: string | null;
  created_at: string;
  updated_at: string;
};

type WeddingRow = {
  id: string;
  name: string;
  bride_name: string;
  groom_name: string;
  currency: string;
  timezone: string;
  state_code: string | null;
  budget_target: number | null;
  public_code: string;
  is_published: boolean;
  invitation_message: string;
  dress_code: string;
  additional_info: string;
  rsvp_enabled: boolean;
  rsvp_max_companions: number;
  registry_enabled: boolean;
  guestbook_enabled: boolean;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
};

type WeddingMemberRow = {
  id: string;
  wedding_id: string;
  user_id: string;
  role: MemberRole;
  is_owner: boolean;
  joined_at: string;
};

type WeddingInvitationRow = {
  id: string;
  wedding_id: string;
  email: string;
  role: MemberRole;
  status: InvitationStatus;
  expires_at: string;
  invited_by: string | null;
  accepted_by: string | null;
  accepted_at: string | null;
  email_sent_at: string | null;
  created_at: string;
  updated_at: string;
};

type WeddingEventRow = {
  id: string;
  wedding_id: string;
  name: string;
  category: 'tunang' | 'nikah' | 'majlis' | 'other';
  event_date: string | null;
  start_time: string | null;
  end_time: string | null;
  venue: string;
  address: string;
  maps_url: string | null;
  expected_guests: number | null;
  estimated_budget: number | null;
  description: string;
  status: EventStatus;
  private_notes: string;
  is_public: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
};

type ServerManaged = 'id' | 'created_at' | 'updated_at' | 'created_by' | 'updated_by';

export type Database = {
  __InternalSupabase: { PostgrestVersion: '12' };
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: Pick<ProfileRow, 'id'> & Partial<ProfileRow>;
        Update: Partial<Pick<ProfileRow, 'display_name' | 'avatar_path'>>;
        Relationships: [];
      };
      weddings: {
        Row: WeddingRow;
        Insert: Pick<WeddingRow, 'name' | 'public_code'> & Partial<WeddingRow>;
        Update: Partial<Omit<WeddingRow, ServerManaged>>;
        Relationships: [];
      };
      wedding_members: {
        Row: WeddingMemberRow;
        Insert: Pick<WeddingMemberRow, 'wedding_id' | 'user_id' | 'role'> & Partial<WeddingMemberRow>;
        Update: Partial<WeddingMemberRow>;
        Relationships: [];
      };
      wedding_invitations: {
        Row: WeddingInvitationRow;
        Insert: Pick<WeddingInvitationRow, 'wedding_id' | 'email' | 'role' | 'expires_at'> &
          Partial<WeddingInvitationRow>;
        Update: Partial<WeddingInvitationRow>;
        Relationships: [];
      };
      wedding_events: {
        Row: WeddingEventRow;
        Insert: Partial<Omit<WeddingEventRow, ServerManaged | 'wedding_id' | 'name'>> &
          Pick<WeddingEventRow, 'wedding_id' | 'name'>;
        Update: Partial<Omit<WeddingEventRow, ServerManaged | 'wedding_id'>>;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      create_wedding: {
        Args: {
          p_name: string;
          p_my_role: MemberRole;
          p_display_name: string;
          p_bride_name?: string;
          p_groom_name?: string;
          p_tunang_date?: string | null;
          p_nikah_date?: string | null;
          p_majlis_date?: string | null;
        };
        Returns: string;
      };
      create_partner_invitation: {
        Args: { p_email: string; p_replace_existing?: boolean };
        Returns: { invitation_id: string; token: string; expires_at: string }[];
      };
      revoke_partner_invitation: {
        Args: { p_invitation_id: string };
        Returns: undefined;
      };
      accept_partner_invitation: {
        Args: { p_token: string };
        Returns: string;
      };
      get_partner_invitation_preview: {
        Args: { p_token: string };
        Returns: {
          wedding_name: string;
          inviter_name: string;
          invited_email_hint: string;
          status: InvitationStatus;
          expires_at: string;
        }[];
      };
    };
    Enums: {
      member_role: MemberRole;
      invitation_status: InvitationStatus;
      event_status: EventStatus;
    };
    CompositeTypes: { [_ in never]: never };
  };
};

export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row'];
export type Enums<T extends keyof Database['public']['Enums']> = Database['public']['Enums'][T];
