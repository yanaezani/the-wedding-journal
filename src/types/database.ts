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

type Payer = 'bride' | 'groom' | 'shared';
type PaymentStatus = 'unpaid' | 'partially_paid' | 'paid';
type PaymentMethod = 'cash' | 'bank_transfer' | 'card' | 'ewallet' | 'cheque' | 'other';
type GuestCategory = 'family' | 'relatives' | 'friends' | 'colleagues' | 'others';
type WeddingSide = 'bride' | 'groom';
type RsvpStatus = 'pending' | 'attending' | 'declined';
type GuestInvitationStatus = 'not_sent' | 'sent';
type TaskStatus = 'not_started' | 'in_progress' | 'completed';
type TaskPriority = 'low' | 'medium' | 'high';
type ActivityAction = 'created' | 'updated' | 'deleted' | 'completed';

type AuditColumns = {
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
};

type SavingsRow = AuditColumns & {
  id: string;
  wedding_id: string;
  user_id: string;
  opening_balance: number;
  current_amount: number;
  monthly_contribution: number;
  target_amount: number;
  notes: string;
};

type SavingsTransactionRow = AuditColumns & {
  id: string;
  wedding_id: string;
  savings_id: string;
  amount: number;
  transaction_date: string;
  note: string;
};

type BudgetCategoryRow = AuditColumns & {
  id: string;
  wedding_id: string;
  name: string;
  estimated_amount: number;
  notes: string;
  is_default: boolean;
  sort_order: number;
};

type ExpenseRow = AuditColumns & {
  id: string;
  wedding_id: string;
  category_id: string;
  description: string;
  amount: number;
  amount_paid: number;
  due_date: string | null;
  payment_date: string | null;
  paid_by: Payer;
  payment_method: PaymentMethod | null;
  payment_status: PaymentStatus;
  receipt_path: string | null;
  notes: string;
};

type GuestRow = AuditColumns & {
  id: string;
  wedding_id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  category: GuestCategory;
  side: WeddingSide;
  companions: number;
  rsvp_status: RsvpStatus;
  invitation_status: GuestInvitationStatus;
  dietary_requirements: string;
  private_notes: string;
};

type PreparationTaskRow = AuditColumns & {
  id: string;
  wedding_id: string;
  category_id: string | null;
  title: string;
  description: string;
  assigned_to: string | null;
  due_date: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  completed_at: string | null;
  notes: string;
  sort_order: number;
};

type ActivityRow = {
  id: string;
  wedding_id: string;
  actor_id: string | null;
  action: ActivityAction;
  entity_type: string;
  entity_id: string | null;
  summary: string;
  metadata: Json;
  created_at: string;
};

type BudgetCategorySummaryRow = {
  category_id: string;
  wedding_id: string;
  name: string;
  estimated_amount: number;
  actual_amount: number;
  paid_amount: number;
  outstanding_amount: number;
};

type ServerManaged = 'id' | 'created_at' | 'updated_at' | 'created_by' | 'updated_by';

/** Insert shape for a workspace table: required columns plus any optional ones. */
type WorkspaceInsert<Row, Required extends keyof Row> = Pick<Row, Required> &
  Partial<Omit<Row, ServerManaged | Required>>;
type WorkspaceUpdate<Row> = Partial<Omit<Row, ServerManaged | 'wedding_id'>>;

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
      savings: {
        Row: SavingsRow;
        Insert: WorkspaceInsert<SavingsRow, 'wedding_id' | 'user_id'>;
        Update: WorkspaceUpdate<SavingsRow>;
        Relationships: [];
      };
      savings_transactions: {
        Row: SavingsTransactionRow;
        Insert: WorkspaceInsert<SavingsTransactionRow, 'wedding_id' | 'savings_id' | 'amount'>;
        Update: WorkspaceUpdate<SavingsTransactionRow>;
        Relationships: [];
      };
      budget_categories: {
        Row: BudgetCategoryRow;
        Insert: WorkspaceInsert<BudgetCategoryRow, 'wedding_id' | 'name'>;
        Update: WorkspaceUpdate<BudgetCategoryRow>;
        Relationships: [];
      };
      expenses: {
        Row: ExpenseRow;
        Insert: WorkspaceInsert<ExpenseRow, 'wedding_id' | 'category_id' | 'description' | 'amount'>;
        Update: WorkspaceUpdate<ExpenseRow>;
        Relationships: [];
      };
      guests: {
        Row: GuestRow;
        Insert: WorkspaceInsert<GuestRow, 'wedding_id' | 'full_name' | 'side'>;
        Update: WorkspaceUpdate<GuestRow>;
        Relationships: [];
      };
      preparation_tasks: {
        Row: PreparationTaskRow;
        Insert: WorkspaceInsert<PreparationTaskRow, 'wedding_id' | 'title'>;
        Update: WorkspaceUpdate<PreparationTaskRow>;
        Relationships: [];
      };
      activities: {
        Row: ActivityRow;
        Insert: Pick<ActivityRow, 'wedding_id' | 'action' | 'entity_type' | 'summary'> & Partial<ActivityRow>;
        Update: Partial<ActivityRow>;
        Relationships: [];
      };
    };
    Views: {
      budget_category_summary: {
        Row: BudgetCategorySummaryRow;
        Relationships: [];
      };
    };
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
      payer: Payer;
      payment_status: PaymentStatus;
      payment_method: PaymentMethod;
      guest_category: GuestCategory;
      wedding_side: WeddingSide;
      rsvp_status: RsvpStatus;
      guest_invitation_status: GuestInvitationStatus;
      task_status: TaskStatus;
      task_priority: TaskPriority;
      activity_action: ActivityAction;
    };
    CompositeTypes: { [_ in never]: never };
  };
};

export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row'];
export type Enums<T extends keyof Database['public']['Enums']> = Database['public']['Enums'][T];
export type Views<T extends keyof Database['public']['Views']> = Database['public']['Views'][T]['Row'];
