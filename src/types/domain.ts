import type { Enums } from '@/types/database';

export type MemberRole = Enums<'member_role'>;
export type InvitationStatus = Enums<'invitation_status'>;
export type EventStatus = Enums<'event_status'>;
export type EventCategory = 'tunang' | 'nikah' | 'majlis' | 'other';

export interface Wedding {
  id: string;
  name: string;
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
