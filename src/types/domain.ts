import type { Enums } from '@/types/database';

export type MemberRole = Enums<'member_role'>;
export type InvitationStatus = Enums<'invitation_status'>;
export type EventStatus = Enums<'event_status'>;
export type EventCategory = 'tunang' | 'nikah' | 'majlis' | 'other';

export interface Wedding {
  id: string;
  name: string;
  budgetTarget: number | null;
  brideName: string;
  groomName: string;
  currency: string;
  timezone: string;
  publicCode: string;
  isPublished: boolean;
}

export interface WeddingMember {
  id: string;
  userId: string;
  role: MemberRole;
  isOwner: boolean;
  joinedAt: string;
  displayName: string;
}

export interface Workspace {
  wedding: Wedding;
  members: WeddingMember[];
  currentMember: WeddingMember;
  partner: WeddingMember | null;
}

export interface WeddingEvent {
  id: string;
  name: string;
  category: EventCategory;
  eventDate: string | null;
  startTime: string | null;
  endTime: string | null;
  venue: string;
  address: string;
  mapsUrl: string | null;
  status: EventStatus;
  isPublic: boolean;
  sortOrder: number;
}

export interface PartnerInvitation {
  id: string;
  email: string;
  role: MemberRole;
  status: InvitationStatus;
  expiresAt: string;
  emailSentAt: string | null;
  createdAt: string;
}

export interface SentInvitation {
  invitationId: string;
  expiresAt: string;
  inviteUrl: string;
  emailSent: boolean;
}

export interface InvitationPreview {
  weddingName: string;
  inviterName: string;
  invitedEmailHint: string;
  status: InvitationStatus;
  expiresAt: string;
}

export type Payer = Enums<'payer'>;
export type PaymentStatus = Enums<'payment_status'>;
export type PaymentMethod = Enums<'payment_method'>;
export type GuestCategory = Enums<'guest_category'>;
export type WeddingSide = Enums<'wedding_side'>;
export type RsvpStatus = Enums<'rsvp_status'>;
export type GuestInvitationStatus = Enums<'guest_invitation_status'>;
export type TaskStatus = Enums<'task_status'>;
export type ActivityAction = Enums<'activity_action'>;

export interface WeddingEventDetails extends WeddingEvent {
  expectedGuests: number | null;
  estimatedBudget: number | null;
  description: string;
  privateNotes: string;
}

export interface Savings {
  id: string;
  userId: string;
  role: MemberRole | null;
  memberName: string;
  openingBalance: number;
  currentAmount: number;
  monthlyContribution: number;
  targetAmount: number;
  notes: string;
  updatedAt: string;
}

export interface SavingsTransaction {
  id: string;
  savingsId: string;
  amount: number;
  transactionDate: string;
  note: string;
}

export interface BudgetCategory {
  id: string;
  name: string;
  estimatedAmount: number;
  notes: string;
  isDefault: boolean;
  sortOrder: number;
}

export interface Expense {
  id: string;
  categoryId: string;
  description: string;
  amount: number;
  amountPaid: number;
  dueDate: string | null;
  paymentDate: string | null;
  paidBy: Payer;
  paymentMethod: PaymentMethod | null;
  paymentStatus: PaymentStatus;
  notes: string;
}

export interface Guest {
  id: string;
  fullName: string;
  phone: string | null;
  email: string | null;
  category: GuestCategory;
  side: WeddingSide;
  companions: number;
  rsvpStatus: RsvpStatus;
  invitationStatus: GuestInvitationStatus;
  dietaryRequirements: string;
  privateNotes: string;
}

export interface TaskSummaryItem {
  id: string;
  title: string;
  status: TaskStatus;
  dueDate: string | null;
}

export interface Activity {
  id: string;
  actorId: string | null;
  action: ActivityAction;
  entityType: string;
  summary: string;
  createdAt: string;
}
